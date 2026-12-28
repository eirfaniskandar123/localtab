import Link from "next/link";
import type { CSSProperties } from "react";
import { shadesOf } from "@/components/home/shades";
import type { FolderLink } from "./folders";
import "./folder-page.css";

/** A small folder that opens a section's page. Its place is inside .fp-next. */
export function FolderCard({ id, title, href, count }: Omit<FolderLink, "count"> & { count?: number }) {
  return (
    <Link href={href} aria-label={count === undefined ? undefined : `${title}, ${count} tools`} style={shadesOf(id) as CSSProperties}>
      <i className="fp-next-back" />
      <i className="fp-next-sheet" />
      <i className="fp-next-sheet" />
      <i className="fp-next-front" />
      {count !== undefined && <em>{count}</em>}
      <b>{title}</b>
    </Link>
  );
}

/** Small folders that open a section's page. */
export function FolderCards({ folders }: { folders: FolderLink[] }) {
  return (
    <div className="fp-next">
      {folders.map((f) => (
        // Bootstrap+ holds components, so a number of tools says little.
        <FolderCard key={f.id} id={f.id} title={f.title} href={f.href} count={f.id === "bootstrap" ? undefined : f.count} />
      ))}
    </div>
  );
}
