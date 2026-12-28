import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Ground } from "@/components/folder/Ground";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { shadesOf } from "@/components/home/shades";
import { OnThisPage, type Place } from "@/components/tool/page/OnThisPage";
import "@/components/folder/folder-page.css";
import "@/components/tool/page/tool-help.css";
import "./read-page.css";

interface Shell {
  title: string;
  line?: ReactNode;
  /** "12 December 2026" */
  updated?: string;
  /** The folder whose colour the page has. */
  shade?: string;
  back?: { name: string; href: string };
  /** Below the title, before the text. */
  top?: ReactNode;
}

/** A page to read: a title on the pixels, one column of text, and at the right the list of its parts. `places` names the headings in `children`. */
export function ReadPage({ title, line, updated, shade = "guides", back, top, places, children }: Shell & { places: Place[]; children: ReactNode }) {
  return (
    <>
      <HomeBar />
      <main id="main" className="fp" style={shadesOf(shade) as CSSProperties}>
        <div className="fp-top rd-top">
          <Ground id={shade} />
          {back && (
            <Link href={back.href} className="rd-back">
              <ArrowLeft aria-hidden="true" />
              {back.name}
            </Link>
          )}
          <h1>{title}</h1>
          {line && <p className="rd-line">{line}</p>}
          {updated && <p className="rd-note">Last updated: {updated}</p>}
          {top}
        </div>
        <div className="tf-help rd-page">
          <OnThisPage places={places} />
          <div className="rd-read">{children}</div>
        </div>
      </main>
      <HomeFooter />
    </>
  );
}

export interface TextPart {
  id: string;
  name: string;
  /** A shorter name for the list of parts. */
  short?: string;
  body: ReactNode;
}

/** A page of plain text, such as About or the terms. */
export function TextPage({ parts, ...shell }: Shell & { parts: TextPart[] }) {
  return (
    <ReadPage {...shell} places={parts.map((p) => ({ id: p.id, name: p.short ?? p.name }))}>
      {parts.map((p) => (
        <section key={p.id} aria-labelledby={p.id} className="rd-text">
          <h2 id={p.id}>{p.name}</h2>
          {p.body}
        </section>
      ))}
    </ReadPage>
  );
}
