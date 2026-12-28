import type { ComponentType, ReactNode } from "react";
import { FOLDERS } from "@/components/home/folders";
import { faqOf, GUIDE, type Help, RELATED } from "@/components/site/section-text";
import { getGuide, GUIDE_GROUPS, GUIDE_LIST, guideHref, GUIDES_LINE } from "@/guides/list";
import { AI_LINE, AI_TOOLS } from "@/tools/ai-tools";
import { getTool } from "@/tools/registry";
import { liveItemsOf, popularOf, type SectionId, sectionById, sectionOfHref } from "@/tools/sections";
import { ART } from "./art";
import { REST } from "./art/rest";
import { type FolderId, PLAN } from "./plan";

export type { FolderId };

/**
 * What a folder's page shows, put together on the server. The pictures go to the browser as finished drawings, so a page
 * only loads its own.
 */
export interface FolderTool {
  slug: string;
  name: string;
  short: string;
  art: ReactNode;
  /** For something that is not a tool: its address, the section whose colour it has, and a line below its name. */
  href?: string;
  shade?: string;
  line?: string;
}
/** A folder to open next. */
export interface FolderLink {
  id: string;
  title: string;
  href: string;
  count: number;
}
export interface FolderGroup {
  name: string;
  tools: FolderTool[];
}
export interface FolderView {
  /** Its shades (home/shades.ts) */
  id: FolderId | "guides";
  /** Its section, whose tools come first for a dropped file. */
  section?: SectionId;
  title: string;
  line: string;
  /** The picture and the words on the folder before a tool is picked. */
  rest: { art: ReactNode; title: string; hint?: string };
  /** The groups of names, by column. */
  columns: FolderGroup[][];
}

const AI_GROUPS = [
  { name: "Pictures", slugs: ["text-from-picture", "upscale-image", "remove-background"] },
  { name: "Sound", slugs: ["voice-cleanup"] },
];

type Item = Omit<FolderTool, "art"> & { icon: ComponentType<{ className?: string }> };

function groupsOf(id: FolderId): { name: string; items: Item[] }[] {
  if (id === "ai") return AI_GROUPS.map((g) => ({ name: g.name, items: g.slugs.map((s) => AI_TOOLS.find((t) => t.slug === s)!) }));
  const s = sectionById(id)!;
  const live = liveItemsOf(s).map((i) => i.href);
  const popular = popularOf(s).map((p) => p.href);
  return s.groups.map((g) => {
    const items = g.items.filter((i) => live.includes(i.href));
    // Each group starts with its most used tools.
    const sorted = [...items.filter((i) => popular.includes(i.href)), ...items.filter((i) => !popular.includes(i.href))];
    return { name: g.name, items: sorted.map((i) => ({ slug: i.href.slice(1), name: i.name, short: i.short!, icon: i.icon })) };
  });
}

export function folderView(id: FolderId): FolderView {
  const s = id === "ai" ? { title: "AI tools", line: AI_LINE } : sectionById(id)!;
  const groups = groupsOf(id).map((g) => ({
    name: g.name,
    tools: g.items.map(({ slug, name, short, icon: Icon }) => ({ slug, name, short, art: ART[slug] ?? <Icon className="fp-icon" /> })),
  }));
  const count = groups.reduce((n, g) => n + g.tools.length, 0);
  return {
    id,
    section: id === "ai" ? undefined : id,
    title: s.title,
    line: s.line,
    rest: { art: REST[id], title: `${PLAN[id].rest}, ${count} tools` },
    columns: PLAN[id].columns.map((c) => c.map((i) => groups[i])),
  };
}

/** The guides, as names beside the folder. Each has the colour and the picture of its main tool. */
export const guidesView = (): FolderView => ({
  id: "guides",
  title: "Guides",
  line: GUIDES_LINE,
  rest: { art: REST.guides, title: `${GUIDE_LIST.length} guides`, hint: "Point at a guide to see the tools it uses." },
  columns: [
    GUIDE_GROUPS.map((group) => ({
      name: group.title,
      tools: group.slugs.map((slug) => {
        const g = getGuide(slug)!;
        const names = g.tools.map((t) => getTool(t)!.name);
        const uses = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
        return { slug, name: g.title, short: `Uses ${uses}.`, line: g.line, href: guideHref(g), shade: sectionOfHref(`/${g.tools[0]}`)!.id, art: ART[g.tools[0]] };
      }),
    })),
  ],
});

/** Folders to open next. */
export const foldersFor = (ids: string[]) => ids.map((id) => FOLDERS.find((f) => f.id === id)!);

/** The help below the folder. */
export function folderHelp(id: FolderId): { which?: Help; guides: string[]; questions: [string, string][]; next: FolderLink[] } {
  return {
    which: id === "ai" ? undefined : GUIDE[id],
    guides: PLAN[id].guides ?? [],
    questions: id === "ai" ? [] : faqOf(id),
    next: foldersFor(RELATED[id]),
  };
}
