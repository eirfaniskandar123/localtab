"use client";

import { ArrowRight, Download } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { CodeBox, CopyButton } from "@/components/ui-library/Code";
import { CodeLine } from "@/components/ui-library/ScriptSetup";
import { downloadBlob } from "@/lib/image/process";
import { uiCss } from "@/lib/ui-theme/css";
import { EXPORT_MINIFIED_KEY, cssLine, cssName, exportCss, sizeLabel, starterLayout } from "@/lib/ui-theme/export-files";
import { showInLibrary } from "@/lib/ui-theme/library";
import { minifyCss } from "@/lib/ui-theme/minify";
import { scriptFor } from "@/lib/ui-theme/parts";
import { ALL_UTILITIES, UTILITY_GROUPS, type UtilityGroup } from "@/lib/ui-theme/settings";
import { ChipGroup } from "./card/ChipGroup";
import { ComponentPicks } from "./ComponentPicks";
import { ExportScript } from "./ExportScript";
import { ThemeCard } from "./card/ThemeCard";
import { Hint } from "./controls";
import { linkBtn } from "./StartParts";
import type { Builder } from "./useBuilder";

const UTILITY_INFO: Record<UtilityGroup, [string, string, UtilityGroup | null]> = {
  colors: ["Colour utilities", "ui-bg-indigo-500, ui-text-rose-700, ui-border-primary-300 …", null],
  text: ["Text sizes and weights", "ui-text-xs to ui-text-5xl, ui-font-semibold", null],
  shape: ["Corners, shadows and borders", "ui-rounded-2xl, ui-shadow-lg, ui-border", null],
  screens: ["Screen-size versions", "md:ui-text-2xl, lg:ui-shadow-lg … for text, corners and shadows", null],
  states: ["Hover and focus versions", "hover:ui-bg-primary-600, focus:ui-border-success-500", "colors"],
  gradients: ["Gradient building blocks", "ui-bg-linear-to-r ui-from-primary ui-to-rose-500, ui-bg-radial, ui-from-10%", null],
  motion: ["Motion", "ui-transition, hover:ui-scale-105, ui-animate-pulse", null],
  layout: ["Grid, space and size", "md:ui-grid-cols-3, ui-py-20, ui-size-10, ui-max-w-2xl", null],
  effects: ["Opacity, rings and blur", "ui-opacity-50, ui-ring-2, ui-backdrop-blur, ui-grayscale", null],
};
/** Where the font files go, and ui.css with them as one ZIP. */
function FontFilesStep({ b, css, name, n }: { b: Builder; css: string; name: string; n: number }) {
  const cf = b.settings.customFont!;
  const files = b.fontFiles;
  const dir = "public/css/fonts";
  const [busy, setBusy] = useState(false);
  const zip = async () => {
    if (!files) return;
    setBusy(true);
    try {
      const { default: JSZip } = await import("jszip");
      const z = new JSZip();
      z.file(name, css);
      for (const f of files.faces) z.file(`fonts/${f.file}`, f.data);
      downloadBlob(await z.generateAsync({ type: "blob" }), "ui-css-with-fonts.zip");
    } finally {
      setBusy(false);
    }
  };
  return (
    <li>
      <p>
        <b>{n}.</b> Save your font files in a fonts folder next to {name}, in {dir}.
      </p>
      <CodeBox title={`${dir}/`} code={cf.faces.map((f) => f.file).join("\n")} copyLabel="Copy the font file names" />
      {files ? (
        <button type="button" onClick={zip} disabled={busy} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium hover:border-primary/60 disabled:opacity-60">
          <Download className="size-4" aria-hidden="true" /> {busy ? "Making the ZIP…" : `Download ${name} with the fonts (ZIP)`}
        </button>
      ) : (
        <Hint>The font files aren&apos;t in this browser, so they can&apos;t go in a ZIP. Use the copies you have, or add them again in the Text step.</Hint>
      )}
      <Hint>
        {name} finds them at <code>fonts/…</code>, next to itself. Keep the file names as they are.
      </Hint>
    </li>
  );
}

/** Step 7. The file and how to add it, then what to leave out of it. */
export function ExportCard({ b }: { b: Builder }) {
  const s = b.settings;
  const [unfold, setUnfold] = useState(false);

  // Minified is a choice of the person, kept in this browser and not in the theme.
  const [minified, setMinified] = useState(false);
  useEffect(() => {
    try {
      setMinified(localStorage.getItem(EXPORT_MINIFIED_KEY) === "1");
    } catch {
      /* private mode: the switch just starts off */
    }
  }, []);
  const chooseMinified = (v: boolean) => {
    setMinified(v);
    try {
      localStorage.setItem(EXPORT_MINIFIED_KEY, v ? "1" : "0");
    } catch {
      /* not saved */
    }
  };

  const file = useMemo(() => exportCss(s, minified), [s, minified]);
  const readable = useMemo(() => (minified ? uiCss(s) : file), [s, minified, file]);
  const fileName = cssName(minified);
  // Both sizes, for the switch.
  const fileSizes = useMemo(() => ({ raw: readable.length, min: minified ? file.length : minifyCss(readable).length }), [readable, file, minified]);
  const U = s.utilities;
  // The size of the file this person would download, for some other settings.
  const measure = useMemo(() => (t: typeof s) => (minified ? minifyCss(uiCss(t)) : uiCss(t)).length, [minified]);
  const measureLeaveOut = useMemo(() => (leaveOut: string[]) => measure({ ...s, leaveOut }), [measure, s]);
  // What each group adds to this theme's file: the file with it, minus the file without it.
  const sizes = useMemo(() => {
    const full = measure({ ...s, utilities: { ...ALL_UTILITIES } });
    return {
      ...(Object.fromEntries(UTILITY_GROUPS.map((g) => [g, full - measure({ ...s, utilities: { ...ALL_UTILITIES, [g]: false, ...(g === "colors" ? { states: false } : {}) } })])) as Record<UtilityGroup, number>),
      datatables: measure({ ...s, datatables: true }) - measure({ ...s, datatables: false }),
    };
  }, [s, measure]);
  const kb = (n: number) => `+${sizeLabel(Math.max(100, n))}`;
  const script = useMemo(() => scriptFor(s.leaveOut), [s.leaveOut]);
  const layout = useMemo(() => starterLayout({ dark: s.dark, minified, script: script.needed }), [s.dark, minified, script.needed]);
  const custom = s.font === "custom" && s.customFont;
  // The things to do are numbered as they appear: the file, then the fonts, the link, ui.js, the components.
  const nFont = 2;
  const nLink = custom ? 3 : 2;
  const nScript = nLink + 1;
  const nOpen = nScript + (script.needed ? 1 : 0);

  const toggles: { id: string; label: string; hint: string; size: string; on: boolean; blocked?: boolean; set: (v: boolean) => void }[] = [
    ...UTILITY_GROUPS.map((g) => {
      const [label, example, needs] = UTILITY_INFO[g];
      const blocked = !!((needs && !U[needs]) || (g === "screens" && !U.text && !U.shape));
      return { id: g, label, hint: blocked ? (g === "states" ? "Needs the colour utilities" : "Needs text or corners") : example, size: kb(sizes[g]), on: U[g] && !blocked, blocked, set: (v: boolean) => b.update({ utilities: { ...U, [g]: v } }) };
    }),
    { id: "datatables", label: "DataTables look", hint: "For pages that use the DataTables jQuery plugin", size: kb(sizes.datatables), on: s.datatables, set: (v) => b.update({ datatables: v }) },
  ];

  const panel = (
    <div className="tb-todo">
      <ol className="tb-do">
        <li>
          <p>
            <b>1.</b> Save it in <code>public/css</code>.
          </p>
          <label htmlFor="export-minified" className="tb-small">
            <span>
              <b>Minified</b>
              <small>
                {sizeLabel(fileSizes.raw)} becomes {sizeLabel(fileSizes.min)}. It is harder to read, and it opens in Theme Builder too.
              </small>
            </span>
            <Switch id="export-minified" checked={minified} onCheckedChange={chooseMinified} />
          </label>
          <div className="flex gap-2">
            <Button className="min-w-0 flex-1" onClick={() => downloadBlob(new Blob([file], { type: "text/css" }), fileName)}>
              <Download aria-hidden="true" /> Download {fileName} <span className="font-medium">· {sizeLabel(file.length)}</span>
            </Button>
            <CopyButton text={file} label={`Copy the whole ${fileName}`} className="h-11 justify-center px-3" />
          </div>
        </li>
        {custom && <FontFilesStep b={b} css={file} name={fileName} n={nFont} />}
        <li>
          <p>
            <b>{nLink}.</b> Add one line after Bootstrap, in your layout.
          </p>
          <CodeLine code={cssLine(minified)} label={`Copy the ${fileName} line`} />
          <details className="rounded-lg border border-border bg-card">
            <summary className="cursor-pointer select-none px-3 py-2 text-[13px] font-medium text-muted-foreground hover:text-foreground">Or start from a layout file</summary>
            <div className="flex flex-col gap-2 border-t border-border p-3">
              <p className="text-[13px] text-muted-foreground">
                A page layout with Bootstrap and your files already in it. Save it as <code className="font-mono text-foreground">resources/views/components/layouts/app.blade.php</code>, then wrap a page in <code className="font-mono text-foreground">&lt;x-layouts.app&gt;</code>.
              </p>
              <button
                type="button"
                onClick={() => downloadBlob(new Blob([layout], { type: "text/plain" }), "app.blade.php")}
                className="inline-flex h-9 w-fit items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium hover:border-primary/60"
              >
                <Download className="size-4" aria-hidden="true" /> Download app.blade.php
              </button>
              <CodeBox title="app.blade.php" code={layout} copyLabel="Copy the layout" maxHeight={240} />
            </div>
          </details>
        </li>
        {script.needed && (
          <li>
            <p>
              <b>{nScript}.</b> Some of what you kept needs ui.js. Add it once, too.
            </p>
            <ExportScript modules={script.modules} minified={minified} />
          </li>
        )}
        <li>
          <p>
            <b>{nOpen}.</b> Copy components. The library shows them in this theme.
          </p>
          <Link href="/components" onClick={() => showInLibrary(b.settings, b.id)} className="inline-flex h-9 w-fit items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium hover:border-primary/60">
            Open the components <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </li>
      </ol>
      {!script.needed && <Hint>Nothing you kept needs ui.js. Add it only if you write a colour code in a class, like <code>ui-btn-[#0f766e]</code>.</Hint>}
      <Hint>
        To change it later, choose <b>Update my ui.css</b> in step 1. Your settings are inside the file.
      </Hint>
    </div>
  );

  return (
    <ThemeCard label="Export" lead="Your ui.css is ready. Save it, add one line, and you're done." details={null} onClose={() => undefined} list>
      {panel}
      <ComponentPicks leaveOut={s.leaveOut} onChange={(leaveOut) => b.update({ leaveOut })} measure={measureLeaveOut} kb={(bytes) => sizeLabel(Math.max(100, bytes))} />
      <ChipGroup title="Utilities and DataTables" note="Leave out what you don't use. The size updates.">
        {toggles.map((t) => (
          <div key={t.id} className="tb-row tb-tick" data-off={t.blocked ? "" : undefined}>
            <label title={t.hint}>
              <input type="checkbox" checked={t.on} disabled={t.blocked} onChange={(e) => t.set(e.target.checked)} />
              <b>{t.label}</b>
              <small>{t.size}</small>
            </label>
          </div>
        ))}
      </ChipGroup>
      <div className="tb-whole">
        <button type="button" onClick={() => setUnfold((u) => !u)} aria-expanded={unfold} className={linkBtn}>
          {unfold ? "Hide the file" : "Show the whole file"}
        </button>
        {unfold && <CodeBox title="ui.css" code={readable} copyLabel="Copy ui.css" maxHeight={460} />}
      </div>
    </ThemeCard>
  );
}
