"use client";

import { Download, FileText, LoaderCircle, RotateCcw, ScanLine, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { aiMessage, useAi, WaitBlock } from "@/components/tool/ai/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { firstLoad } from "@/lib/ai/models";
import { wordsIn } from "@/lib/ai/ocr";
import { Stopped } from "@/lib/ai/pool";
import { downloadBlob } from "@/lib/image/process";
import { scanWords } from "@/lib/office/pdf-tables";
import { baseName } from "@/lib/pdf/open";
import { parseRanges } from "@/lib/pdf/pages";
import { openForRender, renderError } from "@/lib/pdf/render";
import type { MadeWord, Reads } from "@/lib/pdfword/browser";
import { measurePicture } from "@/lib/sheet/browser";
import { formatBytes } from "@/lib/utils";
import { Section } from "@/tools/image-tools";
import { Note } from "../creator/parts";
import { Dropzone } from "../Dropzone";
import { Done, LocalNote, Notes, PdfThumb, Progress, ReadChip, usePdfFile } from "../pdf/parts";
import { PageView } from "../pdf/PageView";
import { asFont, DRAW, plural } from "./draw";

/** More pages than this at once can fill up a phone's memory. */
const MAX_PAGES = 300;
/** Pages in the preview. The download has them all. */
const MAX_THUMBS = 200;
const pageList = (l: number[]) => {
  const some = l.slice(0, 8).join(", ");
  return `${l.length === 1 ? "Page" : "Pages"} ${l.length > 8 ? `${some} and ${l.length - 8} more` : some.replace(/, (\d+)$/, " and $1")}`;
};
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

export function PdfToWord() {
  const { file, pages, skipped, add, reset: clear } = usePdfFile();
  if (!file)
    return (
      <div className="flex flex-col gap-4">
        <Notes skipped={skipped} />
        <Dropzone accept={[".pdf", "application/pdf"]} multiple={false} onFiles={add} title="Drop a PDF to turn into a Word file" noun={["a PDF", "PDFs"]} hint="Up to 50 MB. It stays on your device." />
      </div>
    );
  return <Editor key={`${file.name}-${file.size}-${file.lastModified}`} file={file} pages={pages} skipped={skipped} onClose={clear} />;
}

function Editor({ file, pages, skipped, onClose }: { file: File; pages: number; skipped: string[]; onClose: () => void }) {
  const [some, setSome] = useState(false);
  const [typed, setTyped] = useState("");
  const [reads, setReads] = useState<Reads>(() => new Map());
  const [made, setMade] = useState<{ word: MadeWord; list: number[] } | null>(null);
  const [step, setStep] = useState({ done: 0, total: 0 });
  const [working, setWorking] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState<"word" | "pdf">("word");
  const [large, setLarge] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [line, setLine] = useState({ page: 0, of: 0, line: 0, lines: 0 });
  const { wait, run, cancel } = useAi(["find", "read"]);
  const turn = useRef(0);

  const picked = some ? parseRanges(typed, pages) : null;
  const problem = picked && "error" in picked ? picked.error : "";
  const keep = !some ? range(Math.min(pages, MAX_PAGES)) : picked && "parts" in picked ? [...new Set(picked.parts.flat())].slice(0, MAX_PAGES) : null;
  const key = keep?.join() ?? "";

  useEffect(() => {
    if (!key) return;
    const mine = ++turn.current;
    const live = () => turn.current === mine;
    const list = key.split(",").map(Number);
    setWorking(true);
    setError("");
    setStep({ done: 0, total: list.length });
    // Typing page numbers waits for a pause. A new file starts straight away.
    const t = setTimeout(
      async () => {
        try {
          const { makeWord } = await import("@/lib/pdfword/browser");
          const word = await makeWord(file, baseName(file.name), {
            pages: list,
            read: reads,
            measure: (s, l, size) => measurePicture(s, asFont(l), size),
            draw: DRAW,
            live,
            onPage: (done, total) => setStep({ done, total }),
          });
          if (word && live()) setMade({ word, list });
        } catch (e) {
          console.error(e);
          if (live()) setError(`${file.name} can’t be turned into a Word file: ${renderError(e)}.`);
        } finally {
          if (live()) setWorking(false);
        }
      },
      some ? 600 : 0,
    );
    return () => {
      clearTimeout(t);
      turn.current++;
    };
  }, [file, key, some, reads]);
  useEffect(() => setLarge(null), [made, view]);

  const word = made?.word;
  const scans = word?.scans ?? [];
  const allScans = scans.length > 0 && scans.length === made?.list.length;
  const readNow = async () => {
    setError("");
    const got: Reads = new Map(reads);
    try {
      await run(async ({ pool, onDone, signal }) => {
        const { readFile } = await import("@/lib/ai/ocr-run");
        const pdf = await openForRender(file);
        for (const [i, n] of scans.entries()) {
          setLine({ page: i + 1, of: scans.length, line: 0, lines: 0 });
          const r = await readFile(file, n, 0, pool, (at, lines) => {
            if (signal.aborted) return;
            setLine({ page: i + 1, of: scans.length, line: at, lines });
            onDone((i + (lines ? 0.15 + (at / lines) * 0.85 : 0.02)) / scans.length);
          });
          if (signal.aborted) throw new Stopped();
          const box = (await pdf.getPage(n)).getViewport({ scale: 1 });
          const [w, h] = r.turns % 2 ? [box.height, box.width] : [box.width, box.height];
          got.set(n, { words: scanWords(wordsIn(r.lines).map((x) => x[1]), r.width / w).words, w, h });
        }
      });
    } catch (e) {
      setError(aiMessage(e));
    }
    // Pages that were read before someone stopped are kept.
    if (got.size > reads.size) setReads(got);
  };
  const label = () => {
    const at = line.lines ? `line ${Math.min(line.lines, line.line + 1)} of ${line.lines}` : "looking for text";
    const text = line.of > 1 ? `Page ${line.page} of ${line.of}, ${at}` : at;
    return text[0].toUpperCase() + text.slice(1);
  };

  if (saved && word)
    return (
      <Done title="Done. Your Word file is ready." line={`${word.file.name} · ${plural(word.job.layout.pages.length, "page")} · ${formatBytes(word.file.size)}`}>
        <Button size="lg" onClick={() => downloadBlob(word.file, word.file.name)}>
          <Download /> Download again
        </Button>
        <Button size="lg" variant="outline" onClick={() => setSaved(false)}>
          Back to the pages
        </Button>
        <Button size="lg" variant="ghost" onClick={onClose}>
          <RotateCcw /> Start over
        </Button>
      </Done>
    );

  const download = () => {
    if (!word) return;
    downloadBlob(word.file, word.file.name);
    setSaved(true);
  };
  const shown = view === "pdf" ? file : word?.view;
  const at = view === "pdf" ? (keep ?? made?.list ?? []) : range(word?.job.layout.pages.length ?? 0);
  const busy = working || !!wait;

  return (
    <div className="flex flex-col gap-4">
      <Notes skipped={skipped} error={error} />
      <div className="flex flex-wrap items-start gap-6">
        <aside aria-label="File and settings" className="motion-enter flex min-w-0 flex-[1_1_320px] flex-col self-start overflow-hidden rounded-2xl border border-border bg-card min-[1000px]:sticky min-[1000px]:top-12">
          <div className="flex items-center gap-3 p-5">
            <FileText aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium" title={file.name}>
                {file.name}
              </span>
              <span className="block text-xs text-muted-foreground">
                {plural(pages, "page")} · {formatBytes(file.size)}
              </span>
            </span>
            <Button variant="ghost" size="icon" className="size-11 shrink-0" aria-label={`Remove ${file.name}`} onClick={onClose}>
              <X />
            </Button>
          </div>
          {pages > 1 && !wait && (
            <Section title="Pages">
              <Segmented
                label="Pages"
                value={some ? "some" : "all"}
                options={[
                  { value: "all", label: "All pages" },
                  { value: "some", label: "Some pages" },
                ]}
                onChange={(v) => setSome(v === "some")}
              />
              {some ? (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="pw-range" className="text-sm font-medium">
                    Pages to turn into Word
                  </label>
                  <Input id="pw-range" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="1-3, 5" aria-invalid={!!(typed && problem)} aria-describedby="pw-range-hint" />
                  <p id="pw-range-hint" className="text-xs text-muted-foreground" aria-live="polite">
                    {typed && problem ? `${problem}.` : keep ? plural(keep.length, "page") : "Type pages and ranges, with commas between them."}
                  </p>
                </div>
              ) : (
                pages > MAX_PAGES && (
                  <p className="text-xs text-muted-foreground">
                    The Word file gets the first {MAX_PAGES} pages. Pick “Some pages” for the others.
                  </p>
                )
              )}
            </Section>
          )}
          {wait ? (
            <WaitBlock wait={wait} doing="Reading the scan" label={label} onCancel={cancel} />
          ) : (
            <Section title="Save">
              {working && (keep || !some) ? (
                step.done < step.total ? (
                  <Progress label="Reading the pages…" done={step.done} total={step.total} />
                ) : (
                  <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                    <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> Making the Word file…
                  </p>
                )
              ) : (
                <>
                  {scans.length > 0 && (
                    <>
                      <p className="text-sm leading-relaxed">
                        {allScans ? (pages === 1 ? "This page is a scan, so it’s a picture." : "These pages are scans, so they’re pictures.") : `${pageList(scans)} ${scans.length === 1 ? "is a scan, so it stays a picture" : "are scans, so they stay pictures"}.`} Read the words to edit them in Word. The first time, this loads {firstLoad(["find", "read"])} MB.
                      </p>
                      <Button size="lg" variant={allScans ? "default" : "outline"} className="self-start" onClick={() => void readNow()}>
                        <ScanLine /> {scans.length === 1 ? "Read the words" : `Read ${scans.length} pages`}
                      </Button>
                    </>
                  )}
                  <Button size="lg" variant={allScans ? "outline" : "default"} className="self-start" disabled={!word || !keep || !!error} onClick={download}>
                    <Download /> {allScans ? "Download as pictures" : "Download Word file"}
                  </Button>
                </>
              )}
              <LocalNote />
            </Section>
          )}
        </aside>

        <section aria-label="Preview" className="motion-enter flex min-w-0 flex-[999_1_480px] flex-col gap-4 rounded-2xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-semibold">Preview</h2>
              <p className="truncate text-sm text-muted-foreground" aria-live="polite">
                {shown && !(working && view === "word") ? (
                  <>
                    <b className="text-foreground">{plural(at.length, "page")}</b>
                    {view === "word" && word && ` · ${formatBytes(word.file.size)}`}
                  </>
                ) : (
                  "Making the Word file…"
                )}
              </p>
            </div>
            <div className="w-full max-w-64">
              <Segmented
                label="Show"
                value={view}
                options={[
                  { value: "word", label: "Word file" },
                  { value: "pdf", label: "Your PDF" },
                ]}
                onChange={setView}
              />
            </div>
          </div>
          {word && !busy && view === "word" && <About word={word} read={reads.size > 0 && made!.list.some((n) => reads.has(n))} />}
          {shown && !(working && view === "word") ? (
            <>
              <ol className="grid grid-cols-[repeat(auto-fill,minmax(min(190px,42%),1fr))] gap-4">
                {at.slice(0, MAX_THUMBS).map((n, i) => (
                  <li key={`${view}-${n}`}>
                    <button type="button" data-page={i} aria-label={`Open page ${n}`} onClick={() => setLarge(i)} className="group relative block w-full overflow-hidden rounded-lg border border-border bg-muted">
                      <PdfThumb file={shown} page={n} width={360} />
                      <ReadChip />
                    </button>
                    <span className="mt-1 block text-center text-xs text-muted-foreground">{n}</span>
                  </li>
                ))}
              </ol>
              {at.length > MAX_THUMBS && (
                <p className="text-xs text-muted-foreground">
                  Showing the first {MAX_THUMBS} pages. The Word file has all {at.length}.
                </p>
              )}
            </>
          ) : (
            <div className="grid aspect-[3/2] place-items-center rounded-xl bg-muted">
              <LoaderCircle aria-label="Making the Word file" className="size-5 animate-spin text-muted-foreground" />
            </div>
          )}
        </section>
        {shown && large !== null && <PageView file={shown} plan={at.map((n) => ({ from: n - 1, turn: 0 }))} at={large} onGo={setLarge} onClose={() => setLarge(null)} />}
      </div>
    </div>
  );
}

/** What to look at in the new file, in plain words. Nothing shows when all is well. */
function About({ word, read }: { word: MadeWord; read: boolean }) {
  const lost = word.pages.filter((p) => p.unread > 0).map((p) => p.n);
  return (
    <>
      {read && <Note tone="warn">Some words were read from a scan. Check names and numbers. Pictures on those pages are left out.</Note>}
      {lost.length > 0 && <Note tone="warn">{pageList(lost)} {lost.length === 1 ? "has" : "have"} letters this PDF doesn’t name, so some may be missing or wrong. Compare {lost.length === 1 ? "it" : "them"} with your PDF.</Note>}
      {word.equations > 0 && <Note>{plural(word.equations, "equation")} {word.equations === 1 ? "is" : "are"} kept as {word.equations === 1 ? "a sharp picture" : "sharp pictures"}, so nothing in {word.equations === 1 ? "it" : "them"} is lost.</Note>}
    </>
  );
}
