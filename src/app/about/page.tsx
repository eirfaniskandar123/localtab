import type { Metadata } from "next";
import Link from "next/link";
import { FolderCards } from "@/components/folder/FolderCards";
import { FOLDERS } from "@/components/home/folders";
import { TextPage } from "@/components/read/ReadPage";
import { ogImage } from "@/lib/seo";
import { TOOLS } from "@/tools/registry";

export const metadata: Metadata = {
  title: "About LocalTab",
  description: "LocalTab is a free set of tools for images, PDFs, video, data and text that run in your browser. Here is how it works and why it is free.",
  alternates: { canonical: "/about" },
  openGraph: { images: [ogImage("home", "LocalTab")] },
};

export default function About() {
  return (
    <TextPage
      title="About LocalTab"
      line={`LocalTab is a free set of ${TOOLS.length} simple tools for everyday jobs with images, PDFs, video, sound, data and text. Open one, add your file and save the result.`}
      parts={[
        {
          id: "your-files",
          name: "Your files stay on your device",
          body: (
            <>
              <p>
                Most online tools upload your files to a server, process them there and send them back. LocalTab works differently:
                every tool runs inside your web browser, using the same technology that shows web pages. Your files are never uploaded, so
                they can&apos;t be stored, read or leaked by anyone. That matters for ID copies, contracts, family photos and unreleased work.
              </p>
              <p>
                It also makes LocalTab fast. There is no upload or download wait, and once a tool has loaded it keeps working even if your
                connection drops.
              </p>
            </>
          ),
        },
        {
          id: "on-your-phone",
          name: "On your phone",
          body: (
            <>
              <p>
                The tools work in phone browsers too. Pick a file from your photos or files app, and save the result back to your phone. Big
                videos and long PDFs take longer than on a computer.
              </p>
            </>
          ),
        },
        {
          id: "tools",
          name: "The tools",
          body: (
            <>
              <p>
                Each kind of job has its own folder. Open one to see its tools, or look through <Link href="/tools">all tools</Link> in one list.
              </p>
              <FolderCards folders={FOLDERS} />
              <p>
                The Bootstrap+ folder is for developers. It brings together <Link href="/theme-builder">Theme Builder</Link> for your app&apos;s look,{" "}
                <Link href="/components">components</Link> that follow it, and <Link href="/icons">icons</Link>.
              </p>
            </>
          ),
        },
        {
          id: "free",
          name: "How LocalTab is free",
          body: (
            <>
              <p>
                LocalTab has no accounts, no paid plan, no watermarks and no daily limits. Hosting is paid for by a small number of clearly
                labelled ads from Google AdSense. Ads never see your files. The <Link href="/privacy">Privacy Policy</Link> explains exactly what
                data the website and the ads use.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
