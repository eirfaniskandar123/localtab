"use client";

import { ArrowDown, ArrowUp, FileText, LoaderCircle, Plus, X } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { notLoaded } from "@/lib/stale-build";
import { isWordFile, MAX_WORD_BYTES, WordError } from "@/lib/word/package";
import { useHandoff } from "@/lib/store/use-handoff";
import { cn, formatBytes } from "@/lib/utils";

export const WORD_ACCEPT = [".docx", ".docm", ".dotx"];

/** Split dropped files into Word files to use and plain reasons for the rest. */
export function sortWordFiles(files: File[]): { ok: File[]; bad: string[] } {
  const ok: File[] = [];
  const bad: string[] = [];
  for (const f of files) {
    if (/\.(doc|dot|rtf|odt|pages)$/i.test(f.name)) bad.push(`${f.name}: save it as .docx in Word or Google Docs first`);
    else if (!isWordFile(f.name)) bad.push(`${f.name}: this tool takes Word files (.docx)`);
    else if (f.size > MAX_WORD_BYTES) bad.push(`${f.name}: bigger than 50 MB`);
    else ok.push(f);
  }
  return { ok, bad };
}

export const wordProblem = (e: unknown) =>
  e instanceof WordError ? e.message : notLoaded(e) ? notLoaded(e) : e instanceof TypeError && /fetch|network|load/i.test(e.message) ? "couldn’t download a font it needs. Check your connection and try again" : "couldn’t read this file";

export interface Item<T> {
  id: number;
  file: File;
  /** What the tool made of it. Undefined while it's being read. */
  made?: T;
}

/** The Word files in a tool, read one after another. A file that can't be read leaves the list, with the reason. */
export function useWordFiles<T>(read: (bytes: Uint8Array, file: File) => Promise<T>, many = true) {
  const [items, setItems] = useState<Item<T>[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const next = useRef(1);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const gone = useRef(new Set<number>());
  const how = useRef(read);
  how.current = read;

  const add = useCallback(
    (files: File[]) => {
      const { ok, bad } = sortWordFiles(files);
      if (!many && ok.length > 1) bad.push(`One file at a time, so ${ok.length - 1} ${ok.length === 2 ? "was" : "were"} skipped`);
      setSkipped(bad);
      const fresh: Item<T>[] = (many ? ok : ok.slice(0, 1)).map((file) => ({ id: next.current++, file }));
      if (!fresh.length) return;
      setItems((all) => {
        if (many) return [...all, ...fresh];
        all.forEach((i) => gone.current.add(i.id));
        return fresh;
      });
      for (const it of fresh)
        chain.current = chain.current.then(async () => {
          if (gone.current.has(it.id)) return;
          try {
            const made = await how.current(new Uint8Array(await it.file.arrayBuffer()), it.file);
            setItems((all) => all.map((x) => (x.id === it.id ? { ...x, made } : x)));
          } catch (e) {
            setItems((all) => all.filter((x) => x.id !== it.id));
            setSkipped((s) => [...s, `${it.file.name}: ${wordProblem(e)}`]);
          }
        });
    },
    [many],
  );
  useHandoff(add);
  const remove = useCallback((id: number) => {
    gone.current.add(id);
    setItems((all) => all.filter((x) => x.id !== id));
  }, []);
  const reset = useCallback(() => {
    setItems((all) => {
      all.forEach((i) => gone.current.add(i.id));
      return [];
    });
    setSkipped([]);
  }, []);
  return { items, setItems, skipped, add, remove, reset };
}

/** The files in the tool, in an order you can change. */
export function OrderList<T>({ items, onMove, onRemove, line }: { items: Item<T>[]; onMove: (at: number, by: -1 | 1) => void; onRemove: (id: number) => void; line: (made: T) => string }) {
  return (
    <ol className="flex flex-col gap-1.5">
      {items.map((it, i) => (
        <li key={it.id} className="flex flex-wrap items-center rounded-xl border border-border py-1 pl-3.5">
          <span className="w-6 shrink-0 text-sm text-muted-foreground tabular-nums">{i + 1}</span>
          <span className="min-w-0 flex-1 basis-32 py-1.5">
            <span className="line-clamp-2 text-sm font-medium wrap-anywhere" title={it.file.name}>
              {it.file.name}
            </span>
            <span className="block text-xs text-muted-foreground">
              {it.made ? line(it.made) : "Reading…"} · {formatBytes(it.file.size)}
            </span>
          </span>
          <span className="ml-auto flex shrink-0">
            <Button variant="ghost" size="icon" className="size-11" aria-label={`Move ${it.file.name} up`} disabled={i === 0} onClick={() => onMove(i, -1)}>
              <ArrowUp />
            </Button>
            <Button variant="ghost" size="icon" className="size-11" aria-label={`Move ${it.file.name} down`} disabled={i === items.length - 1} onClick={() => onMove(i, 1)}>
              <ArrowDown />
            </Button>
            <Button variant="ghost" size="icon" className="size-11" aria-label={`Remove ${it.file.name}`} onClick={() => onRemove(it.id)}>
              <X />
            </Button>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The files in the tool. Pick one to look at it. */
export function FileList<T>({ items, open, onOpen, onRemove, line }: { items: Item<T>[]; open?: number; onOpen: (id: number) => void; onRemove: (id: number) => void; line: (made: T) => string }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((it) => (
        <li key={it.id} className={cn("flex items-center rounded-xl border transition-colors", it.id === open ? "border-foreground bg-surface" : "border-border hover:border-muted-foreground")}>
          <button type="button" aria-pressed={it.id === open} onClick={() => onOpen(it.id)} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 pl-3.5 text-left">
            {it.made ? <FileText aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" /> : <LoaderCircle aria-hidden="true" className="size-5 shrink-0 animate-spin text-muted-foreground" />}
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium" title={it.file.name}>
                {it.file.name}
              </span>
              <span className="block text-xs text-muted-foreground">
                {it.made ? line(it.made) : "Reading…"} · {formatBytes(it.file.size)}
              </span>
            </span>
          </button>
          <Button variant="ghost" size="icon" className="size-11 shrink-0" aria-label={`Remove ${it.file.name}`} onClick={() => onRemove(it.id)}>
            <X />
          </Button>
        </li>
      ))}
    </ul>
  );
}

/** A button that adds more files to the list. */
export function AddFiles({ onFiles, label = "Add more files" }: { onFiles: (f: File[]) => void; label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button variant="outline" className="self-start" onClick={() => input.current?.click()}>
        <Plus aria-hidden="true" /> {label}
      </Button>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept={WORD_ACCEPT.join(",")}
        onChange={(e) => {
          onFiles([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
    </>
  );
}
