import { DISPLAY_TRY } from "./display-try";
import { FORMS_TRY, type Try } from "./forms-try";

/** The playgrounds that are only options and code: what a component's page starts with. */
export const TRY: Record<string, Try> = { ...FORMS_TRY, ...DISPLAY_TRY };
