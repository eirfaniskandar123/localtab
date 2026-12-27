import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { ToolDef } from "@/tools/registry";
import { hasPage, liveItemsOf, sectionOfHref } from "@/tools/sections";
import { InMiddle } from "./InMiddle";
import "./tool-rail.css";

/**
 * The section's tools at the left edge of the page, there from the top to the footer. On a phone they are a row that stays at the
 * top. It is the same for every kind of tool. A line parts the section's groups.
 */
export function ToolRail({ tool, children }: { tool: ToolDef; children: ReactNode }) {
  const section = sectionOfHref(`/${tool.slug}`)!;
  const live = liveItemsOf(section).map((i) => i.href);
  const groups = section.groups.map((g) => g.items.filter((i) => live.includes(i.href))).filter((g) => g.length);
  return (
    <div className="tr-page">
      <nav aria-label={section.title} className="tr-rail">
        {hasPage(section) && (
          <Link href={section.href} className="tr-home">
            <ArrowLeft aria-hidden="true" />
            {section.title}
          </Link>
        )}
        <ul>
          <InMiddle />
          {groups.flatMap((g, n) =>
            g.map((t, i) => (
              <li key={t.href} data-new={(n > 0 && i === 0) || undefined}>
                <Link href={t.href} prefetch={false} aria-current={t.href === `/${tool.slug}` ? "page" : undefined}>
                  <t.icon aria-hidden="true" />
                  <span>{t.name}</span>
                </Link>
              </li>
            )),
          )}
        </ul>
      </nav>
      <div className="tr-body">{children}</div>
    </div>
  );
}
