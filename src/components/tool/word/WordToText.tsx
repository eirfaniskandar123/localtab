"use client";

import { Download, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { downloadBlob } from "@/lib/image/process";
import { baseName } from "@/lib/pdf/open";
import { countText } from "@/lib/pdf/text";
import { setHandoff } from "@/lib/store/handoff";
import { cn, formatBytes } from "@/lib/utils";
import type { Doc } from "@/lib/word/model";
import { countParts, type TextFormat, wordToText } from "@/lib/word/text";
import { Section } from "@/tools/image-tools";
import { CopyMain, Note, Toggle } from "../creator/parts";
import { Dropzone } from "../Dropzone";
import { LocalNote, Notes } from "../pdf/parts";
import { useWordFiles, WORD_ACCEPT } from "./parts";

const read = async (bytes: Uint8Array): Promise<Doc> => (await import("@/lib/word/read")).readWord(bytes);

const FORMATS: Record<TextFormat, { label: string; ext: string; mime: string; line: string }> = {
  plain: { label: "Plain text", ext: "txt", mime: "text/plain", line: "Words only. Table cells have a tab between them, so a table pastes well into Excel." },
  md: { label: "Markdown", ext: "md", mime: "text/markdown", line: "Headings, lists, links, tables, bold and italic are marked with signs. Good for notes, wikis and AI chats." },
  html: { label: "HTML", ext: "html", mime: "text/html", line: "Clean code for a web page, without Word’s own styles. Good for a website or a newsletter." },
};

export function WordToText() {
  const router = useRouter();
  const { items, skipped, add, reset } = useWordFiles(read, false);
  const [format, setFormat] = useState<TextFormat>("plain");
  const [edges, setEdges] = useState(false);
  const [notes, setNotes] = useState(true);
  const it = items[0];
  const doc = it?.made;

  const text = useMemo(() => (doc ? wordToText(doc, { format, edges, notes }) : ""), [doc, format, edges, notes]);
  const plain = useMemo(() => (doc ? wordToText(doc, { format: "plain", edges, notes }) : ""), [doc, edges, notes]);
  const parts = useMemo(() => (doc ? countParts(doc) : { tables: 0, pictures: 0 }), [doc]);
  const { words, chars } = countText(plain);
  const f = FORMATS[format];
  const hasNotes = !!doc && doc.footnotes.size + doc.endnotes.size > 0;

  return (
    <div className="flex flex-col gap-4">
      <Notes skipped={skipped} />
      {!it ? (
        <Dropzone accept={WORD_ACCEPT} onFiles={add} multiple={false} title="Drop a Word file to get its text" noun={["a Word file", "Word files"]} hint="DOCX, up to 50 MB" />
      ) : (
        <div className="flex flex-wrap items-start gap-6">
          <section aria-label="Text" className="motion-enter flex min-w-0 flex-[999_1_480px] flex-col gap-4 rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold" title={it.file.name}>
                  {it.file.name}
                </p>
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  {doc ? (
                    <>
                      <b className="text-foreground">{words.toLocaleString()}</b> words · {chars.toLocaleString()} characters
                      {parts.tables > 0 && ` · ${parts.tables} ${parts.tables === 1 ? "table" : "tables"}`}
                    </>
                  ) : (
                    formatBytes(it.file.size)
                  )}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={reset}>
                Other file
              </Button>
            </div>
            {!doc ? (
              <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> Reading the text…
              </p>
            ) : (
              <>
                <textarea
                  aria-label="Text from the Word file"
                  readOnly
                  value={text}
                  placeholder="This file has no text."
                  spellCheck={false}
                  className={cn(
                    "min-h-[420px] w-full resize-y rounded-xl border border-border bg-surface p-3.5 text-[14px] leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    format !== "plain" && "font-mono text-[12.5px]",
                  )}
                />
                <div className="flex flex-wrap gap-2">
                  <CopyMain text={text} label="Copy text" />
                  <Button size="lg" variant="outline" disabled={!text} onClick={() => downloadBlob(new Blob([text], { type: `${f.mime};charset=utf-8` }), `${baseName(it.file.name)}.${f.ext}`)}>
                    <Download aria-hidden="true" /> Download .{f.ext}
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    disabled={!text}
                    onClick={() => {
                      const md = format === "md";
                      setHandoff([new File([md ? text : plain], `${baseName(it.file.name)}.${md ? "md" : "txt"}`, { type: "text/plain" })]);
                      router.push(md ? "/markdown-editor" : "/word-counter");
                    }}
                  >
                    {format === "md" ? "Open in Markdown editor" : "Open in Word counter"}
                  </Button>
                </div>
              </>
            )}
          </section>

          <aside aria-label="Text settings" className="motion-enter flex min-w-0 flex-[1_1_320px] flex-col overflow-hidden rounded-2xl border border-border bg-card">
            <Section title="Save as">
              <Segmented label="Save as" value={format} options={(Object.keys(FORMATS) as TextFormat[]).map((value) => ({ value, label: FORMATS[value].label }))} onChange={setFormat} />
              <p className="text-xs leading-relaxed text-muted-foreground">{f.line}</p>
            </Section>
            <Section title="Include">
              <div className="flex flex-col gap-3">
                <Toggle id="wt-edges" label="Page headers and footers" hint="Added once, at the start and the end." checked={edges} onChange={setEdges} />
                {hasNotes && <Toggle id="wt-notes" label="Footnotes and endnotes" hint="Numbered in the text, and listed at the end." checked={notes} onChange={setNotes} />}
              </div>
            </Section>
            {(parts.pictures > 0 || doc?.tracked) && (
              <div className="flex flex-col gap-2 border-t border-border px-5 py-4">
                {parts.pictures > 0 && (
                  <Note>
                    Pictures are left out. Save them with{" "}
                    <Link href="/pictures-from-word" className="font-medium text-foreground underline underline-offset-4">
                      Pictures from Word
                    </Link>
                    .
                  </Note>
                )}
                {doc?.tracked && <Note>This file has tracked changes. You get the text as if you accepted them all.</Note>}
              </div>
            )}
            <div className="border-t border-border p-5">
              <LocalNote />
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
