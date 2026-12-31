import type { UiComponent } from "@/lib/ui-theme/components";

/** The examples to list. The first one is at the top of the page already. The button's playground shows one of its own. */
export const examplesOf = (c: UiComponent) => (c.id === "button" ? c.examples : c.examples.slice(1));

/** Components that are smaller than the page: their examples stand in the middle, and look the same at every width. */
export const SMALL = ["button", "button-group", "dropdown", "dropdown-item"];
export const MIDDLE = "body>.p-4{display:grid;justify-items:center;padding-block:36px!important}body>.p-4>*{max-width:100%}body>.p-4>.d-grid{width:min(100%,300px)}body>.p-4>.d-flex{justify-content:center}";

/** The links go nowhere: this isn't your site. */
export const noLinks = (html: string) => html.replace(/href="\/[^"]*"/g, 'href="#"');
