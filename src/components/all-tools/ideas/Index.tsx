import Link from "next/link";
import type { CSSProperties } from "react";
import { shadesOf } from "@/components/home/shades";
import { ALL } from "../list";

/** Every name at once: low folders side by side, each with its names below. */
export function Index() {
  return (
    <div className="ai-index">
      {ALL.map((f) => (
        <section key={f.id} aria-labelledby={f.id} style={shadesOf(f.id) as CSSProperties}>
          <h2 id={f.id}>
            <Link href={f.href}>
              {f.title}
              <span aria-hidden="true">{f.tools.length}</span>
            </Link>
          </h2>
          <ul>
            {f.tools.map((t) => (
              <li key={t.href}>
                <Link href={t.href}>{t.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
