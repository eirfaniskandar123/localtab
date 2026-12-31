import type { UiComponent, UiExample } from "@/lib/ui-theme/components";
import { TRY } from "@/lib/ui-theme/components/tries";

/** The examples to list. The first one is at the top of the page already. Some playgrounds show one of their own. */
export const examplesOf = (c: UiComponent) => (c.id === "button" || TRY[c.id]?.apart ? c.examples : c.examples.slice(1));

/** Components that are smaller than the page: their examples stand in the middle, and look the same at every width. */
const SMALL = ["button", "button-group", "dropdown", "dropdown-item", "avatar", "badge", "icon", "spinner", "tooltip"];
const MIDDLE = "body>.p-4{display:grid;justify-items:center;padding-block:36px!important}body>.p-4>*{max-width:100%}body>.p-4>.d-grid{width:min(100%,300px)}body>.p-4>.d-flex{justify-content:center}";

/** The form inputs stand in the middle too, as wide as in a form. Only these change with the width of the screen. */
const WIDE = ["search", "date-picker/range", "time-picker/with-date"];
/** These fill the page, and change with its width. */
const FULL = ["search", "layout", "table", "card/grid", "stat"];
const FIELD = "body>.p-4{display:grid;grid-template-columns:minmax(0,26rem);justify-content:center;padding-block:32px!important}body>.p-4:has(>.row){grid-template-columns:minmax(0,32rem)}";
/** Two months side by side need the room on the right: on a tablet, the field starts further left. */
export const TWO_MONTHS = "@media(min-width:640px) and (max-width:899px){body>.p-4:has([data-ui-date-range]){justify-content:start;padding-inline:40px!important}.cx-field:has([data-ui-date-range]){margin-inline:40px}}";
/** How an example is laid out, and whether its width is worth trying. */
export function layoutOf(c: UiComponent, e: UiExample): { css: string; screens: boolean } {
  if (SMALL.includes(c.id)) return { css: MIDDLE, screens: false };
  if (!["forms", "display", "feedback", "layout"].includes(c.group)) return { css: "", screens: true };
  const isIn = (list: string[]) => list.includes(c.id) || list.includes(`${c.id}/${e.id}`);
  return isIn(FULL) ? { css: "", screens: true } : { css: FIELD + TWO_MONTHS + "body>.p-4>*{width:100%;margin-inline:auto}", screens: isIn(WIDE) };
}

/** The links go nowhere: this isn't your site. */
export const noLinks = (html: string) => html.replace(/href="\/[^"]*"/g, 'href="#"');
