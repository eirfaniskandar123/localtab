/** For the preview only: the designs for All tools to compare. */
export const DESIGNS = [
  { id: "pictures", label: "1 Pictures" },
  { id: "cards", label: "2 Cards" },
  { id: "list", label: "3 List" },
  { id: "now", label: "Now" },
] as const;
export type Design = (typeof DESIGNS)[number]["id"];
