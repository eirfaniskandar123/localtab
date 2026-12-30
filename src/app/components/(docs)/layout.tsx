import type { CSSProperties } from "react";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { shadesOf } from "@/components/home/shades";
import "@/components/components-page/docs.css";

/** The page of a component, and the pages about ui.css: the bar and the footer. Each page has its own main part, with the list of components beside it. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <HomeBar plus />
      <div id="main" className="cd" style={shadesOf("bootstrap") as CSSProperties}>
        {children}
      </div>
      <HomeFooter />
    </>
  );
}
