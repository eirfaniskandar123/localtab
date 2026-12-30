/**
 * Theme Builder's logic, kept apart from the page so it can be tested: reading files people
 * start from, readability checks and the preview's sample page.
 */
import { importTheme } from "@/lib/theme-studio/palette";
import { parseTemplate, toPx, type TemplateInfo } from "@/lib/theme-studio/kit/template";
import type { SavedTheme } from "@/lib/theme-studio/storage";
import { svg } from "./components/icons";
import { readSettings, themeSurfaces, uiCss } from "./css";
import { RELEASES, UI_VERSION, readVersion, versionName } from "./versions";
import { fromStudioTheme } from "./library";
import { buildScale, contrast } from "./scale";
import { DEFAULT_UI, LOOKS, UI_COLORS, UI_FONTS, cleanSettings, colorHex, colorNames, withLook, type LookId, type UiColor, type UiFontId, type UiSettings } from "./settings";

/** Files people open on the Start step are read in the browser; anything bigger isn't a theme file. */
export const MAX_FILE_BYTES = 3_000_000;

const HEX = /^#[0-9a-f]{6}$/i;

/** A font name from a CSS font stack, matched to the fonts Theme Builder offers. */
export function fontFromName(name: string | null | undefined): UiFontId | null {
  if (!name) return null;
  const n = name.replace(/["']/g, "").split(",")[0].trim().toLowerCase();
  const hit = (Object.keys(UI_FONTS) as UiFontId[]).find((id) => UI_FONTS[id].google?.toLowerCase() === n);
  return hit ?? null;
}

/** What a Bootstrap template's CSS says about colours, corners, font and text, as theme settings. */
export function fromTemplate(info: TemplateInfo, base: UiSettings): { settings: UiSettings; summary: string } {
  const colors = { ...base.colors };
  let count = 0;
  for (const { name, hex } of info.colors) {
    if ((UI_COLORS as readonly string[]).includes(name) && HEX.test(hex)) {
      colors[name as UiColor] = hex.toLowerCase();
      count++;
    }
  }
  const radius = toPx(info.radius.button ?? info.vars["border-radius"]?.v);
  const font = fontFromName(info.font?.name);
  const next = cleanSettings({
    ...base,
    colors,
    radius: radius ?? base.radius,
    font: font ?? base.font,
    base: info.size ?? base.base,
    headWeight: info.weight ?? base.headWeight,
  });
  const parts = [`brand ${colors.primary}`, `${count} colour${count === 1 ? "" : "s"}`];
  if (radius !== null) parts.push(`${next.radius}px corners`);
  if (info.font) parts.push(font ? UI_FONTS[font].label : `${info.font.name} (not one of our fonts, so the page's font is kept)`);
  return { settings: next, summary: `Read ${info.file}: ${parts.join(", ")}.` };
}

export type OpenResult = { settings: UiSettings; summary: string } | { error: string };

/**
 * Read a file from the Start step.
 * - "template": a Bootstrap template's compiled CSS.
 * - "own": any CSS; we look for a primary colour and a corner size.
 * - "open": a ui.css made here, or a purpletab-theme.json from Theme Studio.
 */
export function readStartFile(kind: "template" | "own" | "open", name: string, text: string, base: UiSettings): OpenResult {
  if (text.length > MAX_FILE_BYTES) return { error: "That file is too big to be a theme file." };
  if (kind === "open") {
    const s = readSettings(text);
    if (s) {
      const v = readVersion(text);
      const older = v < UI_VERSION ? ` It was made with ui.css ${versionName(v)}: download it again to get ${versionName(UI_VERSION)}'s new components and utilities.` : "";
      return { settings: s, summary: `Opened ${name} (${s.name}). All settings are back.${older}` };
    }
    try {
      const json = JSON.parse(text) as unknown;
      const saved = (Array.isArray(json) ? json[0] : json) as SavedTheme;
      if (saved && typeof saved === "object" && typeof saved.brand === "string") {
        const s2 = fromStudioTheme({ ...saved, id: "import", updatedAt: Date.now(), name: saved.name || base.name });
        return { settings: s2, summary: `Opened ${name} from Theme Studio: brand ${s2.colors.primary}, ${s2.radius}px corners.` };
      }
    } catch {
      /* not JSON */
    }
    return { error: "That file has no Theme Builder settings. Choose a ui.css made here, or a purpletab-theme.json from Theme Studio." };
  }
  if (kind === "template") {
    try {
      return fromTemplate(parseTemplate(text, name), base);
    } catch (e) {
      return { error: e instanceof Error ? e.message : "That file couldn't be read as CSS." };
    }
  }
  const found = importTheme(text);
  if (!found?.brand) return { error: "No colours found in that file. Choose the CSS file your pages use." };
  const settings = cleanSettings({ ...base, colors: { ...base.colors, primary: found.brand }, radius: found.radius !== undefined ? Math.round(found.radius * 16) : base.radius });
  return { settings, summary: `Read ${name}: brand ${found.brand}${found.radius !== undefined ? `, ${settings.radius}px corners` : ""}.` };
}

export interface Check {
  label: string;
  fg: string;
  bg: string;
  ratio: number;
  /** The colour a "Use a darker shade" button would change. */
  fix?: string;
}

const LABEL: Record<UiColor, string> = { primary: "Brand", secondary: "Secondary", success: "Success", danger: "Danger", warning: "Warning", info: "Info" };
/** "primary" → "Brand"; your own colours keep their name. */
export const colorLabel = (c: string) => LABEL[c as UiColor] ?? c;

/** The text people read in light mode: on every solid colour (yours too), brand links, and grey helper text. */
export function readability(s: UiSettings): Check[] {
  const light = themeSurfaces(s).light;
  const onColor = (hex: string) => (contrast(hex, "#ffffff") >= contrast(hex, "#111827") ? "#ffffff" : "#111827");
  return [
    ...colorNames(s).map((c) => {
      const hex = colorHex(s, c);
      return { label: `Text on ${colorLabel(c)} buttons`, fg: onColor(hex), bg: hex, ratio: contrast(onColor(hex), hex), fix: c };
    }),
    { label: "Brand links on the background", fg: s.colors.primary, bg: light.bg, ratio: contrast(s.colors.primary, light.bg), fix: "primary" },
    { label: "Grey helper text", fg: light.muted, bg: light.bg, ratio: contrast(light.muted, light.bg) },
  ];
}

/** A darker shade of the colour that reads well with white text (and on white), for the fix button. */
export function darkerShade(hex: string): string {
  const { shades } = buildScale(hex);
  const pick = ([600, 700, 800, 900] as const).map((k) => shades[k]).find((h) => contrast(h, "#ffffff") >= 4.5 && contrast(h, "#ffffff") > contrast(hex, "#ffffff"));
  return pick ?? shades[800];
}

/* ---------- The preview page ---------- */

const icon = (name: string) => svg(name);

const sampleScreen = (top = "", badges = '<span class="ui-badge ui-badge-info">Shipping</span><span class="ui-badge ui-badge-warning">Gift wrap</span>', buttons = "") => `<div class="ui-shell" style="min-height: 0">
  <nav class="navbar ui-navbar">
    <div class="container-fluid gap-2">
      <span class="navbar-brand">Order desk</span>
      <div class="d-none d-md-flex gap-1 me-auto">
        <a href="#" class="ui-nav-link" aria-current="page">Orders</a>
        <a href="#" class="ui-nav-link">Customers</a>
        <a href="#" class="ui-nav-link">Reports</a>
      </div>
      <span class="ui-avatar ui-avatar-sm" role="img" aria-label="Aisyah Rahman">AR</span>
    </div>
  </nav>
  <div class="container-fluid py-3">
    <div class="row g-3">
      <div class="col-lg-3 d-none d-lg-block">
        <nav class="ui-sidebar" aria-label="Sidebar">
          <p class="ui-sidebar-title">Shop</p>
          <a href="#" class="ui-nav-link" aria-current="page">${icon("package")}Orders</a>
          <a href="#" class="ui-nav-link">${icon("users")}Customers</a>
        </nav>
      </div>
      <div class="col-lg-9 d-grid gap-3">${top}
        <div class="ui-page-header mb-0">
          <div><h1 class="ui-page-title">Orders</h1><p class="ui-page-text">12 waiting · updated 2 min ago</p></div>
          <button type="button" class="ui-btn ui-btn-sm md:ui-btn-lg">${icon("plus")}New order</button>
        </div>
        <div class="ui-alert ui-alert-danger" role="alert">${icon("warning-circle")}<div class="ui-alert-body"><p class="ui-alert-title">Payment failed for #1039</p>The card was declined. <a href="#" class="ui-btn ui-btn-link ui-btn-danger">Try again</a></div></div>
        <div class="row g-3">
          <div class="col-md-6">
            <div class="ui-card h-100">
              <div class="ui-card-header"><h3 class="ui-card-title">Order #1042</h3><span class="ui-badge ui-badge-success ui-badge-dot">Paid</span></div>
              <p class="ui-card-text">3 items · Aisyah Rahman · RM 248.00</p>
              <div class="d-flex flex-wrap gap-2">${badges}</div>
              <div class="ui-card-footer">
                <button type="button" class="ui-btn">${icon("check")}Save order</button>
                <button type="button" class="ui-btn ui-btn-ghost">Cancel</button>
              </div>
            </div>
          </div>
          <div class="col-md-6">
            <div class="ui-card h-100">
              <div class="ui-field"><label class="ui-label" for="s-email">Customer email</label><input class="ui-input" id="s-email" value="aisyah@example.com"><p class="ui-help">We send the receipt here.</p></div>
              <div class="ui-field"><label class="ui-label" for="s-phone">Phone</label><input class="ui-input is-invalid" id="s-phone" value="012-34" aria-invalid="true"><p class="ui-error">Enter the full phone number.</p></div>
              <label class="ui-switch"><input type="checkbox" role="switch" checked> Send the receipt by email</label>
            </div>
          </div>
          <div class="col-md-6">
            <div class="ui-card h-100">
              <div class="d-flex justify-content-between"><p class="ui-stat-label">Sales today</p><span class="ui-badge ui-badge-success">+12%</span></div>
              <p class="ui-stat-value">RM 4,812</p>
                          <p class="ui-help mb-0">80% of the RM 6,000 target</p>
            </div>
          </div>
          <div class="col-md-6">
            <div class="ui-card h-100">
              <h3 class="ui-card-title">Buttons</h3>
              <div class="d-flex flex-wrap gap-2">
                <button type="button" class="ui-btn">Solid</button>
                <button type="button" class="ui-btn ui-btn-soft">Soft</button>
                <button type="button" class="ui-btn ui-btn-outline">Outline</button>
                <button type="button" class="ui-btn ui-btn-ghost">Ghost</button>
                <button type="button" class="ui-btn ui-btn-danger">${icon("trash")}Delete</button>
                <button type="button" class="ui-btn ui-btn-outline ui-btn-secondary ui-btn-icon" aria-label="More">${icon("dots-three")}</button>${buttons}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>`;

/** A small app page in the theme. The grid and md:/lg: classes respond to the frame's real width. */
export const SAMPLE_SCREEN = sampleScreen();

const escapeHtml = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * The same page with a badge for every colour of the theme, and a button for each of yours. With `gradient` it has
 * a header in the theme's gradient too.
 */
export function themeScreen(s: UiSettings, gradient = false): string {
  const own = s.extraColors.map((c) => escapeHtml(c.name));
  const badge = (c: string, text: string, mark = "") => `<span class="ui-badge ui-badge-${c}"${mark}>${text}</span>`;
  const badges = [badge("primary", "Shipped"), badge("secondary", "Featured"), badge("success", "Paid"), badge("warning", "Pending"), badge("danger", "Failed"), badge("info", "Info"), ...own.map((c) => badge(c, c, ` data-own="${c}"`))];
  return sampleScreen(
    gradient ? `<div class="ui-bg-gradient ui-card text-white border-0"><h2 class="h4 mb-0">Year-end sale</h2><p class="mb-0">Up to 40% off until 31 December.</p></div>` : "",
    badges.join(""),
    own.map((c) => `<button type="button" class="ui-btn ui-btn-${c}" data-own="${c}">${c}</button>`).join(""),
  );
}


const STATE_COLS: [string, string][] = [
  ["Normal", ""],
  ["Hover", "is-hover"],
  ["Pressed", "is-hover is-active"],
  ["Selected", "selected"],
  ["Focus", "is-focus"],
  ["Disabled", "disabled"],
];
/** Which column a setting of the Buttons step changes. */
export const STATE_OF: Record<string, number> = { normal: 0, hover: 1, press: 2, selected: 3, focus: 4, disabled: 5 };
const STATE_ROWS = ["", "soft", "outline", "ghost"];

/** Where everything goes. On a narrow screen the states go down and the styles across. */
export const STATES_CSS = `
body{display:grid;min-height:100vh;align-content:safe center}
.tb-all{position:relative;display:grid;grid-template-columns:auto repeat(6,minmax(max-content,1fr));gap:clamp(8px,5vh,24px) 12px;align-items:center;justify-items:center;width:100%;max-width:1040px;margin:0 auto;padding:16px 24px;font-size:16px}
.tb-all>*{grid-column:calc(var(--s) + 2);grid-row:calc(var(--v) + 2)}
.tb-all>span{color:var(--ui-muted)}
.tb-all>span.tb-style{justify-self:start;padding-right:12px}
.tb-all>i{align-self:stretch;justify-self:stretch;grid-row:1/span 5;margin:-8px 0;border-radius:10px;background:color-mix(in srgb,var(--ui-text) 7%,transparent);opacity:0}
@media(max-width:679px){
.tb-all{grid-template-columns:auto repeat(4,minmax(max-content,1fr));gap:7px 6px;padding:8px 10px;font-size:13px}
.tb-all>*{grid-column:calc(var(--v) + 2);grid-row:calc(var(--s) + 2)}
.tb-all>span{justify-self:center}
.tb-all>span:not(.tb-style){justify-self:start;padding-right:6px}
.tb-all>span.tb-style{padding:0}
.tb-all>i{grid-row:calc(var(--s) + 2);grid-column:1/-1;margin:-3px 0}
.tb-all .ui-btn{--ui-h-md:34px;min-height:0;padding-block:4px;padding-inline:10px;font-size:14px}
}`;

/** Every button style of one colour, in every state at once. Uses forced-state classes. */
export function statesScreen(colour: string): string {
  const at = (s: number, v: number) => `style="--s:${s};--v:${v}"`;
  const own = colour === "primary" ? "" : ` ui-btn-${escapeHtml(colour)}`;
  const cells = STATE_ROWS.flatMap((v, row) =>
    STATE_COLS.map(([, state], col) => {
      const cls = `ui-btn${v ? ` ui-btn-${v}` : ""}${own}`;
      if (state === "disabled") return `<button type="button" class="${cls}" ${at(col, row)} disabled>Save</button>`;
      if (state === "selected") return `<button type="button" class="${cls}" ${at(col, row)} aria-pressed="true">Save</button>`;
      return `<button type="button" class="${state ? `${state} ` : ""}${cls}" ${at(col, row)}>Save</button>`;
    }),
  );
  return `<div class="tb-all"><i ${at(0, 0)}></i>${STATE_COLS.map(([t], i) => `<span ${at(i, -1)}>${t}</span>`).join("")}${STATE_ROWS.map((v, i) => `<span class="tb-style" ${at(-1, i)}>${v ? v[0].toUpperCase() + v.slice(1) : "Solid"}</span>`).join("")}${cells.join("")}</div>`;
}

/* ---------- Update my ui.css ---------- */

export type UiFileReport =
  | { error: string }
  | {
      /** A ui.css made here, or a theme from Theme Studio (nothing to update). */
      kind: "ui" | "studio";
      name: string;
      settings: UiSettings;
      /** The version the file is, like "2.3.0". Empty for a Theme Studio file. */
      version: string;
      /** True when the file already has everything in this release. */
      current: boolean;
      /** What an older file is missing, oldest first. */
      adds: { version: string; text: string }[];
      summary: string;
    };

/** Reads a file dropped on "Update my ui.css": what version it is, and what a new download would add. */
export function checkUiFile(name: string, text: string, base: UiSettings): UiFileReport {
  const r = readStartFile("open", name, text, base);
  if ("error" in r) return r;
  if (!readSettings(text)) return { kind: "studio", name, settings: r.settings, version: "", current: true, adds: [], summary: r.summary };
  const level = readVersion(text);
  const exact = text.slice(0, 40_000).match(/^\/\*! ui\.css[^\n]*· version (\d+\.\d+\.\d+) ·/)?.[1];
  const version = exact ?? RELEASES.filter((x) => x.level === level).at(-1)?.version ?? versionName(level);
  const adds = RELEASES.filter((x) => x.level > level && x.adds)
    .map((x) => ({ version: x.version, text: x.adds as string }))
    .reverse();
  return { kind: "ui", name, settings: r.settings, version, current: level >= UI_VERSION, adds, summary: r.summary };
}

/** Files for the "Try an example" links: a small template, an older ui.css, and a current one. */
export function exampleStartFile(kind: "template" | "old" | "new"): { name: string; text: string } {
  if (kind === "template") {
    return {
      name: "example-template.css",
      text: `:root{--bs-primary:#0f766e;--bs-primary-rgb:15,118,110;--bs-body-font-family:"DM Sans",system-ui,sans-serif;--bs-body-font-size:1rem;--bs-border-radius:.75rem}
.btn-primary{--bs-btn-bg:#0f766e;--bs-btn-border-color:#0f766e}
`,
    };
  }
  const css = uiCss({ ...DEFAULT_UI, name: "My shop" });
  if (kind === "new") return { name: "my-ui.css", text: css };
  // Older: the same file, stamped as the release before the last two.
  const older = RELEASES.find((x) => x.level === UI_VERSION - 2) ?? RELEASES.at(-1)!;
  return {
    name: "my-old-ui.css",
        text: css.replace(/--ui-version:\s*\d+\s*;/, `--ui-version: ${older.level};`).replace(/· version \d+\.\d+\.\d+ ·/, `· version ${older.version} ·`),
  };
}

/* ---------- Surprise me ---------- */

/** Brand colours that read well under white text, so a surprise never starts with a failing check. */
export const SURPRISE_BRANDS = ["#4f46e5", "#7c3aed", "#6d28d9", "#2563eb", "#0369a1", "#0f766e", "#15803d", "#b45309", "#c2410c", "#be185d", "#be123c", "#475569"];
const SURPRISE_FONTS: UiFontId[] = ["geist", "inter", "dm-sans", "plus-jakarta-sans", "ibm-plex-sans", "nunito", "figtree"];

/** A random theme from good parts: a brand colour, a hosted font, a look and a grey. `rnd` is Math.random, or a fixed one in tests. */
export function randomTheme(base: UiSettings, rnd: () => number = Math.random): UiSettings {
  const pick = <T,>(list: readonly T[]) => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
  const looks = Object.keys(LOOKS) as LookId[];
  return withLook({ ...base, colors: { ...base.colors, primary: pick(SURPRISE_BRANDS) }, font: pick(SURPRISE_FONTS), neutral: pick(["gray", "cool", "warm", "brand"] as const) }, pick(looks));
}
