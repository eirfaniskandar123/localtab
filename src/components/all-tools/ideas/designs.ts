/** For the preview only: the designs for All tools to compare. */
export const DESIGNS = [
  { id: "index", label: "1 Index" },
  { id: "open", label: "2 Open" },
  { id: "side", label: "3 Side" },
  { id: "now", label: "Now" },
] as const;
export type Design = (typeof DESIGNS)[number]["id"];
