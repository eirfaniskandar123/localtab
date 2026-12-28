import type { Metadata } from "next";
import Link from "next/link";
import { AllTools } from "@/components/all-tools/AllTools";
import { type Design, DESIGNS } from "@/components/all-tools/ideas/designs";
import { Listing } from "@/components/all-tools/ideas/Listing";
import { ALL } from "@/components/all-tools/list";
import { ART } from "@/components/folder/art";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import "@/components/all-tools/ideas/ideas.css";

/** For the preview only, until one is chosen: All tools in a few designs. */
export const metadata: Metadata = { title: "All tools, designs to compare", robots: { index: false, follow: false } };
export const dynamicParams = false;
export const generateStaticParams = () => DESIGNS.map((d) => ({ design: d.id }));

/** The drawing of each tool, made here so the browser gets them finished. Bootstrap+ has none, so its icon stands in the same frame. */
const pictures = () =>
  Object.fromEntries(
    ALL.flatMap((f) => f.tools).map((t) => {
      const art = ART[t.href.slice(1)];
      return [
        t.href,
        <span key={t.href} className="fp-art">
          {art ?? <t.icon className="fp-icon" strokeWidth={1.5} color="#0f1115" />}
        </span>,
      ];
    }),
  );

export default async function Page({ params }: { params: Promise<{ design: Design }> }) {
  const { design } = await params;
  return (
    <>
      <HomeBar />
      {design === "now" ? <AllTools /> : <Listing look={design} pictures={design === "pictures" ? pictures() : undefined} />}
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
