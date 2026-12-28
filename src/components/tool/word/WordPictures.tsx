"use client";

import { Check, Download, ImageOff, LoaderCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { downloadBlob, zipFiles } from "@/lib/image/process";
import { baseName } from "@/lib/pdf/open";
import { toPng } from "@/lib/sheet/browser";
import { cn, formatBytes } from "@/lib/utils";
import { insideEmf, type WordPicture, wordPictures } from "@/lib/word/pictures";
import { Section } from "@/tools/image-tools";
import { Note } from "../creator/parts";
import { Dropzone } from "../Dropzone";
import { LocalNote, Notes } from "../pdf/parts";
import { useWordFiles, WORD_ACCEPT } from "./parts";

interface Pic extends WordPicture {
  blob: Blob;
  /** For showing it here. Empty when no browser can. */
  url: string;
  w: number;
  h: number;
}

async function read(bytes: Uint8Array): Promise<Pic[]> {
  const out: Pic[] = [];
  for (const p of await wordPictures(bytes)) {
    let item: WordPicture = p;
    // Word keeps some screenshots inside a drawing that only Windows opens. The picture in it comes out as a PNG.
    if (p.mime === "image/x-emf") {
      const png = insideEmf(p.bytes);
      if (png) {
        const small = (await toPng(png, "image/png")) ?? png;
        item = { ...p, bytes: small, mime: "image/png", name: p.name.replace(/\.emf$/, ".png") };
      }
    }
    const blob = new Blob([item.bytes as BlobPart], { type: item.mime });
    const url = URL.createObjectURL(blob);
    const size = await new Promise<[number, number]>((r) => {
      const img = new Image();
      img.onload = () => r([img.naturalWidth, img.naturalHeight]);
      img.onerror = () => r([0, 0]);
      img.src = url;
    });
    if (!size[0]) URL.revokeObjectURL(url);
    out.push({ ...item, blob, url: size[0] ? url : "", w: size[0], h: size[1] });
  }
  return out;
}

const WHERE: Record<WordPicture["where"], string> = { body: "", header: "Header or footer", note: "Footnote", unused: "Not on a page" };

export function WordPictures() {
  const { items, skipped, add, reset } = useWordFiles(read, false);
  const it = items[0];
  const pics = it?.made;
  const [left, setLeft] = useState<Set<string>>(new Set());
  const [as, setAs] = useState<"same" | "png">("same");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Logos in headers are on. Pictures that no page shows are off, since you may not know they're there.
    setLeft(new Set((pics ?? []).filter((p) => p.where === "unused").map((p) => p.ref)));
    setAs("same");
    return () => pics?.forEach((p) => p.url && URL.revokeObjectURL(p.url));
  }, [pics]);

  const chosen = useMemo(() => (pics ?? []).filter((p) => !left.has(p.ref)), [pics, left]);
  const total = chosen.reduce((a, p) => a + p.blob.size, 0);
  const hidden = (pics ?? []).filter((p) => p.where === "unused").length;
  const old = (pics ?? []).filter((p) => !p.url).length;

  const save = async () => {
    if (!it || !chosen.length) return;
    setBusy(true);
    try {
      const files: { name: string; blob: Blob }[] = [];
      for (const p of chosen) {
        const png = as === "png" && p.mime !== "image/png" && p.url ? await toPng(p.bytes, p.mime) : null;
        files.push(png ? { name: p.name.replace(/\.\w+$/, ".png"), blob: new Blob([png as BlobPart], { type: "image/png" }) } : { name: p.name, blob: p.blob });
      }
      if (files.length === 1) downloadBlob(files[0].blob, files[0].name);
      else downloadBlob(await zipFiles(files), `${baseName(it.file.name)} pictures.zip`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Notes skipped={skipped} />
      {!it ? (
        <Dropzone accept={WORD_ACCEPT} onFiles={add} multiple={false} title="Drop a Word file to get its pictures" noun={["a Word file", "Word files"]} hint="DOCX, up to 50 MB" />
      ) : (
        <div className="flex flex-wrap items-start gap-6">
          <section aria-label="Pictures" className="motion-enter flex min-w-0 flex-[999_1_480px] flex-col gap-4 rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold" title={it.file.name}>
                  {it.file.name}
                </p>
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  {pics ? (
                    <>
                      <b className="text-foreground">{pics.length}</b> {pics.length === 1 ? "picture" : "pictures"}
                      {pics.length > 0 && ` · ${chosen.length} picked · ${formatBytes(total)}`}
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
            {!pics ? (
              <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> Looking for pictures…
              </p>
            ) : !pics.length ? (
              <Note>This file has no pictures in it. Charts and shapes that Word draws itself aren’t pictures.</Note>
            ) : (
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(170px,42%),1fr))] gap-3">
                {pics.map((p) => {
                  const on = !left.has(p.ref);
                  return (
                    <li key={p.ref} className={cn("flex flex-col overflow-hidden rounded-xl border transition-colors", on ? "border-foreground" : "border-border")}>
                      <button
                        type="button"
                        aria-pressed={on}
                        aria-label={`${p.name}${p.alt ? `: ${p.alt}` : ""}`}
                        onClick={() =>
                          setLeft((s) => {
                            const n = new Set(s);
                            if (on) n.add(p.ref);
                            else n.delete(p.ref);
                            return n;
                          })
                        }
                        className="relative grid aspect-[4/3] w-full place-items-center bg-white"
                      >
                        {p.url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.url} alt="" className={cn("absolute inset-2 size-[calc(100%-1rem)] object-contain transition-opacity", !on && "opacity-40")} />
                        ) : (
                          <ImageOff aria-hidden="true" className="size-7 text-zinc-500" />
                        )}
                        <span className={cn("absolute top-2 left-2 grid size-6 place-items-center rounded-md border", on ? "border-foreground bg-foreground text-background" : "border-zinc-300 bg-white")}>{on && <Check aria-hidden="true" className="size-4" />}</span>
                      </button>
                      <div className="flex items-center gap-1 border-t border-border py-1 pr-1 pl-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium" title={p.name}>
                            {p.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">{[p.w && `${p.w} × ${p.h}`, formatBytes(p.blob.size), WHERE[p.where]].filter(Boolean).join(" · ")}</p>
                        </div>
                        <Button variant="ghost" size="icon" className="size-10 shrink-0" aria-label={`Download ${p.name}`} onClick={() => downloadBlob(p.blob, p.name)}>
                          <Download />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {!!pics?.length && (
            <aside aria-label="Save the pictures" className="motion-enter flex min-w-0 flex-[1_1_320px] flex-col overflow-hidden rounded-2xl border border-border bg-card">
              <Section title="Save as">
                <Segmented
                  label="Save as"
                  value={as}
                  options={[
                    { value: "same", label: "As they are" },
                    { value: "png", label: "All PNG" },
                  ]}
                  onChange={setAs}
                />
                <p className="text-xs leading-relaxed text-muted-foreground">{as === "same" ? "The same files that Word keeps, without shrinking them again." : "For programs that don’t open every type. Photos get bigger as PNG."}</p>
                <Button size="lg" className="self-start" disabled={!chosen.length || busy} onClick={save}>
                  {busy ? <LoaderCircle className="animate-spin" /> : <Download />} {chosen.length === 1 ? "Download picture" : `Download ${chosen.length} pictures`}
                </Button>
              </Section>
              {(hidden > 0 || old > 0) && (
                <div className="flex flex-col gap-2 border-t border-border px-5 py-4">
                  {hidden > 0 && <Note>{hidden === 1 ? "One picture is" : `${hidden} pictures are`} in the file but on no page, so {hidden === 1 ? "it isn’t" : "they aren’t"} picked. They may be left over from an older version.</Note>}
                  {old > 0 && <Note>{old === 1 ? "One picture is" : `${old} pictures are`} in a type that browsers can’t show. {old === 1 ? "It downloads" : "They download"} as {old === 1 ? "it is" : "they are"}.</Note>}
                </div>
              )}
              <div className="border-t border-border p-5">
                <LocalNote />
              </div>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
