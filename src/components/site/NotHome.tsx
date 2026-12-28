"use client";

import { usePathname } from "next/navigation";
import { GUIDES_HREF } from "@/guides/list";
import { FOLDER_TOOLS } from "@/components/tool/page/folder-tools";

/** Pages with the homepage's bar and footer. They bring their own, and mark their main part between the two. */
const OWN = ["/", ...["image", "pdf", "design", "creator", "ai", "data", "text", "file", "media", "research"].map((id) => `/${id}-tools`), ...FOLDER_TOOLS.map((slug) => `/${slug}`), GUIDES_HREF, "/about", "/contact", "/privacy", "/terms"];
const own = (path: string) => OWN.includes(path) || path.startsWith(`${GUIDES_HREF}/`);

/** The usual top bar and footer, on every other page. */
export function NotHome({ children }: { children: React.ReactNode }) {
  return own(usePathname()) ? null : children;
}

/** The main part of a page. */
export function PageMain({ children }: { children: React.ReactNode }) {
  if (own(usePathname())) return children;
  return (
    <main id="main" className="relative flex-1">
      {children}
    </main>
  );
}
