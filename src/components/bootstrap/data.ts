/**
 * What the Bootstrap+ page shows, worked out while the site is built. Only the finished strings go to the browser, so the
 * page doesn't carry the whole component library. The examples that react load their script later (frame-script.ts).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PHOSPHOR_WEIGHTS, type PhosphorWeight } from "@/lib/icons/phosphor-meta";
import type { PhosphorNames, PhosphorWeightFile } from "@/lib/icons/phosphor";
import { componentById } from "@/lib/ui-theme/components";
import { svg } from "@/lib/ui-theme/components/icons";
import { DEFAULT_THEME, STARTER_THEMES } from "@/lib/ui-theme/library";
import { buildScale } from "@/lib/ui-theme/scale";
import { SHADES, UI_COLORS, UI_FONTS } from "@/lib/ui-theme/settings";
import type { Look } from "./look";

const example = (component: string, id: string) => {
  const e = componentById(component)?.examples.find((x) => x.id === id);
  if (!e) throw new Error(`No example ${component}/${id}`);
  return e;
};

/** The default look and Theme Builder's four starters. */
export const LOOKS: Look[] = [DEFAULT_THEME, ...STARTER_THEMES].map(({ id, settings: s }) => ({
  id,
  name: id === "default" ? "Default" : s.name.split(" · ")[0],
  hex: s.colors.primary,
  colors: s.colors,
  ramp: SHADES.map((n) => buildScale(s.colors.primary).shades[n]),
  vars: [
    ["--ui-primary", s.colors.primary],
    ["--ui-radius", `${s.radius}px`],
    ["--ui-bw", `${s.border}px`],
    ["--ui-font", s.font === "inherit" ? "inherit" : `"${UI_FONTS[s.font].label}"`],
  ],
}));

/** The other colours are the same in every look. */
export const RAMPS = UI_COLORS.filter((c) => c !== "primary").map((name) => ({ name, shades: SHADES.map((n) => buildScale(DEFAULT_THEME.settings.colors[name]).shades[n]) }));

const stat = (label: string, value: string, change: string, down = false) => `  <div class="col-md-6 col-xl-3">
    <div class="ui-card h-100">
      <p class="ui-stat-label">${label}</p>
      <p class="ui-stat-value">${value}</p>
      <p class="ui-help mb-0"><span class="ui-stat-change${down ? " ui-stat-down" : ""}">${svg(down ? "trend-down" : "trend-up")}${change}</span></p>
    </div>
  </div>`;

export const SCREEN_HTML = `${example("page-header", "basic").html}
<div class="row g-3">
${[stat("Sales today", "RM 4,812", "+12%"), stat("Orders", "38", "+4"), stat("Refunds", "2", "-1", true), stat("New customers", "9", "+3")].join("\n")}
</div>`;

export const DARK_HTML = `<div class="ui-card" style="width: 100%; max-width: 25rem">
  <div class="ui-card-header">
    <h3 class="ui-card-title">Monthly report</h3>
    <span class="ui-badge ui-badge-success">Ready</span>
  </div>
  <p class="ui-card-text">182 orders, and 80% of the target.</p>
  <div class="ui-progress" role="progressbar" aria-label="Target" aria-valuenow="80" aria-valuemin="0" aria-valuemax="100">
    <div class="ui-progress-bar" style="width: 80%"></div>
  </div>
  <label class="ui-switch"><input type="checkbox" role="switch" checked> Send it by email</label>
  <div class="d-flex flex-wrap gap-2">
    <button class="ui-btn">Open report</button>
    <button class="ui-btn ui-btn-outline ui-btn-secondary">Download</button>
  </div>
</div>`;

export const FORM_HTML = `<div class="d-grid gap-3" style="max-width: 26rem; margin: 0 auto">
  <div class="ui-field">
    <label for="due" class="ui-label">Due date</label>
    <input type="date" id="due" name="due" value="2027-01-15" class="ui-input" data-ui-date>
  </div>
  <div class="ui-field">
    <label for="status" class="ui-label">Status</label>
    <select id="status" name="status" class="ui-input" data-ui-select>
      <option value="paid" data-dot="success">Paid</option>
      <option value="pending" data-dot="warning" selected>Pending</option>
      <option value="refunded" data-dot="secondary">Refunded</option>
      <option value="failed" data-dot="danger">Failed</option>
    </select>
  </div>
  <div class="ui-field">
    <label for="price" class="ui-label">Price</label>
    <div class="ui-input-group">
      <span class="ui-input-addon">RM</span>
      <input type="text" inputmode="decimal" id="price" name="price" value="128.00" class="ui-input">
    </div>
  </div>
  <div class="ui-field">
    <label for="note" class="ui-label">Note</label>
    <textarea id="note" name="note" rows="2" class="ui-input">Leave it with the guard.</textarea>
  </div>
  <label class="ui-switch"><input type="checkbox" role="switch" checked> Email a receipt</label>
</div>`;

export const CHART_HTML = example("column-chart", "grouped").html;

const plain = (s: string) => s.replace(' style="max-width: 24rem"', "");
export const CARD = { html: plain(example("card", "header").html), blade: plain(example("card", "header").blade) };

/* ---------- Icons ---------- */

const ICONS =
  "shopping-cart house user users envelope bell calendar-blank magnifying-glass gear trash pencil-simple download-simple upload-simple check-circle warning-circle info heart star lock-key eye chart-bar credit-card truck package receipt tag phone chat-circle map-pin camera image file-text folder printer clock globe cloud moon sun lightning".split(" ");

export interface WallIcon {
  name: string;
  /** The drawing in each weight. */
  inner: Record<PhosphorWeight, string>;
}
const read = <T,>(file: string) => JSON.parse(readFileSync(join(process.cwd(), "public/phosphor", file), "utf8")) as T;

/** The icons on the wall, each in six weights. */
export function wallIcons(): WallIcon[] {
  const names = read<PhosphorNames>("phosphor-2.1.1.json").icons.map(([n]) => n);
  const files = PHOSPHOR_WEIGHTS.map((w) => [w, read<PhosphorWeightFile>(`phosphor-2.1.1-${w}.json`).icons] as const);
  return ICONS.map((name) => {
    const at = names.indexOf(name);
    if (at < 0) throw new Error(`No icon ${name}`);
    return { name, inner: Object.fromEntries(files.map(([w, list]) => [w, list[at]])) as WallIcon["inner"] };
  });
}
