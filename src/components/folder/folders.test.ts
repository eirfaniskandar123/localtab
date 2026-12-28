import { describe, expect, it } from "vitest";
import { SECTIONS } from "@/tools/sections";
import { type FolderId, PLAN } from "./plan";

describe("folder pages", () => {
  it.each(Object.keys(PLAN).filter((id) => id !== "ai"))("%s: every group of tools has a column", (id) => {
    const groups = SECTIONS.find((s) => s.id === id)!.groups;
    expect(PLAN[id as FolderId].columns.flat().sort()).toEqual(groups.map((_, i) => i));
  });
});
