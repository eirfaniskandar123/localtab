"use client";

import { ArrowRight, Download } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { CopyButton } from "@/components/ui-library/Code";
import { CodeLine } from "@/components/ui-library/ScriptSetup";
import { downloadBlob } from "@/lib/image/process";
import { uiCss } from "@/lib/ui-theme/css";
import { EXPORT_MINIFIED_KEY, cssLine, cssName, exportCss, jsLine, jsName, sizeLabel, starterLayout } from "@/lib/ui-theme/export-files";
import { showInLibrary } from "@/lib/ui-theme/library";
import { minifyCss } from "@/lib/ui-theme/minify";
import { COMPONENT_IDS, SCRIPT_MODULE_LABEL, includedComponents, scriptFor } from "@/lib/ui-theme/parts";
import { ALL_UTILITIES, UTILITY_GROUPS, type UiSettings } from "@/lib/ui-theme/settings";
import { CheckPage } from "./CheckPage";
import { ComponentPicks } from "./ComponentPicks";
import { Step } from "./parts";
import type { Builder } from "./useBuilder";

type Way = "all" | "page" | "pick";
const WAYS: [Way, string, string][] = [
  ["all", "Everything", "Every component and class. The easiest start."],
  ["page", "Only what my page uses", "Paste a page, and see what it needs."],
  ["pick", "Let me pick", "Untick what you don't use."],
];
const EVERYTHING = { leaveOut: [] as string[], utilities: { ...ALL_UTILITIES }, datatables: true };
const hasAll = (s: UiSettings) => s.leaveOut.length === 0 && s.datatables && UTILITY_GROUPS.every((g) => s.utilities[g]);
const LIST = new Intl.ListFormat("en-GB");
/** What was picked before "Everything", for when you go back to picking. */
let before: { id: string; picks: Pick<UiSettings, "leaveOut" | "utilities" | "datatables"> } | null = null;

/** A part of the work, with its number. */
const Part = ({ n, title, lead, children }: { n: number; title: string; lead: ReactNode; children: ReactNode }) => (
  <section className="tb-part">
    <div>
      <i aria-hidden="true">{n}</i>
      <h3>{title}</h3>
      <p>{lead}</p>
    </div>
    <div>{children}</div>
  </section>
);

/** The ui.js for what you kept, or null while it is made. It is built here, in the browser, from its parts. */
function useScript(modules: string, minified: boolean) {
  const key = `${modules}|${minified}`;
  const [built, setBuilt] = useState<{ key: string; js: string } | null>(null);
  useEffect(() => {
    let alive = true;
    void import("@/lib/ui-theme/ui-script-parts").then((m) => alive && setBuilt({ key, js: m.buildScript((modules ? modules.split(",") : []) as Parameters<typeof m.buildScript>[0], minified) }));
    return () => {
      alive = false;
    };
  }, [key, modules, minified]);
  return built?.key === key ? built.js : null;
}

/** Step 7. What goes in the file, the file itself, and how to add it. */
export function ExportCard({ b }: { b: Builder }) {
  const s = b.settings;
  const [way, setWay] = useState<Way>(() => (hasAll(s) ? "all" : "pick"));
  const [busy, setBusy] = useState(false);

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
  // Another theme opened here: it can leave other things out.
  const [theme, setTheme] = useState(b.id);
  if (theme !== b.id) {
    setTheme(b.id);
    setWay(hasAll(s) ? "all" : "pick");
  }

  const choose = (to: Way) => {
    if (to === "all" && !hasAll(s)) {
      before = { id: b.id, picks: { leaveOut: s.leaveOut, utilities: s.utilities, datatables: s.datatables } };
      b.update(EVERYTHING);
    } else if (to === "pick" && hasAll(s) && before?.id === b.id) {
      b.update(before.picks);
      before = null;
    }
    setWay(to);
  };

  const file = useMemo(() => exportCss(s, minified), [s, minified]);
  const measure = useMemo(() => (t: UiSettings) => (minified ? minifyCss(uiCss(t)) : uiCss(t)).length, [minified]);
  const most = useMemo(() => measure({ ...s, ...EVERYTHING }), [measure, s]);
  const css = cssName(minified);
  const script = useMemo(() => scriptFor(s.leaveOut), [s.leaveOut]);
  const js = useScript(script.modules.join(","), minified);
  const jsFile = jsName(minified);
  const own = s.font === "custom" ? s.customFont : null;
  const fonts = own && b.fontFiles;
  const zipped = script.needed || !!fonts;
  const kept = useMemo(() => includedComponents(s.leaveOut).size, [s.leaveOut]);

  const saveCss = () => downloadBlob(new Blob([file], { type: "text/css" }), css);
  const saveAll = async () => {
    setBusy(true);
    try {
      const { default: JSZip } = await import("jszip");
      const z = new JSZip();
      z.file(`css/${css}`, file);
      for (const f of fonts?.faces ?? []) z.file(`css/fonts/${f.file}`, f.data);
      if (script.needed && js) z.file(`js/${jsFile}`, js);
      downloadBlob(await z.generateAsync({ type: "blob", compression: "DEFLATE" }), "ui-files.zip");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Step label="Export" title="Get your files" lead="Three short parts, and your theme is on your pages." plain>
      <Part n={1} title="Choose what goes in" lead="A smaller file loads faster. It always keeps your colours, font and shape.">
        <div role="group" aria-label="What goes in the file" className="tb-ways" data-three="">
          {WAYS.map(([id, title, text]) => (
            <button key={id} type="button" aria-pressed={way === id} onClick={() => choose(id)}>
              <b>{title}</b>
              <small>{text}</small>
            </button>
          ))}
        </div>
        {way === "page" && (
          <div className="tb-way">
            <CheckPage b={b} onDone={() => setWay("pick")} />
          </div>
        )}
        {way === "pick" && <ComponentPicks b={b} measure={measure} />}
        <div className="tb-total">
          <p role="status">
            <b>{sizeLabel(file.length)}</b> {kept === COMPONENT_IDS.length ? `with all ${kept} components` : `with ${kept} of ${COMPONENT_IDS.length} components`}
          </p>
          <span aria-hidden="true">
            <i style={{ transform: `scaleX(${Math.min(1, file.length / most)})` }} />
          </span>
        </div>
      </Part>

      <Part n={2} title="Download" lead={zipped ? "Unzip it in your project's public folder. Every file is in its place." : "Save it in your project's public/css folder."}>
        <div className="tb-get">
          {zipped ? (
            <Button size="lg" disabled={busy || (script.needed && !js)} onClick={saveAll}>
              <Download aria-hidden="true" /> {busy ? "Making the ZIP…" : "Download your files (ZIP)"}
            </Button>
          ) : (
            <Button size="lg" onClick={saveCss}>
              <Download aria-hidden="true" /> Download {css} · {sizeLabel(file.length)}
            </Button>
          )}
          <label htmlFor="export-minified" className="tb-switch">
            <Switch id="export-minified" checked={minified} onCheckedChange={chooseMinified} />
            <span>
              Minified <small>Smaller, and harder to read</small>
            </span>
          </label>
        </div>
        <ul className="tb-files" aria-label="Files">
          <li>
            <code>public/css/{css}</code>
            <small>Your theme and the components</small>
            <span>
              <CopyButton text={file} label={`Copy the whole ${css}`} />
              {zipped && (
                <button type="button" onClick={saveCss}>
                  Download {css} · {sizeLabel(file.length)}
                </button>
              )}
            </span>
          </li>
          {script.needed && (
            <li>
              <code>public/js/{jsFile}</code>
              <small>For {LIST.format(["select menus", "colour fields", ...script.modules.map((m) => SCRIPT_MODULE_LABEL[m])])}</small>
              <span>
                <button type="button" disabled={!js} onClick={() => js && downloadBlob(new Blob([js], { type: "text/javascript" }), jsFile)}>
                  Download {jsFile} {js && `· ${sizeLabel(js.length)}`}
                </button>
              </span>
            </li>
          )}
          {own?.faces.map((f) => (
            <li key={f.file}>
              <code>public/css/fonts/{f.file}</code>
              <small>{fonts ? "Your font. Keep its file name." : "Not in this browser, so it can't go in the ZIP. Use your own copy."}</small>
            </li>
          ))}
        </ul>
        {!script.needed && (
          <p className="tb-say">
            Nothing you kept needs ui.js. Add it only for a colour code in a class, like <code>ui-btn-[#0f766e]</code>.
          </p>
        )}
      </Part>

      <Part n={3} title="Add it to your project" lead={`Put ${script.needed ? "these two lines" : "this line"} in the head of your layout, after Bootstrap.`}>
        <div className="tb-add-lines">
          <CodeLine code={cssLine(minified)} label={`Copy the ${css} line`} />
          {script.needed && <CodeLine code={jsLine(minified)} label={`Copy the ${jsFile} line`} />}
        </div>
        <div className="tb-get">
          <Button variant="outline" asChild>
            <Link href="/components" onClick={() => showInLibrary(b.settings, b.id)}>
              Open the components <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Button variant="outline" onClick={() => downloadBlob(new Blob([starterLayout({ dark: s.dark, minified, script: script.needed })], { type: "text/plain" }), "app.blade.php")}>
            <Download aria-hidden="true" /> Download app.blade.php
          </Button>
        </div>
        <p className="tb-say">
          app.blade.php is a Laravel layout with the lines already in it. Save it in <code>resources/views/components/layouts</code>. To change your theme later, choose <b>Update my ui.css</b> in the Start step.
        </p>
      </Part>
    </Step>
  );
}
