import { CHARTS_TRY } from "./charts-try";
import { DISPLAY_TRY } from "./display-try";
import { FEEDBACK_TRY } from "./feedback-try";
import { FORMS_TRY, type Try } from "./forms-try";
import { LAYOUT_TRY } from "./layout-try";
import { NAVIGATION_TRY } from "./navigation-try";
import { PARTS_TRY } from "./parts-try";

/** The playgrounds that are only options and code: what a component's page starts with. */
export const TRY: Record<string, Try> = { ...FORMS_TRY, ...DISPLAY_TRY, ...PARTS_TRY, ...CHARTS_TRY, ...NAVIGATION_TRY, ...FEEDBACK_TRY, ...LAYOUT_TRY };
