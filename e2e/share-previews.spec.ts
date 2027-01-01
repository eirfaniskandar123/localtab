import { expect, test } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** What WhatsApp and other apps show with a link: each page has its own title and words, and a picture that isn't too heavy. Read from the build, as no page has to be drawn for it. */
test("every page has its own preview for shared links", () => {
  const out = (path: string) => join(process.cwd(), "out", path);
  const paths = [...readFileSync(out("sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(paths.length).toBeGreaterThan(200);
  const images = new Set<string>();
  const titles = new Map<string, string>();
  const wrong: string[] = [];
  for (const path of paths) {
    const html = readFileSync(out(path === "/" ? "index.html" : `${path}.html`), "utf8");
    const tag = (name: string) => new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`).exec(html)?.[1] ?? "";
    const title = tag("og:title");
    if (title.length < 5 || title === "LocalTab") wrong.push(`${path}: title "${title}"`);
    if (titles.has(title)) wrong.push(`${path}: same title as ${titles.get(title)}`);
    titles.set(title, path);
    // A chat keeps the words it showed first, so a total would be wrong after the next new tool.
    if (/\d+ (free )?(tools|components)\b/.test(title + tag("og:description"))) wrong.push(`${path}: a total that changes`);
    if (!tag("og:description")) wrong.push(`${path}: no description`);
    if (!tag("og:url") || new URL(tag("og:url")).pathname !== path) wrong.push(`${path}: address ${tag("og:url")}`);
    if (!tag("og:image")) wrong.push(`${path}: no picture`);
    else images.add(new URL(tag("og:image")).pathname);
    if (tag("twitter:image") !== tag("og:image")) wrong.push(`${path}: another picture on X`);
  }
  for (const src of images) {
    if (!existsSync(out(src))) wrong.push(`${src}: missing`);
    else {
      const png = readFileSync(out(src));
      if (png.readUInt32BE(16) !== 1200 || png.readUInt32BE(20) !== 630) wrong.push(`${src}: wrong size`);
      // WhatsApp leaves out pictures of 600 KB and over. Some apps stop at 300 KB.
      if (png.length > 300_000) wrong.push(`${src}: ${png.length} bytes`);
    }
  }
  expect(wrong).toEqual([]);
});
