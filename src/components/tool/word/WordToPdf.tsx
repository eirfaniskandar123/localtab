"use client";

import { Download, LoaderCircle, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { downloadBlob, zipFiles } from "@/lib/image/process";
import { baseName, pdfBlob } from "@/lib/pdf/open";
import { parseRanges } from "@/lib/pdf/pages";
import { canDecode, measurePicture, pictureText, toPng } from "@/lib/sheet/browser";
import type { Font } from "@/lib/sheet/types";
import { formatBytes } from "@/lib/utils";
import { drawJob, planWord, type WordJob } from "@/lib/word/convert";
import type { WordPdfOptions } from "@/lib/word/draw";
import type { Look } from "@/lib/word/fonts";
import { Section } from "@/tools/image-tools";
import { Note } from "../creator/parts";
import { Dropzone } from "../Dropzone";
import { Done, LocalNote, Notes, PdfThumb, Progress, ReadChip } from "../pdf/parts";
import { PageView } from "../pdf/PageView";
import { AddFiles, FileList, type Item, useWordFiles, WORD_ACCEPT } from "./parts";

/** Pages in the preview. The download has them all. */
const MAX_THUMBS = 200;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const asFont = (l: Look) => ({ name: l.font, bold: l.bold, italic: l.italic }) as Font;
const DRAW: WordPdfOptions = { pictureText: (t, l, size, colour) => pictureText(t, asFont(l), size, colour), toPng, canDecode };

interface Made {
  job: WordJob;
  /** The whole file as a PDF: the preview, and the download when no pages are picked. */
  pdf: File;
  pages: number;
}

async function convert(bytes: Uint8Array, file: File): Promise<Made> {
  const job = await planWord(bytes, (t, l, size) => measurePicture(t, asFont(l), size));
  const pdf = await drawJob(job, DRAW);
  return { job, pdf: new File([pdfBlob(pdf)], `${baseName(file.name)}.pdf`, { type: "application/pdf" }), pages: job.layout.pages.length };
}

export function WordToPdf() {
  const { items, skipped, add, remove, reset: clear } = useWordFiles(convert);
  const [open, setOpen] = useState<number>();
  const [some, setSome] = useState(false);
  const [range, setRange] = useState("");
  const [large, setLarge] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ blob: Blob; name: string; line: string } | null>(null);

  const ready = items.filter((i): i is Item<Made> & { made: Made } => !!i.made);
  const reading = items.length - ready.length;
  const shown = items.find((i) => i.id === open) ?? items[0];
  const made = shown?.made;
  const one = items.length === 1;

  // Picking pages is for one file.
  useEffect(() => {
    if (!one) setSome(false);
  }, [one]);
  useEffect(() => setLarge(null), [shown?.id]);

  const picked = one && some && made ? parseRanges(range, made.pages) : null;
  const problem = picked && "error" in picked ? picked.error : "";
  const keep = picked && "parts" in picked ? [...new Set(picked.parts.flat())] : null;

  const download = async () => {
    setError("");
    setBusy(true);
    try {
      let blob: Blob;
      let name: string;
      let line: string;
      if (ready.length === 1) {
        const { job, pdf, pages } = ready[0].made;
        blob = keep ? pdfBlob(await drawJob(job, DRAW, keep)) : pdf;
        name = pdf.name;
        line = `${name} · ${plural(keep?.length ?? pages, "page")} · ${formatBytes(blob.size)}`;
      } else {
        blob = await zipFiles(ready.map((i) => ({ name: i.made.pdf.name, blob: i.made.pdf })));
        name = "PDFs.zip";
        line = `${plural(ready.length, "PDF")} in ${name} · ${formatBytes(blob.size)}`;
      }
      downloadBlob(blob, name);
      setResult({ blob, name, line });
    } catch {
      setError("Couldn’t make the PDF. Save the file again in Word and try once more.");
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    clear();
    setResult(null);
    setError("");
    setSome(false);
    setRange("");
  };

  if (result) {
    return (
      <Done title={ready.length > 1 ? "Done. Your PDFs are ready." : "Done. Your PDF is ready."} line={result.line}>
        <Button size="lg" onClick={() => downloadBlob(result.blob, result.name)}>
          <Download /> Download again
        </Button>
        <Button size="lg" variant="outline" onClick={() => setResult(null)}>
          Back to the pages
        </Button>
        <Button size="lg" variant="ghost" onClick={reset}>
          <RotateCcw /> Start over
        </Button>
      </Done>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Notes skipped={skipped} error={error} />
      {!items.length ? (
        <Dropzone accept={WORD_ACCEPT} onFiles={add} title="Drop Word files to turn into PDFs" noun={["a Word file", "Word files"]} hint="DOCX, up to 50 MB each" />
      ) : (
        <div className="flex flex-wrap items-start gap-6">
          <aside aria-label="Files and settings" className="motion-enter flex self-start min-[1000px]:sticky min-[1000px]:top-12 min-w-0 flex-[1_1_320px] flex-col overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex flex-col gap-3 p-5">
              <FileList items={items} open={shown?.id} onOpen={setOpen} onRemove={remove} line={(m) => plural(m.pages, "page")} />
              <AddFiles onFiles={add} />
            </div>
            {one && made && made.pages > 1 && (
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
                {some && (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="wp-range" className="text-sm font-medium">
                      Pages to keep
                    </label>
                    <Input id="wp-range" value={range} onChange={(e) => setRange(e.target.value)} placeholder="1-3, 5" aria-invalid={!!(range && problem)} aria-describedby="wp-range-hint" />
                    <p id="wp-range-hint" className="text-xs text-muted-foreground" aria-live="polite">
                      {range && problem ? `${problem.replace("This PDF", "This file")}.` : keep ? plural(keep.length, "page") : "Type pages and ranges, with commas between them."}
                    </p>
                  </div>
                )}
              </Section>
            )}
            <Section title="Save">
              {reading > 0 ? (
                <Progress label="Making the PDFs…" done={ready.length} total={items.length} />
              ) : (
                <Button size="lg" className="self-start" disabled={busy || !ready.length || (some && !keep)} onClick={download}>
                  {busy ? <LoaderCircle className="animate-spin" /> : <Download />} {ready.length > 1 ? `Download ${ready.length} PDFs` : "Download PDF"}
                </Button>
              )}
              <LocalNote />
            </Section>
          </aside>

          <section aria-label="Preview" className="motion-enter flex min-w-0 flex-[999_1_480px] flex-col gap-4 rounded-2xl border border-border bg-card p-5">
            <div className="min-w-0">
              <h2 className="font-semibold">Preview</h2>
              <p className="truncate text-sm text-muted-foreground" aria-live="polite">
                {made ? (
                  <>
                    <b className="text-foreground">{plural(made.pages, "page")}</b> · {formatBytes(made.pdf.size)}
                    {!one && ` · ${made.pdf.name}`}
                  </>
                ) : (
                  "Laying out the pages…"
                )}
              </p>
            </div>
            {made ? (
              <>
                <Left made={made} />
                <ol className="grid grid-cols-[repeat(auto-fill,minmax(min(190px,42%),1fr))] gap-4">
                  {Array.from({ length: Math.min(made.pages, MAX_THUMBS) }, (_, i) => (
                    <li key={`${shown.id}-${i}`}>
                      <button type="button" data-page={i} aria-label={`Open page ${i + 1}`} onClick={() => setLarge(i)} className="group relative block w-full overflow-hidden rounded-lg border border-border bg-muted">
                        <PdfThumb file={made.pdf} page={i + 1} width={360} className={keep && !keep.includes(i + 1) ? "opacity-40" : undefined} />
                        <ReadChip />
                      </button>
                      <span className="mt-1 block text-center text-xs text-muted-foreground">{i + 1}</span>
                    </li>
                  ))}
                </ol>
                {made.pages > MAX_THUMBS && <p className="text-xs text-muted-foreground">Showing the first {MAX_THUMBS} pages. The PDF has all {made.pages}.</p>}
              </>
            ) : (
              <div className="grid aspect-[3/2] place-items-center rounded-xl bg-muted">
                <LoaderCircle aria-label="Laying out the pages" className="size-5 animate-spin text-muted-foreground" />
              </div>
            )}
          </section>
          {made && large !== null && <PageView file={made.pdf} plan={Array.from({ length: made.pages }, (_, from) => ({ from, turn: 0 }))} at={large} onGo={setLarge} onClose={() => setLarge(null)} />}
        </div>
      )}
    </div>
  );
}

/** What isn't quite like the Word file, in plain words. Nothing shows when all is well. */
function Left({ made: { job } }: { made: Made }) {
  const names: Record<string, (n: number) => string> = {
    chart: (n) => `${plural(n, "chart")} of a kind this tool can’t draw`,
    "SmartArt drawing": (n) => plural(n, "SmartArt drawing"),
    "WordArt text": (n) => `${plural(n, "piece")} of WordArt text`,
    "part from another file": (n) => `${plural(n, "part")} from another file`,
    "picture in an old Windows format": (n) => `${plural(n, "picture")} in an old Windows format`,
  };
  const out = [...job.doc.left].filter(([k]) => names[k]).map(([k, n]) => names[k](n));
  const maths = job.doc.left.has("equation as plain text");
  const list = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);
  return (
    <>
      {out.length > 0 && <Note tone="warn">Left out of the PDF: {list(out)}.</Note>}
      {maths && <Note tone="warn">Equations are written on one line, so check the ones with fractions and roots.</Note>}
      {job.guessed.length > 0 && <Note>{list(job.guessed.slice(0, 3))} {job.guessed.length > 1 ? "are fonts" : "is a font"} this tool doesn’t have. A similar one is used, so some lines may end at another word.</Note>}
      {job.doc.tracked && <Note>This file has tracked changes. The PDF shows the text as if you accepted them all, without comments.</Note>}
      {job.pictures && <Note>Some text, like Arabic, Thai or an emoji, is drawn as a sharp picture so it looks right. It can’t be copied from the PDF.</Note>}
    </>
  );
}
