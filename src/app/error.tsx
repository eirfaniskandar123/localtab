"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { DotFolder } from "@/components/folder/DotFolder";
import { Ground } from "@/components/folder/Ground";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { shadesOf } from "@/components/home/shades";
import { useOwn } from "@/components/site/NotHome";
import { useCrash } from "@/components/site/useCrash";
import { Button } from "@/components/ui/button";
import { CRASH_TEXT } from "@/lib/stale-build";
import { cn } from "@/lib/utils";
import "@/components/folder/folder-page.css";
import "./not-found.css";

/** Wi-Fi waves with a small cross, and an exclamation mark. */
const NO_WIFI = ["..#######.....", ".#.......#....", "#..#####..#...", "..#.....#.....", "....###....#.#", "............#.", ".....#.....#.#"];
const OOPS = ["......##......", "......##......", "......##......", "......##......", "..............", "......##......", "......##......"];

/**
 * Shown in place of a page that crashed, in the style of "page not found". It has to work without internet, so it uses no
 * picture files. On a page with the usual bar and footer (NotHome.tsx), it leaves those to the layout.
 */
export default function PageError({ error }: { error: Error & { digest?: string } }) {
  const { why, reloading } = useCrash(error);
  const own = useOwn();

  if (reloading) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center text-muted-foreground" role="status">
        Loading the page…
      </div>
    );
  }

  const { title, text, button } = CRASH_TEXT[why];
  const screen = (
    <div className={cn("fp-top nf-top", !own && "nf-inside")} data-crash>
      <Ground id="image" />
      <div className="nf-text" role="alert">
        <h1>{title}</h1>
        <p>{text}</p>
        <div className="nf-go">
          <Button size="lg" onClick={() => location.reload()}>
            {button}
          </Button>
          {why !== "offline" && (
            <Button asChild size="lg" variant="outline">
              <Link href="/">Go to the homepage</Link>
            </Button>
          )}
        </div>
        {/* So a screenshot of this screen says what went wrong. */}
        {why !== "offline" && (
          <details className="nf-more">
            <summary>Details</summary>
            <code>
              {error.name}: {error.message}
              {error.digest ? ` (${error.digest})` : ""}
            </code>
          </details>
        )}
      </div>
      <DotFolder dots={why === "offline" ? NO_WIFI : OOPS} label={why === "offline" ? "No internet" : "Didn't open"} />
    </div>
  );
  const colours = shadesOf("image") as CSSProperties;
  if (!own) {
    return (
      <div className="fp" style={colours}>
        {screen}
      </div>
    );
  }
  return (
    <>
      <HomeBar />
      <main id="main" className="fp" style={colours}>
        {screen}
      </main>
      <HomeFooter />
    </>
  );
}
