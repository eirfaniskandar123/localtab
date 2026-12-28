import { FOLDERS } from "@/components/home/folders";
import { AI_TOOLS } from "@/tools/ai-tools";
import { liveItemsOf, sectionById } from "@/tools/sections";

/** Every folder with its own tools, in the order of the menu. The AI tools also stand in the folder they belong to. */
export const ALL = FOLDERS.map((f) => {
  const s = sectionById(f.id);
  const tools = s ? liveItemsOf(s).filter((i) => !i.also) : AI_TOOLS.map((t) => ({ name: t.name, short: t.short, href: `/${t.slug}`, icon: t.icon }));
  return { id: f.id, name: f.name, title: f.title, href: f.href, tools: tools.map((t) => ({ name: t.name, href: t.href, icon: t.icon, short: t.short ?? "", words: `${t.name} ${t.short ?? ""} ${t.href}`.toLowerCase() })) };
});
export type ListFolder = (typeof ALL)[number];

/** The folders with only the tools that have every word. The AI tools show once, in the folder they belong to. */
export const findTools = (words: string) => {
  const parts = words.split(/\s+/);
  return ALL.filter((f) => f.id !== "ai")
    .map((f) => ({ ...f, tools: f.tools.filter((t) => parts.every((w) => t.words.includes(w))) }))
    .filter((f) => f.tools.length);
};
