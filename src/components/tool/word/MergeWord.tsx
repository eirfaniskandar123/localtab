"use client";

import { Download, LoaderCircle, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { downloadBlob } from "@/lib/image/process";
import { baseName, pdfBlob } from "@/lib/pdf/open";
import { measurePicture } from "@/lib/sheet/browser";
import { formatBytes } from "@/lib/utils";
import type { MergeOptions } from "@/lib/word/merge";
import { Section } from "@/tools/image-tools";
import { Note } from "../creator/parts";
import { Dropzone } from "../Dropzone";
import { PageView } from "../pdf/PageView";
import { Done, LocalNote, Notes, PdfThumb, ReadChip } from "../pdf/parts";
import { asFont, DRAW, plural } from "./draw";
import { AddFiles, OrderList, useWordFiles, WORD_ACCEPT, wordProblem } from "./parts";

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
/** Pages in the preview. The download has them all. */
const MAX_THUMBS = 200;

/** Reads a file once, so that a bad one is refused before the merge. */
async function check(bytes: Uint8Array): Promise<{ words: number }> {
  const [{ readWord }, { wordLines }] = await Promise.all([import("@/lib/word/read"), import("@/lib/word/compare")]);
  return { words: wordLines(await readWord(bytes), false).reduce((n, l) => n + (l.text.match(/[\p{L}\p{N}]+(?:[.,'’-][\p{L}\p{N}]+)*/gu)?.length ?? 0), 0) };
}

interface Made {
  file: File;
  contents: boolean;
  locked: boolean;
  /** The pages as this site draws them. Without them, the file is still good. */
  view?: { pdf: File; pages: number };
}

export function MergeWord() {
  const { items, setItems, skipped, add, remove, reset: clear } = useWordFiles(check);
  const [look, setLook] = useState<MergeOptions["look"]>("own");
  const [start, setStart] = useState<MergeOptions["start"]>("page");
  const [made, setMade] = useState<Made | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [large, setLarge] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);

  const ready = items.length > 1 && items.every((i) => i.made);
  const order = ready ? items.map((i) => i.id).join() : "";
  useEffect(() => {
    setMade(null);
    setLarge(null);
    setError("");
    if (!order) return setWorking(false);
    let live = true;
    setWorking(true);
    const files = items.map((i) => i.file);
    // Moving a file a few places is a few clicks. The merge waits for the last one.
    const t = setTimeout(async () => {
      const { mergeWord, failedAt } = await import("@/lib/word/merge");
      try {
        const { bytes, contents, locked } = await mergeWord(await Promise.all(files.map(async (f) => new Uint8Array(await f.arrayBuffer()))), { look, start });
        const file = new File([bytes as BlobPart], `${baseName(files[0].name)}-merged.docx`, { type: DOCX });
        if (!live) return;
        let view: Made["view"];
        try {
          const { planWord, drawJob } = await import("@/lib/word/convert");
          const job = await planWord(bytes, (s, l, size) => measurePicture(s, asFont(l), size));
          if (!live) return;
          view = { pdf: new File([pdfBlob(await drawJob(job, DRAW))], "preview.pdf", { type: "application/pdf" }), pages: job.layout.pages.length };
        } catch (e) {
          console.error(e);
        }
        if (live) setMade({ file, contents, locked, view });
      } catch (e) {
        console.error(e);
        if (live) setError(`${files[failedAt(e) ?? 0].name}: ${wordProblem(e)}.`);
      } finally {
        if (live) setWorking(false);
      }
    }, 400);
    return () => {
      live = false;
      clearTimeout(t);
    };
    // `order` stands for the files.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, look, start]);

  const move = (i: number, by: -1 | 1) =>
    setItems((all) => {
      const next = [...all];
      [next[i], next[i + by]] = [next[i + by], next[i]];
      return next;
    });
  const reset = () => {
    clear();
    setSaved(false);
  };

  if (saved && made)
    return (
      <Done title="Done. Your Word file is ready." line={`${made.file.name} · ${plural(items.length, "file")} in one · ${formatBytes(made.file.size)}`}>
        {made.contents && (
          <div className="flex basis-full justify-center">
            <div className="max-w-xl text-left">
              <Note>The table of contents still has its old page numbers. In Word, select it and press F9. It then lists the headings of all your files.</Note>
            </div>
          </div>
        )}
        <Button size="lg" onClick={() => downloadBlob(made.file, made.file.name)}>
          <Download /> Download again
        </Button>
        <Button size="lg" variant="outline" onClick={() => setSaved(false)}>
          Back to the files
        </Button>
        <Button size="lg" variant="ghost" onClick={reset}>
          <RotateCcw /> Start over
        </Button>
      </Done>
    );

  const view = made?.view;
  return (
    <div className="flex flex-col gap-4">
      <Notes skipped={skipped} error={error} />
      {!items.length ? (
        <Dropzone accept={WORD_ACCEPT} onFiles={add} title="Drop Word files to merge" noun={["a Word file", "Word files"]} hint="DOCX, up to 50 MB each" />
      ) : (
        <div className="flex flex-wrap items-start gap-6">
          <aside aria-label="Files and settings" className="motion-enter flex min-w-0 flex-[1_1_320px] flex-col self-start overflow-hidden rounded-2xl border border-border bg-card min-[1000px]:sticky min-[1000px]:top-12">
            <div className="flex flex-col gap-3 p-5">
              <p className="text-sm text-muted-foreground">Merged in this order. Use the arrows to move a file.</p>
              <OrderList items={items} onMove={move} onRemove={remove} line={(m) => plural(m.words, "word")} />
              <AddFiles onFiles={add} />
            </div>
            <Section title="Fonts and headings">
              <Segmented
                label="Fonts and headings"
                value={look}
                options={[
                  { value: "own", label: "Keep each file’s own" },
                  { value: "first", label: "Like the first file" },
                ]}
                onChange={setLook}
              />
            </Section>
            <Section title="Next file starts">
              <Segmented
                label="Next file starts"
                value={start}
                options={[
                  { value: "page", label: "On a new page" },
                  { value: "flow", label: "Right after" },
                ]}
                onChange={setStart}
              />
            </Section>
            <Section title="Save">
              <Button
                size="lg"
                className="self-start"
                disabled={!made || working}
                onClick={() => {
                  downloadBlob(made!.file, made!.file.name);
                  setSaved(true);
                }}
              >
                {working ? <LoaderCircle className="animate-spin" /> : <Download />} {working ? "Merging…" : "Download Word file"}
              </Button>
              {made?.locked && <Note tone="warn">{items[0]?.file.name} is locked for editing, so the merged file is too. To unlock it, open it in Word and go to Review, then Restrict Editing.</Note>}
              {items.length < 2 && <p className="text-xs text-muted-foreground">Add one more file to merge.</p>}
              <LocalNote />
            </Section>
          </aside>

          <section aria-label="Preview" className="motion-enter flex min-w-0 flex-[999_1_480px] flex-col gap-4 rounded-2xl border border-border bg-card p-5">
            <div className="min-w-0">
              <h2 className="font-semibold">Preview</h2>
              <p className="truncate text-sm text-muted-foreground" aria-live="polite">
                {made ? (
                  <>
                    {view && (
                      <>
                        <b className="text-foreground">{plural(view.pages, "page")}</b> ·{" "}
                      </>
                    )}
                    {formatBytes(made.file.size)} · {made.file.name}
                  </>
                ) : items.length < 2 ? (
                  "The pages show here when there are two files."
                ) : error ? (
                  "Nothing to show."
                ) : (
                  "Putting the files together…"
                )}
              </p>
            </div>
            {view ? (
              <>
                <ol className="grid grid-cols-[repeat(auto-fill,minmax(min(190px,42%),1fr))] gap-4">
                  {Array.from({ length: Math.min(view.pages, MAX_THUMBS) }, (_, i) => (
                    <li key={i}>
                      <button type="button" data-page={i} aria-label={`Open page ${i + 1}`} onClick={() => setLarge(i)} className="group relative block w-full overflow-hidden rounded-lg border border-border bg-muted">
                        <PdfThumb file={view.pdf} page={i + 1} width={360} />
                        <ReadChip />
                      </button>
                      <span className="mt-1 block text-center text-xs text-muted-foreground">{i + 1}</span>
                    </li>
                  ))}
                </ol>
                {view.pages > MAX_THUMBS && <p className="text-xs text-muted-foreground">Showing the first {MAX_THUMBS} pages. The Word file has all {view.pages}.</p>}
              </>
            ) : made ? (
              <Note>The pages can’t be shown here, but the Word file is ready.</Note>
            ) : (
              working && (
                <div className="grid aspect-[3/2] place-items-center rounded-xl bg-muted">
                  <LoaderCircle aria-label="Putting the files together" className="size-5 animate-spin text-muted-foreground" />
                </div>
              )
            )}
          </section>
          {view && large !== null && <PageView file={view.pdf} plan={Array.from({ length: view.pages }, (_, from) => ({ from, turn: 0 }))} at={large} onGo={setLarge} onClose={() => setLarge(null)} />}
        </div>
      )}
    </div>
  );
}
