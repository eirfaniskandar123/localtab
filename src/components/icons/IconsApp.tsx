"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Choose } from "@/components/theme-builder/parts";
import { Button } from "@/components/ui/button";
import { useLibrary } from "@/components/ui-library/useLibrary";
import { COLORS, DEFAULT_STYLE, type IconColor, type IconFormat } from "@/lib/icons/library";
import { DEFAULT_MAKER, EXPORT_SIZES, type MakerSettings } from "@/lib/icons/maker";
import { parsePhosphorName, phosphorName } from "@/lib/icons/phosphor";
import { PHOSPHOR_WEIGHTS, type PhosphorWeight } from "@/lib/icons/phosphor-meta";
import { add, cleanPicks, startPicks, findIcon, type Picks } from "@/lib/icons/picks";
import { IconLibrary, type LibraryPrefs } from "./IconLibrary";
import { IconMaker } from "./IconMaker";
import { ExportDialog, GetFile, STEPS, UseIt, type Step } from "./IconSet";
import { usePhosphorIcons, useStored } from "./shared";

type Tab = "library" | "maker";
const TABS = [["library", "All icons"], ["maker", "Icon maker"]] as const;
const LEADS: Record<Step, string> = {
  pick: "Tick the icons you need. They go in one small file.",
  get: "Save your icons as one file, or add them to the file you have.",
  use: "Save the file, then call any icon by its name.",
};
const HEX = /^#[0-9a-f]{6}$/i;
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** The icon the address names. A place on the page can be named there too, like a part of the help (#questions), and that is left alone. */
const isPlace = (hash: string) => !!document.getElementById(hash);
const iconInAddress = () => {
  const h = decodeURIComponent(location.hash.slice(1));
  return h !== "library" && h !== "maker" && NAME.test(h) && !isPlace(h) ? h : null;
};
const oneOf = <T,>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);

const positive = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : d);
const cleanPrefs = (p: Partial<LibraryPrefs>): LibraryPrefs => ({
  size: positive(p.size, DEFAULT_STYLE.size),
  color: typeof p.color === "string" && HEX.test(p.color) ? (p.color as IconColor) : oneOf<IconColor>(p.color, COLORS, DEFAULT_STYLE.color),
  format: oneOf<IconFormat>(p.format, ["html", "blade", "svg"], "blade"),
  weight: oneOf<PhosphorWeight>(p.weight, PHOSPHOR_WEIGHTS, "regular"),
});
interface MakerPrefs extends MakerSettings {
  size: number;
}
const cleanMaker = (p: Partial<MakerPrefs>): MakerPrefs => ({
  icon: typeof p.icon === "string" && NAME.test(p.icon) ? p.icon : DEFAULT_MAKER.icon,
  shape: oneOf(p.shape, ["none", "circle", "rounded", "squircle", "square"] as const, DEFAULT_MAKER.shape),
  fill: oneOf(p.fill, ["solid", "soft", "gradient"] as const, DEFAULT_MAKER.fill),
  bg1: typeof p.bg1 === "string" && HEX.test(p.bg1) ? p.bg1 : DEFAULT_MAKER.bg1,
  bg2: typeof p.bg2 === "string" && HEX.test(p.bg2) ? p.bg2 : DEFAULT_MAKER.bg2,
  fg: p.fg === null ? null : typeof p.fg === "string" && HEX.test(p.fg) ? p.fg : DEFAULT_MAKER.fg,
  scale: typeof p.scale === "number" && p.scale >= 30 && p.scale <= 100 ? p.scale : DEFAULT_MAKER.scale,
  weight: oneOf<PhosphorWeight>(p.weight, PHOSPHOR_WEIGHTS, DEFAULT_MAKER.weight),
  size: oneOf(p.size, EXPORT_SIZES, 512),
});

/**
 * The Icons page: the Phosphor library and the icon maker. #maker opens the maker; #<icon-name> picks
 * an icon; #search=… searches; ?add=a,b ticks icons (the component pages link to it).
 */
export function IconsApp({ builtIn }: { builtIn: string[] }) {
  const lib = useLibrary();
  const [tab, setTabState] = useState<Tab>("library");
  const [selected, setSelected] = useState("shopping-cart");
  /** A search from elsewhere (#search=…, from the site search). */
  const [seed, setSeed] = useState<{ q: string } | null>(null);
  const [prefs, setPrefs] = useStored<LibraryPrefs>("purpletab:icons", { ...DEFAULT_STYLE, format: "blade", weight: "regular" }, cleanPrefs);
  const [maker, setMaker] = useStored<MakerPrefs>("purpletab:icon-maker", { ...DEFAULT_MAKER, size: 512 }, cleanMaker);
  const [picks, savePicks] = useStored<Picks>("purpletab:icon-picks", startPicks([]), cleanPicks);
  /** Null is the plain library. A step means you are exporting. */
  const [step, setStep] = useState<Step | null>(null);
  const [asking, setAsking] = useState(false);
  /** The weights "download all" writes. */
  const [exportWeights, setExportWeights] = useState<PhosphorWeight[]>(["regular"]);

  // The weight you look at, the regular one (older names point at it), the export weights while that dialog is open, and any weight a ticked icon is in.
  /** The weight the grid shows. It stays until the one you chose has loaded, so your search and your place in the list stay too. */
  const [shown, setShown] = useState<PhosphorWeight>("regular");
  const weights = useMemo(() => {
    const w = new Set<PhosphorWeight>(["regular", prefs.weight, shown]);
    if (tab === "maker") w.add(maker.weight);
    if (asking) for (const x of exportWeights) w.add(x);
    for (const n of picks.names) w.add(parsePhosphorName(n)?.weight ?? "regular");
    return PHOSPHOR_WEIGHTS.filter((x) => w.has(x));
  }, [prefs.weight, shown, picks.names, tab, maker.weight, asking, exportWeights]);
  const phosphor = usePhosphorIcons(weights);
  /** Everything loaded: what the ticked icons are looked up in. */
  const all = phosphor.icons;
  /** What the grid shows: the one weight. */
  const grid = useMemo(() => all.filter((i) => i.name === phosphorName(i.base!, shown)), [all, shown]);
  if (shown !== prefs.weight && all.some((i) => i.name === phosphorName(i.base!, prefs.weight))) setShown(prefs.weight);
  /** The regular weight: what older names point at. */
  const regular = useMemo(() => all.filter((i) => i.name === i.base), [all]);
  /** What the icon maker offers: the weight it draws in. */
  const makerIcons = useMemo(() => all.filter((i) => i.name === phosphorName(i.base!, maker.weight)), [all, maker.weight]);

  // Icons named in the address (the component pages link to it, by the names they use). This waits for the icons, so the saved ticks are already in place.
  const ready = regular.length > 0;
  useEffect(() => {
    if (!ready) return;
    const query = new URLSearchParams(location.search);
    const names = (query.get("add") ?? "").split(",").filter((n) => findIcon(regular, n));
    if (!query.has("add")) return;
    savePicks(add(picks, names));
    setStep("pick");
    query.delete("add");
    history.replaceState(null, "", `${location.pathname}${query.size ? `?${query}` : ""}${location.hash}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const fromHash = useCallback(() => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (isPlace(h)) return;
    if (h.startsWith("search=") || NAME.test(h)) setStep((s) => (s === null ? null : "pick"));
    if (h === "maker") setTabState("maker");
    else if (h === "library") setTabState("library");
    else if (h.startsWith("search=")) {
      setSeed({ q: h.slice(7).slice(0, 60) });
      setTabState("library");
    } else if (NAME.test(h)) {
      const ph = parsePhosphorName(h);
      if (ph) setPrefs({ weight: ph.weight });
      setSelected(h);
      setTabState("library");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [fromHash]);

  const setTab = (t: Tab) => {
    setTabState(t);
    history.replaceState(null, "", `#${t}`);
  };
  const select = (name: string) => {
    setSelected(name);
    history.replaceState(null, "", `#${name}`);
  };

  const goTo = (s: Step | null) => {
    setStep(s);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // The icon picked, in the weight now shown (heart-bold becomes heart-fill when you choose Fill). An older Lucide name finds its icon too.
  const base = parsePhosphorName(selected)?.base ?? "shopping-cart";
  const current = grid.find((i) => i.base === base) ?? grid.find((i) => i.legacy?.includes(base)) ?? grid.find((i) => i.base === "shopping-cart");
  // An address that names an icon follows the weight you choose. Otherwise a reload would go back to the old one.
  // The address takes the new weight at once, without waiting for that weight's icons to load. A reload in between would read the old weight from it.
  useEffect(() => {
    const h = tab === "library" ? iconInAddress() : null;
    const named = h ? parsePhosphorName(h) : null;
    if (named && named.weight !== prefs.weight) history.replaceState(null, "", `#${phosphorName(named.base, prefs.weight)}`);
  }, [prefs.weight, tab]);
  useEffect(() => {
    const h = tab === "library" && shown === prefs.weight ? iconInAddress() : null;
    if (h && current && h !== current.name && !current.aliases.includes(h)) history.replaceState(null, "", `#${current.name}`);
  }, [current, tab, shown, prefs.weight]);

  const lead = tab === "maker" ? "Put an icon on a shape, and save it as a PNG or an SVG." : step ? LEADS[step] : "Pick an icon to copy its code.";
  return (
    <>
      <div className="cl-head ic-head">
        <div>
          <h1>Icons</h1>
          <p>{lead}</p>
        </div>
        <Choose label="Icons or icon maker" value={tab} options={TABS} onPick={setTab} />
      </div>
      <div className="cl-sheet ic-sheet">
        {tab === "library" && step !== null && (
          <div className="ic-steps">
            <Choose label="Steps" value={step} options={STEPS} onPick={goTo} />
            <Button variant="outline" className="h-9" onClick={() => goTo(null)}>
              Back to the library
            </Button>
          </div>
        )}
        {asking && ready && (
          <ExportDialog
            icons={all}
            weights={exportWeights}
            setWeights={setExportWeights}
            builtIn={builtIn}
            close={() => setAsking(false)}
            choose={() => {
              setAsking(false);
              setStep("pick");
            }}
            howTo={() => {
              setAsking(false);
              goTo("use");
            }}
          />
        )}

        {phosphor.error ? (
          <p role="alert" className="ic-problem">
            {phosphor.error}
          </p>
        ) : tab === "maker" ? (
          makerIcons.length === 0 ? (
            <div role="status" aria-label="Loading icons" className="ic-wait" />
          ) : (
            <IconMaker icons={makerIcons} m={maker} setM={setMaker} size={maker.size} setSize={(size) => setMaker({ size })} lib={lib} />
          )
        ) : !current ? (
          <div role="status" aria-label="Loading icons" className="ic-wait">
            {Array.from({ length: 60 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
        ) : step === "get" ? (
          <GetFile picks={picks} icons={all} builtIn={builtIn} add={(names) => savePicks(add(picks, names))} remove={(name) => savePicks({ names: picks.names.filter((n) => n !== name) })} next={() => goTo("use")} />
        ) : step === "use" ? (
          <UseIt />
        ) : (
          <IconLibrary
            picks={picks}
            setPicks={savePicks}
            builtIn={builtIn}
            picking={step === "pick"}
            getFile={() => goTo("get")}
            ask={() => setAsking(true)}
            seed={seed}
            icons={grid}
            all={all}
            prefs={prefs}
            setPrefs={setPrefs}
            weight={shown}
            selected={current}
            select={select}
            lib={lib}
            openInMaker={(icon) => {
              setMaker({ icon: icon.base!, weight: parsePhosphorName(icon.name)?.weight ?? "regular" });
              setTab("maker");
              window.scrollTo({ top: 0 });
            }}
          />
        )}
      </div>
    </>
  );
}
