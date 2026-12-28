import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { FolderCards } from "@/components/folder/FolderCards";
import { FolderNames } from "@/components/folder/FolderNames";
import { foldersFor, guidesView } from "@/components/folder/folders";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { shadesOf } from "@/components/home/shades";
import { GUIDES_HREF } from "@/guides/list";
import { ogImage } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import "@/components/folder/folder-page.css";

const title = "Guides for PDFs, photos, videos and Excel files";
const description = "Step-by-step guides with measured results: get a file under an upload limit, move a PDF table to Excel, print a wide sheet and remove private details.";
const image = ogImage("guides", `Guides · ${SITE_NAME}`);

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: GUIDES_HREF },
  openGraph: { title, description, url: GUIDES_HREF, images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image.url] },
};

export default function Page() {
  return (
    <>
      <HomeBar />
      <main id="main" className="fp" style={shadesOf("guides") as CSSProperties}>
        <FolderNames view={guidesView()} />
        <section className="fp-sec">
          <h2>Where the numbers come from</h2>
          <p>Every size in a guide comes from running the tool on a test file. The end of each guide says which file it was, so you know how close it is to yours.</p>
        </section>
        <section className="fp-sec">
          <h2>Open a folder of tools</h2>
          <FolderCards folders={foldersFor(["pdf", "image", "data", "media"])} />
        </section>
      </main>
      <HomeFooter />
    </>
  );
}
