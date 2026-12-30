"use client";

import { ArrowRight, Check, Download, Shuffle } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { downloadBlob } from "@/lib/image/process";
import { checkUiFile, exampleStartFile, randomTheme, readStartFile, type UiFileReport } from "@/lib/ui-theme/builder";
import { uiCss } from "@/lib/ui-theme/css";
import { DEFAULT_THEME, STARTER_THEMES } from "@/lib/ui-theme/library";
import { UI_RELEASE } from "@/lib/ui-theme/versions";
import { LOOKS, fontLabel, type UiSettings } from "@/lib/ui-theme/settings";
import { CheckPage } from "./CheckPage";
import { DropZone, Facts, linkBtn, readText } from "./StartParts";
import type { Builder } from "./useBuilder";
import { useHold } from "./view";

export type StartTab = "template" | "pick" | "update" | "check";
type UiReport = Exclude<UiFileReport, { error: string }>;

const TABS: [StartTab, string, string][] = [
  ["template", "Use my Bootstrap template", "Read its colours, font and corners"],
  ["pick", "Pick a theme", "Start from a ready-made one"],
  ["update", "Update my ui.css", "Bring an older file up to date"],
  ["check", "Check my page", "See what a Blade or HTML page needs"],
];

/** The little thumbnail of a starter theme: its brand colour in light and dark. */
function Thumb({ s }: { s: UiSettings }) {
  const bars = (ink: string) => (
    <div className="flex flex-col gap-1.5 p-3">
      <i className="block h-2 w-3/5 rounded-full" style={{ background: s.colors.primary }} />
      <i className="block h-1.5 w-full rounded-full" style={{ background: ink }} />
      <i className="block h-1.5 w-2/5 rounded-full" style={{ background: s.colors.secondary }} />
    </div>
  );
  return (
    <div className="grid h-[72px] grid-cols-2 overflow-hidden rounded-lg border border-border" aria-hidden="true">
      <div style={{ background: "#fff" }}>{bars("#71717a")}</div>
      <div style={{ background: "#16161d" }}>{bars("#a1a1aa")}</div>
    </div>
  );
}

/** Step 1. Four ways in: read a Bootstrap template, pick a ready-made theme, bring an older ui.css up to date, or check a page. */
export function StartCard({ b, onGo, onState }: { b: Builder; onGo: (n: number) => void; onState: (s: { tab: StartTab; ready: boolean; updateOnly: boolean }) => void }) {
  const [tab, setTab] = useState<StartTab>("template");
  const [tpl, setTpl] = useState<{ name: string; settings: UiSettings } | null>(null);
  const [upd, setUpd] = useState<UiReport | null>(null);
  const [err, setErr] = useState("");
  const hold = useHold(tab);

  useEffect(() => {
    onState({ tab, ready: tab === "pick" || (tab === "template" && !!tpl), updateOnly: tab === "update" && !!upd });
  }, [tab, tpl, upd, onState]);

  const changeTab = (t: StartTab) => {
    setTab(t);
    setErr("");
  };

  const readTemplate = (name: string, text: string) => {
    // A Bootstrap template first; any other CSS still gives its brand colour and corners.
    const r = readStartFile("template", name, text, b.settings);
    const r2 = "error" in r ? readStartFile("own", name, text, b.settings) : r;
    if ("error" in r2) return setErr("error" in r ? r.error : r2.error);
    setErr("");
    b.replace(r2.settings);
    setTpl({ name, settings: r2.settings });
  };
  const readUpdate = (name: string, text: string) => {
    const r = checkUiFile(name, text, b.settings);
    if ("error" in r) return setErr(r.error);
    setErr("");
    setUpd(r);
  };
  const onTemplateFile = async (f: File) => {
    const t = await readText(f);
    if (typeof t !== "string") return setErr(t.error);
    readTemplate(f.name, t);
  };
  const onUpdateFile = async (f: File) => {
    const t = await readText(f);
    if (typeof t !== "string") return setErr(t.error);
    readUpdate(f.name, t);
  };

  const template = tpl ? (
    <div className="tb-good">
      <p className="flex items-center gap-2 text-[15px] font-semibold">
        <Check className="size-4 text-success" aria-hidden="true" /> Read {tpl.name}
      </p>
      <Facts
        items={[
          <>
            <i className="size-3.5 rounded-full ring-1 ring-black/15" style={{ background: tpl.settings.colors.primary }} aria-hidden="true" />
            Primary {tpl.settings.colors.primary}
          </>,
          <>Font: {fontLabel(tpl.settings)}</>,
          <>{tpl.settings.radius}px corners</>,
        ]}
      />
      <p className="text-[13px] text-muted-foreground">These carry over to your theme, so it matches your template from the start. You can change any of them in the next steps.</p>
      <div>
        <button type="button" className={linkBtn} onClick={() => setTpl(null)}>
          Choose another file
        </button>
      </div>
    </div>
  ) : (
    <div className="flex flex-col gap-3">
      <DropZone title="Drop your template's CSS file here" text="Its main file, like assets/css/styles.css. It's read in your browser and never uploaded." accept=".css,text/css" label="Choose a CSS file" onFile={onTemplateFile} />
      <p className="text-[13px] text-muted-foreground">
        No file to hand?{" "}
        <button
          type="button"
          className={linkBtn}
          onClick={() => {
            const f = exampleStartFile("template");
            readTemplate(f.name, f.text);
          }}
        >
          Try an example template
        </button>
      </p>
    </div>
  );

  const pick = (
    <div className="flex flex-col gap-5">
      <div role="group" aria-label="Starter themes" className="tb-starters">
        {[DEFAULT_THEME, ...STARTER_THEMES].map((t) => {
          const on = b.settings.colors.primary === t.settings.colors.primary && b.settings.look === t.settings.look && b.settings.font === t.settings.font;
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={on}
              onClick={() => b.replace(t.settings)}
            >
              <Thumb s={t.settings} />
              <b>{t.id === "default" ? "Default" : t.label.split(" · ")[0]}</b>
              <small>
                {fontLabel(t.settings)}, {LOOKS[t.settings.look].label}
              </small>
            </button>
          );
        })}
      </div>
      <div>
        <Button variant="outline" onClick={() => b.replace(randomTheme(b.settings))}>
          <Shuffle aria-hidden="true" /> Surprise me
        </Button>
      </div>
    </div>
  );

  const update = upd ? (
    upd.kind === "studio" ? (
      <div className="tb-good">
        <p className="flex items-center gap-2 text-[15px] font-semibold">
          <Check className="size-4 text-success" aria-hidden="true" /> Opened {upd.name} from Theme Studio
        </p>
        <p className="text-[13px] text-muted-foreground">There is nothing to update in this file. Adjust it here to make a ui.css.</p>
        <UpdateActions upd={upd} b={b} onGo={onGo} onAgain={() => setUpd(null)} download={false} />
      </div>
    ) : upd.current ? (
      <div className="tb-good">
        <p className="flex items-center gap-2 text-[15px] font-semibold">
          <Check className="size-4 text-success" aria-hidden="true" /> {upd.name} is up to date (ui.css {upd.version})
        </p>
        <p className="text-[13px] text-muted-foreground">Nothing to download. Your file already has everything in version {UI_RELEASE}.</p>
        <UpdateActions upd={upd} b={b} onGo={onGo} onAgain={() => setUpd(null)} download={false} />
      </div>
    ) : (
      <div className="tb-good" data-new="">
        <p className="flex items-center gap-2 text-[15px] font-semibold">
          <span className="grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
            <ArrowRight className="size-3 -rotate-90" aria-hidden="true" />
          </span>
          {upd.name} is ui.css {upd.version}. Version {UI_RELEASE} is out.
        </p>
        <div>
          <p className="mb-1.5 text-[13px] text-muted-foreground">What you get</p>
          <ul className="flex flex-col gap-1 text-[13.5px]">
            {upd.adds.map((a) => (
              <li key={a.version}>
                <b className="font-medium">{a.version}</b> · {a.text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-[13px] text-muted-foreground">It&apos;s made from the settings inside your file, so it looks the same. Replace your old file with it. That&apos;s all: your components and pages don&apos;t change.</p>
        <UpdateActions upd={upd} b={b} onGo={onGo} onAgain={() => setUpd(null)} download />
      </div>
    )
  ) : (
    <div className="flex flex-col gap-3">
      <DropZone title="Drop the ui.css you made before" text="We check its version and bring it up to date. Your colours, font and corners stay the same." accept=".css,.json,text/css,application/json" label="Open a ui.css or purpletab-theme.json" onFile={onUpdateFile} />
      <p className="text-[13px] text-muted-foreground">
        No file to hand? Try{" "}
        <button type="button" className={linkBtn} onClick={() => ((f) => readUpdate(f.name, f.text))(exampleStartFile("old"))}>
          an older file
        </button>{" "}
        or{" "}
        <button type="button" className={linkBtn} onClick={() => ((f) => readUpdate(f.name, f.text))(exampleStartFile("new"))}>
          an up-to-date one
        </button>
        .
      </p>
    </div>
  );

  return (
    <section aria-label="Start" className="tb-step">
      <div className="tb-step-head">
        <h2>How do you want to start?</h2>
        <p>Choose one. You can change everything later.</p>
      </div>
      <div role="group" aria-label="Start from" className="tb-ways">
        {TABS.map(([id, title, text]) => (
          <Fragment key={id}>
            <button type="button" aria-pressed={tab === id} onClick={(e) => (hold(e.currentTarget), changeTab(id))}>
              <b>{title}</b>
              <small>{text}</small>
            </button>
            {tab === id && (
              <div className="tb-way">
                {err && (
                  <p role="alert" className="mb-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-[14.5px]">
                    {err}
                  </p>
                )}
                {id === "template" ? template : id === "pick" ? pick : id === "update" ? update : <CheckPage b={b} onGo={onGo} onError={setErr} />}
              </div>
            )}
          </Fragment>
        ))}
      </div>
    </section>
  );
}

/** Download the new file, or carry on to change the theme. */
function UpdateActions({ upd, b, onGo, onAgain, download }: { upd: UiReport; b: Builder; onGo: (n: number) => void; onAgain: () => void; download: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      {download && (
        <div>
          <Button onClick={() => downloadBlob(new Blob([uiCss(upd.settings)], { type: "text/css" }), "ui.css")}>
            <Download aria-hidden="true" /> Download updated ui.css
          </Button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
        <span className="text-[13px] text-muted-foreground">Want to change your colours, font or corners too?</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            b.replace(upd.settings, false);
            onGo(1);
          }}
        >
          Adjust my theme <ArrowRight aria-hidden="true" />
        </Button>
        <button type="button" className={linkBtn} onClick={onAgain}>
          Choose another file
        </button>
      </div>
    </div>
  );
}
