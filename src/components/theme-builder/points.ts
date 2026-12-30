import { STATES_CSS, STATE_OF } from "@/lib/ui-theme/builder";
import { colorNames, type UiSettings } from "@/lib/ui-theme/settings";

/** The buttons with an edge you can see. */
const BUTTONS = ".ui-btn:not(.ui-btn-ghost, .ui-btn-link)";
const PARTS: Record<string, string> = {
  primary: '.ui-btn:not(.ui-btn-danger, .ui-btn-secondary, .ui-btn-ghost, [data-own]), .ui-badge-primary, .ui-nav-link[aria-current]',
  secondary: ".ui-badge-secondary, .ui-btn-secondary",
  success: ".ui-badge-success",
  warning: ".ui-badge-warning",
  danger: ".ui-alert-danger, .ui-badge-danger, .ui-btn-danger, .ui-input.is-invalid",
  info: ".ui-badge-info",
  greys: ".ui-card, .ui-input",
  gradient: ".ui-bg-gradient",
  weight: ".ui-page-title, .ui-card-title",
  style: `.ui-card, ${BUTTONS}, .ui-input`,
  corners: `.ui-card, ${BUTTONS}, .ui-input`,
  borders: ".ui-card, .ui-input",
  shadows: ".ui-card",
  spacing: `.ui-card, ${BUTTONS}`,
  screens: ".md\\:ui-btn-lg",
};

/** The parts of the preview page that a setting changes, as a CSS selector. Null when it changes everything, or nothing you can point at. */
export function partsOf(key: string, s: UiSettings): string | null {
  if (key.startsWith("x:")) {
    const name = s.extraColors[Number(key.slice(2))]?.name;
    // Only names the theme knows, so a name can't add anything to the CSS.
    return name && colorNames(s).includes(name) && /^[a-z][a-z0-9-]*$/.test(name) ? `[data-own="${name}"]` : null;
  }
  return PARTS[key] ?? null;
}

/** The look of the board with every state, and a mark behind the state that is open. */
export const stateCss = (key: string | null) => (key && key in STATE_OF ? `${STATES_CSS}\n.tb-all>i{--s:${STATE_OF[key]}!important;opacity:1}` : STATES_CSS);

/** An outline around those parts that shows for a moment. The name changes with the setting, so it plays again for the next one. */
export function pointCss(key: string, s: UiSettings): string {
  const parts = partsOf(key, s);
  if (!parts) return "";
  const name = `tb-point-${key.replace(/[^a-z0-9]/g, "-")}`;
  return `
@keyframes ${name}{0%{outline-color:transparent;outline-offset:9px}22%,64%{outline-color:#7c5cf5;outline-offset:3px}100%{outline-color:transparent;outline-offset:3px}}
@media (prefers-reduced-motion:no-preference){:is(${parts}){outline:2px dashed transparent;animation:${name} 1.7s ease-out}}`;
}
