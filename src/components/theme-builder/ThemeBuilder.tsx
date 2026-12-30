"use client";

import { ArrowLeft, ArrowRight, Check, Plus, Trash2 } from "lucide-react";
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SelectMenu } from "@/components/ui/select-menu";
import { changedAgo } from "@/lib/time-ago";
import { ButtonsCard } from "./ButtonsCard";
import { ColourCard } from "./ColourCard";
import { ExportCard } from "./ExportCard";
import { usePageFont, usePreviewFont } from "./FontUpload";
import { MotionCard } from "./MotionCard";
import { OnAPage } from "./OnAPage";
import { ShapeCard } from "./ShapeCard";
import { StartCard, type StartTab } from "./StartCard";
import { STEPS, Stepper } from "./Stepper";
import { TextCard } from "./TextCard";
import { useBuilder, type Builder } from "./useBuilder";
import { Shown, useMode, useSheet } from "./view";

/** The theme's name, the other themes in this browser, and a way to delete it. */
function YourTheme({ b }: { b: Builder }) {
  const [asking, setAsking] = useState(false);
  const s = b.settings;
  return (
    <div className="tb-theme">
      {asking ? (
        <div className="tb-asking">
          <span>Delete “{s.name}”?</span>
          <button type="button" onClick={() => (b.remove(), setAsking(false))}>
            Delete
          </button>
          <button type="button" autoFocus onClick={() => setAsking(false)}>
            Keep it
          </button>
        </div>
      ) : (
        <div>
          <input value={s.name} onChange={(e) => b.update({ name: e.target.value })} aria-label="Theme name" />
          <SelectMenu
            label="Your themes"
            text="Your themes"
            search="Find a theme"
            emptyText="No theme with that name"
            className="tb-themes"
            value={b.id}
            onChange={(v) => (v.startsWith("studio:") ? b.openStudio(v.slice(7)) : b.open(v))}
            groups={[
              { items: b.themes.map((t) => ({ value: t.id, label: t.settings.name, dot: t.settings.colors.primary, meta: t.id === b.id ? "Open now" : changedAgo(t.updatedAt) })) },
              ...(b.studio.length ? [{ label: "From Theme Studio (opens a copy)", items: b.studio.map((t) => ({ value: `studio:${t.id}`, label: t.name, dot: t.brand, tag: "Theme Studio", meta: changedAgo(t.updatedAt) })) }] : []),
            ]}
            actions={[{ label: "New theme", icon: <Plus aria-hidden="true" />, onSelect: () => b.create() }]}
          />
          <button type="button" onClick={() => setAsking(true)} aria-label="Delete this theme" title="Delete this theme">
            <Trash2 aria-hidden="true" />
          </button>
        </div>
      )}
      <p>
        <Check aria-hidden="true" /> Saved in this browser
      </p>
    </div>
  );
}

/** The Theme Builder: the steps in a row, one sheet with the settings of a step and an example beside each, and your theme on a page below it. */
export function ThemeBuilder() {
  const b = useBuilder();
  const [step, setStep] = useState(0);
  const [start, setStart] = useState<{ tab: StartTab; ready: boolean; updateOnly: boolean }>({ tab: "template", ready: false, updateOnly: false });
  const [at, setAt] = useState<string | null>(null);
  const [colour, setColour] = useState("primary");
  const [mode, pickMode] = useMode();
  // The examples are made again on every change. Typing and dragging stay smooth while they catch up.
  const shown = useDeferredValue(b.settings);
  const sheet = useSheet(shown);
  const darkOff = b.settings.dark === "off";
  // eslint-disable-next-line react-hooks/exhaustive-deps -- pickMode does the same every time
  const view = useMemo(() => ({ at, setAt, colour, setColour, mode, pickMode, darkOff, sheet }), [at, colour, mode, darkOff, sheet]);
  // The fonts, for the examples in the page itself.
  usePageFont(b.settings.font === "custom" ? b.fontFiles : null);
  useEffect(() => {
    if (document.getElementById("pt-fonts")) return;
    const l = document.createElement("link");
    l.id = "pt-fonts";
    l.rel = "stylesheet";
    l.href = "/vendor/fonts/fonts.css";
    document.head.appendChild(l);
  }, []);
  // A theme made from Color palette opens on its colours, ready to trim and change.
  useEffect(() => {
    if (b.fromPalette) setStep(1);
  }, [b.fromPalette]);
  // A ui.css sent from Components: open on its colours.
  useEffect(() => {
    if (b.openedFile) setStep(1);
  }, [b.openedFile]);

  const font = usePreviewFont(b);
  const updateOnly = step === 0 && start.updateOnly;
  const last = step === STEPS.length - 1;
  const canGoOn = !last && !(step === 0 && (!start.ready || updateOnly));
  const goStep = (n: number) => {
    setAt(null);
    setStep(Math.max(0, Math.min(STEPS.length - 1, n)));
  };

  const name = STEPS[step];
  // Your theme on a page: once there is a theme to see, and not beside the files.
  const onPage = name === "Export" ? false : name === "Start" ? start.ready : true;

  // A new step starts at its top, also after scrolling down in the one before.
  const cols = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const top = cols.current!.getBoundingClientRect().top;
    if (top < 0) scrollBy({ top: top - 16, behavior: "instant" });
  }, [step]);

  return (
    <>
      <div className="tb-head">
        <div>
          <h1>Theme Builder</h1>
          <p>Set your colours, buttons, text and shape. Download them as one CSS file for all your components.</p>
        </div>
        <YourTheme b={b} />
      </div>

      <div ref={cols} className="tb-cols">
        <Stepper step={step} onStep={goStep} settings={b.settings} dimFrom={updateOnly ? 1 : undefined} />
        <Shown.Provider value={view}>
          <div key={step} className="tb-sheet">
            {name === "Start" && <StartCard b={b} onGo={goStep} onState={setStart} />}
            {name === "Colour" && <ColourCard b={b} />}
            {name === "Buttons" && <ButtonsCard b={b} shown={shown} font={font} />}
            {name === "Text" && <TextCard b={b} />}
            {name === "Shape" && <ShapeCard b={b} shown={shown} />}
            {name === "Motion" && <MotionCard b={b} shown={shown} />}
            {name === "Export" && <ExportCard b={b} />}
            {updateOnly && <p className="tb-done">You&apos;re done if you only wanted to update. The other steps are only for changing your theme.</p>}
            {(step > 0 || canGoOn) && (
              <div className="tb-foot">
                {step > 0 && (
                  <Button variant="outline" onClick={() => goStep(step - 1)}>
                    <ArrowLeft aria-hidden="true" /> Back
                  </Button>
                )}
                {canGoOn && (
                  <Button className="ml-auto" onClick={() => goStep(step + 1)}>
                    Next: {STEPS[step + 1]} <ArrowRight aria-hidden="true" />
                  </Button>
                )}
              </div>
            )}
          </div>
          {onPage && <OnAPage s={shown} font={font} />}
        </Shown.Provider>
      </div>
    </>
  );
}
