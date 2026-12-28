import Link from "next/link";
import type { CSSProperties } from "react";
import { shadesOf } from "@/components/home/shades";
import type { FolderLink } from "./folders";
import "./folder-page.css";

/** Small folders that open a section's page. */
export function FolderCards({ folders }: { folders: FolderLink[] }) {
  return (
    <div className="fp-next">
      {folders.map((f) => (
        <Link key={f.id} href={f.href} aria-label={f.id === "bootstrap" ? undefined : `${f.title}, ${f.count} tools`} style={shadesOf(f.id) as CSSProperties}>
          <i className="fp-next-back" />
          <i className="fp-next-sheet" />
          <i className="fp-next-sheet" />
          <i className="fp-next-front" />
          {/* Bootstrap+ holds components, so a number of tools says little. */}
          {f.id !== "bootstrap" && <em>{f.count}</em>}
          <b>{f.title}</b>
        </Link>
      ))}
    </div>
  );
}
