import { colorLabel } from "@/lib/ui-theme/builder";

/** "primary" is called Primary here; your own colours keep their name. */
export const nameOf = (c: string) => (c === "primary" ? "Primary" : colorLabel(c));
