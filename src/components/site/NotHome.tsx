"use client";

import { useSelectedLayoutSegment } from "next/navigation";

/**
 * The parts of the site that still have the usual bar and footer. Every other page brings its own, and marks its main part
 * between the two. This goes by the page that is shown and not by the address: "page not found" shows at any address.
 */
const USUAL = ["bootstrap", "theme-builder", "components", "icons"];
/** True on a page that brings its own bar, main part and footer. */
export const useOwn = () => !USUAL.includes(useSelectedLayoutSegment() ?? "");

/** The usual top bar and footer. */
export function NotHome({ children }: { children: React.ReactNode }) {
  return useOwn() ? null : children;
}

/** The main part of a page. */
export function PageMain({ children }: { children: React.ReactNode }) {
  if (useOwn()) return children;
  return (
    <main id="main" className="relative flex-1">
      {children}
    </main>
  );
}
