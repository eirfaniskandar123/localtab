import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { FolderCards } from "@/components/folder/FolderCards";
import { foldersFor } from "@/components/folder/folders";
import { Ground } from "@/components/folder/Ground";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { shadesOf } from "@/components/home/shades";
import { Button } from "@/components/ui/button";
import "@/components/folder/folder-page.css";
import "./not-found.css";

export const metadata: Metadata = { title: "Page not found" };

/** "404" in squares, 16 across and 12 down like the other pictures. */
const DOTS = ["#..#..##..#..#", "#..#.#..#.#..#", "#..#.#..#.#..#", "####.#..#.####", "...#.#..#....#", "...#.#..#....#", "...#..##.....#"].flatMap((row, y) =>
  [...row].flatMap((dot, x) => (dot === "#" ? [{ x: x + 1, y: y + 2.5 }] : [])),
);

/** Any address without a page. */
export default function NotFound() {
  return (
    <>
      <HomeBar />
      <main id="main" className="fp" style={shadesOf("image") as CSSProperties}>
        <div className="fp-top nf-top">
          <Ground id="image" />
          <div className="nf-text">
            <h1>Page not found</h1>
            <p>There is nothing at this address. It may have a typing mistake, or the page has moved.</p>
            <div className="nf-go">
              <Button asChild size="lg">
                <Link href="/tools">See all tools</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/">Go to the homepage</Link>
              </Button>
            </div>
          </div>
          <div className="fp-stage nf-stage" aria-hidden="true">
            <i className="fp-stage-back" />
            <div className="fp-frame">
              <svg viewBox="0 0 16 12">
                <path d="M0 0h16v12H0z" fill="#e8edf4" />
                {DOTS.map(({ x, y }, i) => (
                  <rect key={i} x={x} y={y} width={1.03} height={1.03} style={{ animationDelay: `${((i * 7) % DOTS.length) * 18}ms` }} />
                ))}
              </svg>
            </div>
            <div className="fp-stage-front">
              <b>Nothing in here</b>
            </div>
          </div>
        </div>
        <section className="fp-sec">
          <h2>Open a folder instead</h2>
          <FolderCards folders={foldersFor(["image", "pdf", "data", "media"])} />
        </section>
      </main>
      <HomeFooter />
    </>
  );
}
