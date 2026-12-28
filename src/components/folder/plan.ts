import type { SectionId } from "@/tools/sections";

export type FolderId = Exclude<SectionId, "bootstrap"> | "ai";

/** The groups in each column on a wide screen, by their place in the section, and what the folder says at rest. */
export const PLAN: Record<FolderId, { columns: number[][]; rest: string; guides?: string[] }> = {
  image: { columns: [[0, 1], [2], [3]], rest: "One photo", guides: ["photos-for-online-forms", "remove-private-details", "phone-photos-to-pdf"] },
  pdf: { columns: [[0], [1], [2, 3]], rest: "One page", guides: ["pdf-upload-limit", "phone-photos-to-pdf", "pdf-table-to-excel"] },
  design: { columns: [[0], [1], [2, 3]], rest: "One design" },
  creator: { columns: [[0, 1], [2], [3]], rest: "One post", guides: ["send-a-video"] },
  data: { columns: [[0], [1], [2, 3]], rest: "One table", guides: ["combine-monthly-excel-files", "pdf-table-to-excel", "remove-private-details"] },
  text: { columns: [[0], [1, 2], [3, 4]], rest: "One text" },
  file: { columns: [[0, 2], [1]], rest: "One file" },
  media: { columns: [[0], [1, 2]], rest: "One video", guides: ["send-a-video"] },
  research: { columns: [[0, 1], [2]], rest: "One study", guides: ["remove-private-details"] },
  ai: { columns: [[0], [1]], rest: "Pictures and sound" },
};
