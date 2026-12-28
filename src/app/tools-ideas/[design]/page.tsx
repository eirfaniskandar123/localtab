import type { Metadata } from "next";
import Link from "next/link";
import { AllTools } from "@/components/all-tools/AllTools";
import { type Design, DESIGNS } from "@/components/all-tools/ideas/designs";
import { Frame } from "@/components/all-tools/ideas/Frame";
import { Index } from "@/components/all-tools/ideas/Index";
import { Open } from "@/components/all-tools/ideas/Open";
import { Side } from "@/components/all-tools/ideas/Side";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import "@/components/all-tools/ideas/ideas.css";

/** For the preview only, until one is chosen: All tools in a few designs. */
export const metadata: Metadata = { title: "All tools, designs to compare", robots: { index: false, follow: false } };
export const dynamicParams = false;
export const generateStaticParams = () => DESIGNS.map((d) => ({ design: d.id }));

const VIEWS = { index: <Index />, open: <Open />, side: <Side /> };

export default async function Page({ params }: { params: Promise<{ design: Design }> }) {
  const { design } = await params;
  return (
    <>
      <HomeBar />
      {design === "now" ? <AllTools /> : <Frame>{VIEWS[design]}</Frame>}
      <HomeFooter />
      <nav aria-label="Designs to compare" className="ai-switch">
        {DESIGNS.map((d) => (
          <Link key={d.id} href={`/tools-ideas/${d.id}`} aria-current={d.id === design ? "page" : undefined}>
            {d.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
