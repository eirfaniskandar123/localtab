"use client";

import { BookOpen, Download, Grid3x3, WandSparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Rule } from "@/components/bootstrap/Rule";
import type { WallIcon } from "@/components/bootstrap/data";
import { useLibrary } from "@/components/ui-library/useLibrary";
import { COLORS, DEFAULT_STYLE, type IconColor, type IconFormat } from "@/lib/icons/library";
import { DEFAULT_MAKER, EXPORT_SIZES, type MakerSettings } from "@/lib/icons/maker";
import { parsePhosphorName, phosphorName } from "@/lib/icons/phosphor";
import { PHOSPHOR_WEIGHTS, type PhosphorWeight } from "@/lib/icons/phosphor-meta";
import { add, cleanPicks, startPicks, findIcon, type Picks } from "@/lib/icons/picks";
import { IconLibrary, type LibraryPrefs } from "./IconLibrary";
import { IconMaker } from "./IconMaker";
import { ExportDialog, GetFile, UseIt, type Step } from "./IconSet";
import { usePhosphorIcons, useStored } from "./shared";

type Tab = "library" | "maker";
const HEX = /^#[0-9a-f]{6}$/i;
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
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
export function IconsApp({ builtIn, sample }: { builtIn: string[]; /** One icon in every weight, for the weight buttons. */ sample: WallIcon["inner"] }) {
  const lib = useLibrary();
  const [tab, setTabState] = useState<Tab>("library");
  const [selected, setSelected] = useState("shopping-cart");
  /** A search from elsewhere (#search=…, from the site search). */
  const [seed, setSeed] = useState<{ q: string } | null>(null);
  const [prefs, setPrefs] = useStored<LibraryPrefs>("purpletab:icons", { ...DEFAULT_STYLE, format: "blade", weight: "regular" }, cleanPrefs);
  const [maker, setMaker] = useStored<MakerPrefs>("purpletab:icon-maker", { ...DEFAULT_MAKER, size: 512 }, cleanMaker);
  const [picks, savePicks] = useStored<Picks>("purpletab:icon-picks", startPicks([]), cleanPicks);
  /** Null is the plain library. "pick" and "get" make your file, and "use" is the page about it. */
  const [step, setStep] = useState<Step | null>(null);
  const [asking, setAsking] = useState(false);
  /** The weights "download all" writes. */
  const [exportWeights, setExportWeights] = useState<PhosphorWeight[]>(["regular"]);

  // The weight you look at, the regular one (older names point at it), the export weights while that dialog is open, and any weight a ticked icon is in.
  const weights = useMemo(() => {
    const w = new Set<PhosphorWeight>(["regular", prefs.weight]);
    if (tab === "maker") w.add(maker.weight);
    if (asking) for (const x of exportWeights) w.add(x);
    for (const n of picks.names) w.add(parsePhosphorName(n)?.weight ?? "regular");
    return PHOSPHOR_WEIGHTS.filter((x) => w.has(x));
  }, [prefs.weight, picks.names, tab, maker.weight, asking, exportWeights]);
  const phosphor = usePhosphorIcons(weights);
  /** Everything loaded: what the ticked icons are looked up in. */
  const all = phosphor.icons;
  /** What the grid shows: the one weight. */
  const grid = useMemo(() => all.filter((i) => i.name === phosphorName(i.base!, prefs.weight)), [all, prefs.weight]);
  /** A weight you haven't looked at yet has to load first. Until then the last one stays, so nothing you typed or opened goes away. */
  const last = useRef(grid);
  if (grid.length) last.current = grid;
  const shown = grid.length ? grid : last.current;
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
    // The address of the picked icon stays while you make your file.
    if (t !== tab) history.replaceState(null, "", `#${t}`);
  };
  const select = (name: string) => {
    setSelected(name);
    history.replaceState(null, "", `#${name}`);
  };

  const box = useRef<HTMLDivElement>(null);
  /** The next view starts at its beginning. */
  const toTop = () => box.current!.getBoundingClientRect().top < 0 && box.current!.scrollIntoView({ behavior: "instant" });
  const goTo = (s: Step) => {
    setStep(s);
    toTop();
  };

  // The icon picked, in the weight now shown (heart-bold becomes heart-fill when you choose Fill). An older Lucide name finds its icon too.
  const base = parsePhosphorName(selected)?.base ?? "shopping-cart";
  const current = shown.find((i) => i.base === base) ?? shown.find((i) => i.legacy?.includes(base)) ?? shown.find((i) => i.base === "shopping-cart");
  // An address that names an icon follows the weight you choose. Otherwise a reload would go back to the old one.
  // The address takes the new weight at once, without waiting for that weight's icons to load. A reload in between would read the old weight from it.
  useEffect(() => {
    const h = decodeURIComponent(location.hash.slice(1));
    const named = tab === "library" && h !== "library" && h !== "maker" && NAME.test(h) ? parsePhosphorName(h) : null;
    if (named && named.weight !== prefs.weight) history.replaceState(null, "", `#${phosphorName(named.base, prefs.weight)}`);
  }, [prefs.weight, tab]);
  useEffect(() => {
    const h = decodeURIComponent(location.hash.slice(1));
    // While a new weight loads, the icon shown is still the old one.
    if (tab === "library" && grid.length && current && NAME.test(h) && h !== "library" && h !== "maker" && h !== current.name && !current.aliases.includes(h)) history.replaceState(null, "", `#${current.name}`);
  }, [current, grid, tab]);

  const go = [
    { icon: Grid3x3, name: "All icons", text: "Search by name, or by what the icon is for.", on: tab === "library" && step === null, press: () => (setTab("library"), setStep(null)) },
    { icon: WandSparkles, name: "Icon maker", text: "Put an icon on a shape and save it as a picture.", on: tab === "maker", press: () => setTab("maker") },
    { icon: Download, name: "Export icons", text: "Make one small file with the icons you use.", on: tab === "library" && (step === "pick" || step === "get"), press: () => setAsking(true), opens: true },
    { icon: BookOpen, name: "How to use", text: "Save the file once, then call an icon by its name.", on: tab === "library" && step === "use", press: () => (setTab("library"), setStep("use")) },
  ];

  return (
    <div ref={box} className="cp-all">
      <div className="bp-part cp-start">
        <Rule />
        <ul>
          {go.map(({ icon: Ico, name, text, on, press, opens }) => (
            <li key={name}>
              <button type="button" aria-pressed={on} aria-haspopup={opens && "dialog"} onClick={press}>
                <Ico aria-hidden="true" />
                <b>{name}</b>
                <span>{text}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {asking && ready && (
        <ExportDialog
          icons={all}
          weights={exportWeights}
          setWeights={setExportWeights}
          builtIn={builtIn}
          close={() => setAsking(false)}
          choose={() => {
            setAsking(false);
            setTab("library");
            setStep("pick");
          }}
          howTo={() => {
            setAsking(false);
            setTab("library");
            setStep("use");
          }}
        />
      )}

      {phosphor.error ? (
        <p role="alert" className="ic-wrong ic-bad">
          {phosphor.error}
        </p>
      ) : tab === "library" && step === "use" ? (
        <UseIt />
      ) : tab === "maker" && makerIcons.length > 0 ? (
        <IconMaker icons={makerIcons} m={maker} setM={setMaker} size={maker.size} setSize={(size) => setMaker({ size })} lib={lib} />
      ) : tab === "maker" || !current ? (
        <Waiting maker={tab === "maker"} />
      ) : step === "get" ? (
        <GetFile picks={picks} icons={all} builtIn={builtIn} add={(names) => savePicks(add(picks, names))} remove={(name) => savePicks({ names: picks.names.filter((n) => n !== name) })} back={() => goTo("pick")} next={() => goTo("use")} />
      ) : (
        <IconLibrary
          picks={picks}
          setPicks={savePicks}
          builtIn={builtIn}
          picking={step === "pick"}
          getFile={() => goTo("get")}
          stop={() => setStep(null)}
          seed={seed}
          icons={shown}
          all={all}
          sample={sample}
          prefs={prefs}
          setPrefs={setPrefs}
          selected={current}
          select={select}
          lib={lib}
          openInMaker={(icon) => {
            setMaker({ icon: icon.base!, weight: parsePhosphorName(icon.name)?.weight ?? "regular" });
            setTab("maker");
            toTop();
          }}
        />
      )}
    </div>
  );
}

/** The page before its icons are there: the same lines, still empty. */
function Waiting({ maker }: { maker: boolean }) {
  return (
    <div aria-busy="true" aria-label="Loading icons" role="status" className="ic-wait">
      {!maker && <div className="cp-bar ic-bar" />}
      <div className="ic-view">
        <div className="ic-cols">
          <div className="ic-cats" />
          <div className="ic-main">
            <div className="ic-line" />
            <ul className="cp-grid ic-wall" aria-hidden="true">
              {Array.from({ length: 60 }, (_, i) => (
                <li key={i} />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
