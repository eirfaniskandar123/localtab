import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";
import { getTool } from "@/tools/registry";

/** Apps keep a share image by its address. Raise this when the images get a new look, so a shared link shows the new one. */
const LOOK = 2;

/** Share image for a page (built at deploy time by src/app/og/[slug]). */
export function ogImage(slug: string, alt: string) {
  return { url: `/og/${slug}.png?v=${LOOK}`, width: 1200, height: 630, alt };
}

/** What an app shows with a link to the homepage, and with any page that doesn't set its own. No number of tools: a chat keeps what it showed first. */
export const HOME_SHARE = {
  type: "website" as const,
  siteName: SITE_NAME,
  title: "Free tools for images, PDFs, Excel and video",
  description: "Your files never leave your device. No sign-up, no watermark.",
  images: [ogImage("home", "LocalTab: free everyday tools")],
};

/**
 * Title, description, canonical URL and share cards for any other page. `share` is what an app shows with the link, when that
 * should be shorter than what search engines get: WhatsApp cuts the title after two lines and the description after one or two.
 */
export function pageMetadata({ title, description, path, image = "home", share = {} }: { title: string; description: string; path: string; image?: string; share?: { title?: string; description?: string } }): Metadata {
  const card = { title: share.title ?? title, description: share.description ?? description };
  const picture = ogImage(image, card.title);
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, ...card, url: path, images: [picture] },
    twitter: { card: "summary_large_image", ...card, images: [picture.url] },
  };
}

/** Title, description, canonical URL and share cards for a tool page. */
export function toolMetadata(slug: string): Metadata {
  const tool = getTool(slug);
  if (!tool) return {};
  const title = tool.title ?? tool.name;
  const description = tool.description ?? tool.short;
  const image = ogImage(slug, `${tool.name} · ${SITE_NAME}`);
  return {
    title,
    description,
    alternates: { canonical: `/${slug}` },
    openGraph: { type: "website", siteName: SITE_NAME, title, description, url: `/${slug}`, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}
