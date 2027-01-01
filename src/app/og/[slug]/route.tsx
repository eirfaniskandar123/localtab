import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BookOpen } from "lucide-react";
import { ImageResponse } from "next/og";
import { FOLDERS } from "@/components/home/folders";
import { GUIDE_LIST, GUIDES_LINE, getGuide } from "@/guides/list";
import { UI_COMPONENTS } from "@/lib/ui-theme/components";
import { TOOLS, getTool } from "@/tools/registry";
import { sectionOfHref } from "@/tools/sections";
import { CARD, FolderCard, HomeCard } from "./card";

/** Share images (1200 × 630) for links posted on WhatsApp, X, Facebook, Slack and others. Built once at deploy time. */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  // Each image is saved as a .png file, so the host sends it as an image.
  return ["home", "guides", ...FOLDERS.map((f) => `section-${f.id}`), ...UI_COMPONENTS.map((c) => `component-${c.id}`), ...GUIDE_LIST.map((g) => `guide-${g.slug}`), ...TOOLS.map((t) => t.slug)].map((name) => ({ slug: `${name}.png` }));
}

/** Onest, the site's font. Share images need it as a WOFF file, so it comes from npm and is only read while building. */
const onest = { name: "Onest", weight: 600 as const, data: readFileSync(join(process.cwd(), "node_modules/@fontsource/onest/files/onest-latin-600-normal.woff")) };

const BOOTSTRAP = FOLDERS.find((f) => f.id === "bootstrap")!;

function cardFor(name: string) {
  const tool = getTool(name);
  if (tool) {
    const section = sectionOfHref(`/${tool.slug}`)!;
    return <FolderCard shade={section.id} label={section.title} title={tool.name} line={tool.slug === "components" ? "For Bootstrap 5 and Laravel. Copy and paste." : tool.short} icon={tool.icon} />;
  }
  const folder = FOLDERS.find((f) => name === `section-${f.id}`);
  if (folder) return <FolderCard shade={folder.id} label="Free tools" title={folder.title} line={folder.line} icon={folder.icon} />;
  const component = UI_COMPONENTS.find((c) => name === `component-${c.id}`);
  if (component) return <FolderCard shade="bootstrap" label="Components" title={component.name} line="For Bootstrap 5 and Laravel. Copy and paste." icon={BOOTSTRAP.icon} />;
  if (name === "guides") return <FolderCard shade="guides" label="LocalTab" title="Guides" line={GUIDES_LINE} icon={BookOpen} />;
  const guide = getGuide(name.replace(/^guide-/, ""));
  if (guide) return <FolderCard shade="guides" label="Guide" title={guide.title} line={guide.line} />;
  return <HomeCard folders={FOLDERS} />;
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return new ImageResponse(cardFor(slug.replace(/\.png$/, "")), { ...CARD, fonts: [onest] });
}
