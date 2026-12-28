"use client";

import { ArrowLeftRight, ChevronDown, ChevronsUpDown, ChevronUp, FileText, LoaderCircle, RefreshCw } from "lucide-react";
import { Fragment, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import type { Part } from "@/lib/text/diff";
import { cn, formatBytes } from "@/lib/utils";
import { changeList, compareDocs, type CompareRow, countChanges, type Line } from "@/lib/word/compare";
import type { Doc } from "@/lib/word/model";
import { CopyMain, Note, Toggle } from "../creator/parts";
import { Dropzone } from "../Dropzone";
import { LocalNote, Notes } from "../pdf/parts";
import { plural } from "./draw";
import { type Item, useWordFiles, WORD_ACCEPT } from "./parts";

const read = async (bytes: Uint8Array): Promise<Doc> => (await import("@/lib/word/read")).readWord(bytes);
/** Paragraphs that stay in view round a change. */
const NEAR = 1;
const WORD_ADD = "rounded-sm bg-success/25 px-px text-foreground no-underline";
const WORD_DEL = "rounded-sm bg-destructive/20 px-px text-foreground line-through decoration-destructive/60";

export function CompareWord() {
  const { items, setItems, skipped, add, reset } = useWordFiles(read);
  // The file saved first is most likely the older version.
  const onFiles = (files: File[]) => add([...files].sort((a, b) => a.lastModified - b.lastModified));
  const [a, b] = items;
  const extra = items.length - 2;

  if (!a || !b)
    return (
      <div className="flex flex-col gap-4">
        <Notes skipped={skipped} />
        {a && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Side label="First file" item={a} />
            <Button variant="outline" size="lg" onClick={reset}>
              <RefreshCw aria-hidden="true" /> Change file
            </Button>
          </div>
        )}
        <Dropzone
          accept={WORD_ACCEPT}
          onFiles={onFiles}
          title={a ? "Now drop the other version" : "Drop two versions of a Word file"}
          noun={a ? ["the other file", "the other file"] : ["two Word files", "two Word files"]}
          hint={a ? "DOCX, up to 50 MB" : "The old one and the new one, as DOCX. They stay on your device."}
        />
      </div>
    );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Notes skipped={skipped} />
      {extra > 0 && <Note tone="warn">This tool compares two files, so {plural(extra, "other file")} {extra === 1 ? "isn’t" : "aren’t"} used.</Note>}
      <div className="flex flex-wrap items-center gap-2.5">
        <Side label="Before" item={a} />
        <Button variant="outline" size="icon" className="size-11 shrink-0" aria-label="Swap before and after" title="Swap before and after" onClick={() => setItems([b, a, ...items.slice(2)])}>
          <ArrowLeftRight aria-hidden="true" />
        </Button>
        <Side label="After" item={b} />
        <Button variant="outline" size="lg" onClick={reset}>
          <RefreshCw aria-hidden="true" /> Change files
        </Button>
      </div>
      {a.made && b.made ? (
        <Result key={`${a.id}-${b.id}`} a={a as Item<Doc> & { made: Doc }} b={b as Item<Doc> & { made: Doc }} />
      ) : (
        <p role="status" className="flex items-center gap-2 rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> Reading the files…
        </p>
      )}
    </div>
  );
}

function Side({ label, item }: { label: string; item: Item<Doc> }) {
  return (
    <div role="group" aria-label={label} className="motion-enter flex min-w-0 flex-1 basis-60 items-center gap-3 rounded-2xl border border-border bg-card p-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent">
        <FileText className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] text-muted-foreground">
          {label} · {formatBytes(item.file.size)}
        </span>
        <span className="block truncate text-[15px] font-semibold" title={item.file.name}>
          {item.file.name}
        </span>
      </span>
    </div>
  );
}

type View = "side" | "one";
type Shown = { kind: "row"; row: CompareRow; i: number; at?: number } | { kind: "fold"; from: number; count: number };

/** Paragraphs that are the same fold away, apart from the ones beside a change. */
function fold(rows: CompareRow[], open: Set<number>): Shown[] {
  const out: Shown[] = [];
  let at = 0;
  for (let i = 0; i < rows.length; ) {
    if (rows[i].t !== "same") {
      out.push({ kind: "row", row: rows[i], i: i++, at: at++ });
      continue;
    }
    let j = i;
    while (j < rows.length && rows[j].t === "same") j++;
    const [head, tail] = [i === 0 ? 0 : NEAR, j === rows.length ? 0 : NEAR];
    const hide = j - i > head + tail + 1 && !open.has(i);
    const row = (k: number) => out.push({ kind: "row", row: rows[k], i: k });
    for (let k = i; k < (hide ? i + head : j); k++) row(k);
    if (hide) {
      out.push({ kind: "fold", from: i, count: j - i - head - tail });
      for (let k = j - tail; k < j; k++) row(k);
    }
    i = j;
  }
  return out;
}

function Result({ a, b }: { a: Item<Doc> & { made: Doc }; b: Item<Doc> & { made: Doc } }) {
  const [view, setView] = useState<View>("side");
  const [caps, setCaps] = useState(false);
  const [edges, setEdges] = useState(true);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [now, setNow] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  // Two columns need room, so a phone starts with one.
  useEffect(() => {
    if (window.matchMedia("(max-width: 760px)").matches) setView("one");
  }, []);

  const o = useDeferredValue(useMemo(() => ({ caps: !caps, edges }), [caps, edges]));
  const rows = useMemo(() => compareDocs(a.made, b.made, o), [a.made, b.made, o]);
  useEffect(() => {
    setOpen(new Set());
    setNow(-1);
  }, [rows]);
  const n = useMemo(() => countChanges(rows), [rows]);
  const list = useMemo(() => changeList(rows, [a.file.name, b.file.name]), [rows, a.file.name, b.file.name]);
  const shown = useMemo(() => fold(rows, open), [rows, open]);
  const stops = rows.reduce((s, r) => s + (r.t === "same" ? 0 : 1), 0);
  const tracked = [a, b].filter((i) => i.made.tracked).map((i) => i.file.name);

  const go = (to: number) => {
    setNow(to);
    const el = box.current?.querySelector<HTMLElement>(`[data-change="${to}"]`);
    el?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <section aria-label="Differences" className="motion-enter flex min-w-0 flex-col rounded-2xl border border-border bg-card">
      <div className="flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="flex flex-wrap gap-1.5 text-[13px]">
            {n.all ? (
              <>
                {n.changed > 0 && <Chip>{n.changed.toLocaleString()} changed</Chip>}
                {n.new > 0 && <Chip className="bg-success/10 text-success">{n.new.toLocaleString()} new</Chip>}
                {n.gone > 0 && <Chip className="bg-destructive/10 text-destructive">{n.gone.toLocaleString()} gone</Chip>}
                {n.moved > 0 && <Chip>{n.moved.toLocaleString()} moved</Chip>}
              </>
            ) : (
              <Chip>The words are the same in both files{caps ? ", apart from capitals" : ""}.</Chip>
            )}
          </p>
          {n.all > 0 && <CopyMain text={list} label="Copy list of changes" />}
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Segmented
            label="Show"
            className="w-full sm:w-auto sm:min-w-[17rem]"
            value={view}
            onChange={setView}
            options={[
              { value: "side", label: "Side by side" },
              { value: "one", label: "In one text" },
            ]}
          />
          <Toggle id="cpw-caps" label="Ignore capitals" checked={caps} onChange={setCaps} />
          <Toggle id="cpw-edges" label="Headers, footers and notes" checked={edges} onChange={setEdges} />
        </div>
        {tracked.length > 0 && <Note>{tracked.join(" and ")} {tracked.length === 1 ? "has" : "have"} tracked changes. {tracked.length === 1 ? "It’s" : "They’re"} compared as if you accepted them all.</Note>}
      </div>

      {rows.length > 0 && n.all > 0 && (
        <>
          <div className="sticky top-[var(--row)] z-10 flex items-center justify-between gap-3 border-y border-border bg-card px-5 py-2 min-[1000px]:top-0">
            <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
              {now < 0 ? plural(stops, "place") : `${now + 1} of ${stops}`}
            </p>
            <span className="flex gap-1.5">
              <Button variant="outline" size="icon" className="size-11" aria-label="Previous change" disabled={now <= 0} onClick={() => go(now - 1)}>
                <ChevronUp aria-hidden="true" />
              </Button>
              <Button variant="outline" size="icon" className="size-11" aria-label="Next change" disabled={now >= stops - 1} onClick={() => go(now + 1)}>
                <ChevronDown aria-hidden="true" />
              </Button>
            </span>
          </div>
          <div ref={box} className="flex flex-col py-2 text-[15px] leading-relaxed">
            {view === "side" && (
              <div aria-hidden="true" className="grid grid-cols-2 text-[13px] text-muted-foreground">
                <span className="px-5 py-1">Before</span>
                <span className="px-5 py-1">After</span>
              </div>
            )}
            {shown.map((s) =>
              s.kind === "fold" ? (
                <button
                  key={`f${s.from}`}
                  type="button"
                  onClick={() => setOpen(new Set(open).add(s.from))}
                  className="my-1 flex min-h-11 w-full items-center justify-center gap-1.5 border-y border-border bg-surface px-5 text-[13px] text-muted-foreground hover:text-foreground"
                >
                  <ChevronsUpDown className="size-3.5" aria-hidden="true" /> Show {plural(s.count, "paragraph")} that {s.count === 1 ? "is" : "are"} the same
                </button>
              ) : (
                <Row key={s.i} row={s.row} at={s.at} on={s.at !== undefined && s.at === now} view={view} />
              ),
            )}
          </div>
        </>
      )}
      <div className="flex flex-col gap-2 border-t border-border p-5">
        <p className="text-[13px] leading-relaxed text-muted-foreground">Only words are compared. New fonts, colours, spacing, pictures and charts don’t show here.</p>
        <LocalNote />
      </div>
    </section>
  );
}

const Chip = ({ children, className }: { children: React.ReactNode; className?: string }) => <span className={cn("rounded-full bg-surface px-2.5 py-0.5 font-medium", className)}>{children}</span>;

const TAG: Partial<Record<CompareRow["t"], string>> = { new: "New", gone: "Gone", changed: "Changed", from: "Moved from here", to: "Moved here" };
const PLACE: Record<Line["place"], string> = { text: "", table: "Table", header: "Header", footer: "Footer", note: "Note" };

function Words({ parts }: { parts: Part[] }) {
  return parts.map((p, i) =>
    p.t === "=" ? (
      <Fragment key={i}>{p.s}</Fragment>
    ) : p.t === "+" ? (
      <ins key={i} className={WORD_ADD}>
        {p.s}
      </ins>
    ) : (
      <del key={i} className={WORD_DEL}>
        {p.s}
      </del>
    ),
  );
}

function Row({ row, at, on, view }: { row: CompareRow; at?: number; on: boolean; view: View }) {
  const { t, a, b, words } = row;
  const line = (b ?? a)!;
  const said = [TAG[t], PLACE[line.place]].filter(Boolean).join(" · ");
  const look = cn("min-w-0 px-5 py-1.5 whitespace-pre-wrap wrap-anywhere", line.level && "font-semibold", t === "same" && "text-muted-foreground");
  const tag = t !== "same" && <span className="block text-xs font-normal text-muted-foreground">{said}</span>;
  // Shape as well as colour tells old from new.
  const old = t === "gone" ? <del className={WORD_DEL}>{a!.text}</del> : a?.text;
  const fresh = t === "new" ? <ins className={WORD_ADD}>{b!.text}</ins> : b?.text;
  const frame = cn("border-l-2 border-transparent", on && "border-foreground bg-surface");
  if (view === "one")
    return (
      <div data-change={at} className={cn(look, frame)}>
        {tag}
        {words ? <Words parts={words.merged} /> : t === "gone" || t === "from" ? old : fresh}
      </div>
    );
  return (
    <div data-change={at} className={cn("grid grid-cols-2", frame)}>
      <div className={cn(look, "border-r border-border", (t === "gone" || t === "changed") && "bg-destructive/5")}>
        {a && tag}
        {words ? <Words parts={words.left} /> : old}
      </div>
      <div className={cn(look, (t === "new" || t === "changed") && "bg-success/5")}>
        {b && (a ? tag && <span className="block text-xs">{"\u00a0"}</span> : tag)}
        {words ? <Words parts={words.right} /> : fresh}
      </div>
    </div>
  );
}
