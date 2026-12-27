import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { ToolDef } from "@/tools/registry";
import { inSentence, liveItemsOf, sectionOfHref } from "@/tools/sections";
import { Centre } from "./Centre";
import { OpenFolder } from "./OpenFolder";
import "./lists.css";

/** Ways to show the section's tools on every kind of tool page and every screen. Only until one is chosen. */
export const LISTS = [
  ["open", "1 Open the folder"],
  ["rail", "2 Side rail"],
  ["under", "3 Under the tool"],
] as const;
export type ListId = (typeof LISTS)[number][0];

/** How many columns: the first of these that leaves no tool alone in the last row. */
const fit = (n: number, ...columns: number[]) => columns.find((c) => n % c !== 1) ?? columns[0];

/** The parts of a design: above everything, in place of the link back, and below the tool. None of them depends on the tool. */
export function sectionList(id: ListId, tool: ToolDef): { top?: ReactNode; back?: ReactNode; under?: ReactNode } {
  const section = sectionOfHref(`/${tool.slug}`)!;
  const items = liveItemsOf(section);
  const n = items.length;
  const title = `All ${n} ${inSentence(section)}`;
  const wide = n > 20 ? fit(n, 7, 6) : n > 12 ? fit(n, 6, 5) : n > 8 ? fit(n, 4, 5) : 3;
  const mid = n > 12 ? fit(n, 5, 6, 4) : n > 8 ? fit(n, 4, 3) : 3;
  const tiles = (
    <ul className="sl-tiles" style={{ "--wide": wide, "--wide-rows": Math.ceil(n / wide), "--mid": mid, "--mid-rows": Math.ceil(n / mid), "--rows": Math.ceil(n / 3) } as CSSProperties}>
      {id === "rail" && <Centre />}
      {items.map((t) => (
        <li key={t.href}>
          <Link href={t.href} aria-current={t.href === `/${tool.slug}` ? "page" : undefined}>
            <t.icon aria-hidden="true" />
            <span>{t.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
  if (id === "open")
    return {
      back: (
        <OpenFolder id={section.id} href={section.href} title={title} icon={<section.icon aria-hidden="true" />}>
          {tiles}
        </OpenFolder>
      ),
    };
  if (id === "rail")
    return {
      top: (
        <nav aria-label={section.title} className="sl-rail">
          {tiles}
        </nav>
      ),
    };
  return {
    under: (
      <nav aria-labelledby="sl-title" className="sl-under">
        <h2 id="sl-title">{title}</h2>
        {tiles}
      </nav>
    ),
  };
}
