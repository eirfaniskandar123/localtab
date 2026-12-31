"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["Bootstrap+", "/bootstrap"],
  ["Components", "/components"],
  ["Icons", "/icons"],
  ["Colours", "/colors"],
  ["Theme Builder", "/theme-builder"],
] as const;

/** The parts of Bootstrap+, in the bar of its own pages: a developer goes back and forth between them. On a phone they are a row under the bar. */
export function PlusNav() {
  const path = usePathname().replace(/\/$/, "");
  return (
    <nav aria-label="Bootstrap+" className="home-plus">
      {LINKS.map(([name, href]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : path.startsWith(`${href}/`) ? "true" : undefined}>
          {name === "Theme Builder" ? (
            // On a narrow phone all five fit only when this one is shorter.
            <span>
              Theme<i> Builder</i>
            </span>
          ) : (
            name
          )}
        </Link>
      ))}
    </nav>
  );
}
