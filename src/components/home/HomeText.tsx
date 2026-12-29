import Link from "next/link";
import type { CSSProperties } from "react";
import { GUIDE_LIST, guideHref } from "@/guides/list";
import { sectionOfHref } from "@/tools/sections";
import { shadesOf } from "./shades";
import "./home-text.css";

const STEPS = [
  ["Open a tool", "Pick a folder, or search for the job you have. You don't need an account."],
  ["Add your file", "Your own device does the work, so the file isn't sent anywhere."],
  ["Save the result", "You get a new file. The one you started with stays as it was."],
];

/** A small folder in the colour of the guide's main tool. */
function Mark({ tool }: { tool: string }) {
  return (
    <svg viewBox="0 0 36 28" aria-hidden="true" style={shadesOf(sectionOfHref(`/${tool}`)?.id ?? "guides") as CSSProperties}>
      <path d="M0 4a4 4 0 0 1 4-4h8.5a4 4 0 0 1 3.2 1.6L18 5h14a4 4 0 0 1 4 4v10H0z" fill="var(--back)" />
      <rect y="9" width="36" height="19" rx="4" fill="var(--front)" />
    </svg>
  );
}

/** Below the folders: how the site works, and the guides. */
export function HomeText() {
  return (
    <div className="home-text">
      <section>
        <h2>How it works</h2>
        <ol className="ht-steps">
          {STEPS.map(([name, text]) => (
            <li key={name}>
              <h3>{name}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <p className="ht-more">
          <Link href="/about">More about LocalTab</Link>
          <Link href="/privacy">What happens to your files</Link>
        </p>
      </section>
      <section>
        <h2>Guides for bigger jobs</h2>
        <p className="ht-line">Some jobs take more than one tool. Each guide goes through one of them step by step, with sizes and results from a real test.</p>
        <ul className="ht-guides">
          {GUIDE_LIST.map((g) => (
            <li key={g.slug}>
              <Link href={guideHref(g)}>
                <Mark tool={g.tools[0]} />
                <span>
                  <b>{g.title}</b>
                  <span>{g.line}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
