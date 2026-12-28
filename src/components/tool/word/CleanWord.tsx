"use client";

import { Check, Download, LoaderCircle, RotateCcw } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { downloadBlob, zipFiles } from "@/lib/image/process";
import { baseName } from "@/lib/pdf/open";
import { formatBytes } from "@/lib/utils";
import type { CleanOptions, WordFacts } from "@/lib/word/clean";
import { Section } from "@/tools/image-tools";
import { Note, Toggle } from "../creator/parts";
import { Dropzone } from "../Dropzone";
import { Done, LocalNote, Notes } from "../pdf/parts";
import { plural } from "./draw";
import { AddFiles, FileList, type Item, useWordFiles, WORD_ACCEPT, wordProblem } from "./parts";

const TYPES: Record<string, string> = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  docm: "application/vnd.ms-word.document.macroEnabled.12",
  dotx: "application/vnd.openxmlformats-officedocument.wordprocessingml.template",
};
/** Lines shown before "Show all". */
const FEW = 6;

const look = async (bytes: Uint8Array): Promise<WordFacts> => (await import("@/lib/word/clean")).wordFacts(bytes);
/** Names in one line. A name such as "Tan, Mira" has a comma of its own, so then a semicolon goes between them. */
const people = (l: string[]) => {
  const gap = l.some((n) => n.includes(",")) ? "; " : ", ";
  if (l.length > 4) return `${l.slice(0, 3).join(gap)} and ${l.length - 3} more`;
  return l.length > 1 ? `${l.slice(0, -1).join(gap)} and ${l.at(-1)}` : (l[0] ?? "");
};
/** "By Mira B." needs no second full stop. */
const by = (l: string[]) => `By ${people(l)}.`.replace("..", ".");
const found = (f: WordFacts): Record<keyof CleanOptions, number> => ({ details: f.details.length, comments: f.comments.count, changes: f.changes.count, hidden: f.hidden.length, photos: f.photos.count });
const NAMES: Record<keyof CleanOptions, string> = { details: "file details", comments: "comments", changes: "tracked changes", hidden: "hidden text", photos: "photo details" };

export function CleanWord() {
  const { items, skipped, add, remove, reset: clear } = useWordFiles(look);
  const [open, setOpen] = useState<number>();
  const [take, setTake] = useState<CleanOptions>({ details: true, comments: true, changes: true, hidden: false, photos: true });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ blob: Blob; name: string; line: string; left: { file: string; names: string[]; alt: string[] }[] } | null>(null);

  const ready = items.filter((i): i is Item<WordFacts> & { made: WordFacts } => !!i.made);
  const reading = items.length - ready.length;
  const shown = items.find((i) => i.id === open) ?? items[0];
  const facts = shown?.made;
  const totals = ready.map((i) => found(i.made));
  const kinds = Object.keys(NAMES) as (keyof CleanOptions)[];
  const any = kinds.some((k) => take[k] && totals.some((t) => t[k] > 0));

  const download = async () => {
    setError("");
    setBusy(true);
    let at = "";
    try {
      const { cleanWord } = await import("@/lib/word/clean");
      const out: { name: string; blob: Blob }[] = [];
      const left: { file: string; names: string[]; alt: string[] }[] = [];
      for (const { file } of ready) {
        at = file.name;
        const { bytes, names, alt } = await cleanWord(new Uint8Array(await file.arrayBuffer()), take);
        const ext = file.name.split(".").pop()!.toLowerCase();
        out.push({ name: `${baseName(file.name)}-clean.${ext}`, blob: new Blob([bytes as BlobPart], { type: TYPES[ext] ?? TYPES.docx }) });
        if (names.length || alt.length) left.push({ file: file.name, names, alt });
      }
      const one = out.length === 1;
      const blob = one ? out[0].blob : await zipFiles(out);
      const name = one ? out[0].name : "Clean Word files.zip";
      downloadBlob(blob, name);
      setResult({ blob, name, line: `${one ? name : `${plural(out.length, "file")} in ${name}`} · ${formatBytes(blob.size)}`, left });
    } catch (e) {
      console.error(e);
      setError(`${at}: ${wordProblem(e)}.`);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    clear();
    setResult(null);
    setError("");
  };

  if (result)
    return (
      <Done title={ready.length > 1 ? "Done. Your clean files are ready." : "Done. Your clean file is ready."} line={result.line}>
        {result.left.length > 0 && (
          <div className="flex basis-full justify-center">
            <div className="flex w-full max-w-xl flex-col gap-2 rounded-2xl border border-border bg-card p-3 text-left">
              {result.left.map((l) => (
                <Note key={l.file} tone="warn">
                  {ready.length > 1 && <b className="font-medium">{l.file}: </b>}
                  {l.names.length > 0 && `${people(l.names)} ${l.names.length === 1 ? "is" : "are"} still in the text itself. Search for ${l.names.length === 1 ? "the name" : "the names"} in Word if you want ${l.names.length === 1 ? "it" : "them"} gone. `}
                  {l.alt.length > 0 && `${people(l.alt)} ${l.alt.length === 1 ? "is" : "are"} in the description of a picture. Right-click the picture in Word and select View Alt Text to change it.`}
                </Note>
              ))}
            </div>
          </div>
        )}
        <Button size="lg" onClick={() => downloadBlob(result.blob, result.name)}>
          <Download /> Download again
        </Button>
        <Button size="lg" variant="outline" onClick={() => setResult(null)}>
          Back to the list
        </Button>
        <Button size="lg" variant="ghost" onClick={reset}>
          <RotateCcw /> Start over
        </Button>
      </Done>
    );

  const flip = (k: keyof CleanOptions) => (v: boolean) => setTake((t) => ({ ...t, [k]: v }));
  const n = facts && found(facts);
  const none = n ? kinds.filter((k) => !n[k]) : [];

  return (
    <div className="flex flex-col gap-4">
      <Notes skipped={skipped} error={error} />
      {!items.length ? (
        <Dropzone accept={WORD_ACCEPT} onFiles={add} title="Drop Word files to clean" noun={["a Word file", "Word files"]} hint="DOCX, up to 50 MB each" />
      ) : (
        <div className="flex flex-wrap items-start gap-6">
          <aside aria-label="Files" className="motion-enter flex min-w-0 flex-[1_1_320px] flex-col self-start overflow-hidden rounded-2xl border border-border bg-card min-[1000px]:sticky min-[1000px]:top-12">
            <div className="flex flex-col gap-3 p-5">
              <FileList
                items={items}
                open={shown?.id}
                onOpen={setOpen}
                onRemove={remove}
                line={(f) => {
                  const c = found(f);
                  const list = kinds.filter((k) => c[k]).length;
                  return list ? `${plural(list, "thing")} found` : "Nothing found";
                }}
              />
              <AddFiles onFiles={add} />
            </div>
            <Section title="Save">
              <Button size="lg" className="self-start" disabled={busy || reading > 0 || !any} onClick={() => void download()}>
                {busy ? <LoaderCircle className="animate-spin" /> : <Download />} {busy ? "Cleaning…" : ready.length > 1 ? `Download ${ready.length} clean files` : "Download clean file"}
              </Button>
              {!reading && !any && <p className="text-xs text-muted-foreground">{kinds.some((k) => totals.some((t) => t[k] > 0)) ? "Turn on something to take out first." : "There’s nothing to take out."}</p>}
              {any && !take.hidden && totals.some((t) => t.hidden > 0) && <p className="text-xs text-muted-foreground">The hidden text stays in, unless you turn it on in the list.</p>}
              <LocalNote />
            </Section>
          </aside>

          <section aria-label="What the file says" className="motion-enter flex min-w-0 flex-[999_1_480px] flex-col rounded-2xl border border-border bg-card">
            <div className="flex flex-col gap-3 p-5">
              <div className="min-w-0">
                <h2 className="font-semibold">{facts ? (none.length === kinds.length ? "This file is already clean" : "Take out of the file") : "Reading the file…"}</h2>
                <p className="text-sm text-muted-foreground wrap-anywhere">
                  {ready.length > 1 ? `Found in ${shown.file.name}. The switches count for all files.` : shown.file.name}
                </p>
              </div>
              {facts?.signed && <Note tone="warn">This file is signed. A clean copy can’t keep the signature, so it has to be signed again.</Note>}
            </div>
            {facts && n ? (
              <div key={shown.id}>
                {n.details > 0 && (
                  <Found k="details" label="Names and file details" hint="The author, dates and other things Word keeps about the file. Names on comments and changes you keep become “Author”." on={take.details} set={flip("details")}>
                    <Lines items={facts.details.map((d) => [d.label, d.value])} />
                  </Found>
                )}
                {n.comments > 0 && (
                  <Found k="comments" label={plural(n.comments, "comment")} hint={facts.comments.by.length ? by(facts.comments.by) : undefined} on={take.comments} set={flip("comments")} />
                )}
                {n.changes > 0 && (
                  <Found
                    k="changes"
                    label="Tracked changes"
                    hint={`${facts.changes.by.length ? `${by(facts.changes.by)} ` : ""}All are accepted: new text stays, and deleted text goes for good.`}
                    on={take.changes}
                    set={flip("changes")}
                  />
                )}
                {n.hidden > 0 && (
                  <Found k="hidden" label="Hidden text" hint="It doesn’t show on the page, but anyone can read it in Word. Look at it before you take it out." on={take.hidden} set={flip("hidden")}>
                    <Lines items={facts.hidden.map((t) => ["", t.length > 200 ? `${t.slice(0, 200)}…` : t])} />
                  </Found>
                )}
                {n.photos > 0 && (
                  <Found
                    k="photos"
                    label={`Details in ${plural(n.photos, "photo")}`}
                    hint={[facts.photos.places ? `${facts.photos.places === 1 ? "One says" : `${facts.photos.places} say`} where it was taken.` : "", facts.photos.cameras.length ? `Camera: ${people(facts.photos.cameras)}.` : "", "The pictures stay as sharp as they are."].filter(Boolean).join(" ")}
                    on={take.photos}
                    set={flip("photos")}
                  />
                )}
                {(none.length > 0 || facts.stays.macros || facts.stays.sheets > 0 || facts.stays.objects > 0 || facts.stays.locked) && (
                  <div className="flex flex-col gap-2 border-t border-border p-5">
                    {none.length > 0 && (
                      <p className="flex items-start gap-2 text-sm text-muted-foreground">
                        <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" /> Not in this file: {none.map((k) => NAMES[k]).join(", ")}.
                      </p>
                    )}
                    {facts.stays.sheets > 0 && (
                      <Note tone="warn">
                        {facts.stays.sheets === 1 ? "An Excel file sits" : `${facts.stays.sheets} Excel files sit`} inside this one, often behind a chart. {facts.stays.sheets === 1 ? "It keeps its" : "They keep their"} own numbers and author. Paste the chart as a picture in Word to be rid of that.
                      </Note>
                    )}
                    {facts.stays.objects > 0 && (
                      <Note tone="warn">
                        {facts.stays.objects === 1 ? "Another file or object sits inside this one. It stays, and it" : `${facts.stays.objects} other files or objects sit inside this one. They stay, and they`} can hold names. Delete {facts.stays.objects === 1 ? "it" : "them"} in Word if you don’t need {facts.stays.objects === 1 ? "it" : "them"}.
                      </Note>
                    )}
                    {facts.stays.macros && <Note tone="warn">This file has macros, which are small programs. They stay, and they can hold names too.</Note>}
                    {facts.stays.locked && <Note>Editing is limited in this file, and that stays as it is.</Note>}
                  </div>
                )}
              </div>
            ) : (
              <div className="grid place-items-center border-t border-border p-12">
                <LoaderCircle aria-label="Reading the file" className="size-5 animate-spin text-muted-foreground" />
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

/** One kind of thing in the file, with the switch that takes it out. */
function Found({ k, label, hint, on, set, children }: { k: string; label: string; hint?: string; on: boolean; set: (v: boolean) => void; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-t border-border p-5">
      <Toggle id={`cw-${k}`} label={label} hint={hint} checked={on} onChange={set} />
      {children}
    </div>
  );
}

function Lines({ items }: { items: [string, string][] }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <dl className="flex flex-col divide-y divide-border rounded-xl bg-surface px-3.5 text-sm">
        {(all ? items : items.slice(0, FEW)).map(([a, b], i) => (
          <div key={i} className="flex flex-wrap gap-x-4 py-2">
            {a && <dt className="w-36 shrink-0 text-muted-foreground wrap-anywhere">{a}</dt>}
            <dd className="min-w-0 flex-[1_1_180px] wrap-anywhere">{b}</dd>
          </div>
        ))}
      </dl>
      {items.length > FEW && (
        <Button variant="ghost" size="sm" className="self-start" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${items.length}`}
        </Button>
      )}
    </>
  );
}
