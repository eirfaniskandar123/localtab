import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { TextPage } from "@/components/read/ReadPage";

export const metadata = pageMetadata({
  title: "Privacy Policy",
  description: "How LocalTab handles your files and data: processed in your browser, never uploaded.",
  path: "/privacy",
});

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

export default function Privacy() {
  return (
    <TextPage
      title="Privacy Policy"
      updated="3 January 2027"
      line={
        <>
          LocalTab is designed so that <strong>your files never leave your device</strong>. This policy explains that, and the small amount of data involved in hosting the website
          and measuring visits.
        </>
      }
      parts={[
        {
          id: "files",
          name: "1. Your images and files",
          short: "Your files",
          body: (
            <>
              <ul>
                <li>
                  Every tool processes files <strong>entirely inside your browser</strong> using standard web APIs (Canvas and Web Workers).
                </li>
                <li>
                  Your files are <strong>not uploaded</strong> to any server and are <strong>never shared</strong> with us or anyone else.
                </li>
                <li>
                  Results are created on your device and saved directly to it. Files passed between tools (&quot;Continue with&quot;) stay in
                  the open tab and are cleared when you close it.
                </li>
                <li>
                  Remove metadata reads the hidden data in your photos (such as GPS location) only to show it to you on your screen. It is
                  not stored or sent anywhere.
                </li>
                <li>
                  iPhone photos (HEIC) are decoded by a converter that is part of LocalTab and runs in your browser. Remove background,
                  Color palette, Blur &amp; pixelate, Image to PDF and the other tools work the same way: on your device only.
                </li>
                <li>
                  The <strong>AI tools</strong> (Text from a picture, Upscale image, Voice cleanup and Remove background) each use small AI models. The
                  first time you use one, your browser downloads its model from LocalTab, the same way it downloads the page. The AI then runs on
                  your device. Your pictures and recordings are never sent anywhere, and never used to train AI. Thumbnail maker&apos;s{" "}
                  <strong>Cut out the person</strong> and reading a scan in <strong>PDF to Excel</strong> work the same way.
                </li>
                <li>
                  Screen &amp; voice recorder uses your screen, camera or microphone only after you allow it in your browser, and only while you
                  record. Recordings stay in the open page until you download them. They are not uploaded, and closing the page deletes them.
                </li>
                <li>
                  Citation generator&apos;s <strong>Look up</strong> button sends the DOI you typed, and nothing else, to{" "}
                  <strong>Crossref</strong> (api.crossref.org), the non-profit that registers DOIs for publishers, to fetch that paper&apos;s
                  details. Like any website, Crossref sees your IP address. Your reference list is never sent. You can fill in the details
                  yourself instead.
                </li>
                <li>
                  In the Markdown editor, a picture you link by its web address loads from that site when you look at the preview. Like any
                  website, that site sees your IP address.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "on-your-device",
          name: "2. Data stored on your device",
          short: "Data on your device",
          body: (
            <>
              <ul>
                <li>
                  <strong>Icon Refactor</strong> keeps up to 5 of your recent images (under 1.5 MB each) so you can reopen them.
                </li>
                <li>
                  <strong>Theme Builder</strong> keeps the themes you save (name, colours, font, shape and motion settings), and the component library remembers which theme, light or dark, and which code you chose. Themes made earlier in Theme Studio stay saved too.
                </li>
                <li>
                  <strong>Citation generator</strong> keeps your reference list and the style you picked, so they&apos;re there next time.
                </li>
                <li>
                  <strong>Equation editor</strong> keeps the equations you choose to keep. Remove them on its page.
                </li>
                <li>
                  <strong>Pixel Profile Maker</strong> keeps your current drawing and recently used colours, so you can continue later.
                </li>
                <li>
                  The home page remembers the <strong>tools you used recently</strong> (just their names), so you can open them again
                  quickly. You can clear this list on the home page.
                </li>
                <li>
                  The <strong>Docs builder</strong> keeps your documents and their pictures in this browser, so they are there when you come
                  back. The Flowchart maker keeps your last chart, and the Markdown editor keeps your text until you clear it. Nothing is uploaded, not even to make a PDF or Word file. Delete a document
                  from its My documents menu.
                </li>
                <li>
                  The <strong>Feed planner</strong> keeps your plan in this browser: the photos you add, your captions and your posting days. Nothing is
                  uploaded. <strong>Delete this plan</strong> on its page takes all of it out.
                </li>
              </ul>
              <p>
                All of this uses your browser&apos;s storage. This data stays on your device and is never sent to us. You can remove it at any
                time by clearing this site&apos;s data in your browser settings.
              </p>
            </>
          ),
        },
        {
          id: "statistics",
          name: "3. Visitor statistics (Cloudflare Web Analytics)",
          short: "Visitor statistics",
          body: (
            <>
              <p>
                We use <strong>Cloudflare Web Analytics</strong> to count page views and see which tools are used, so we know what to improve.
              </p>
              <ul>
                <li>It does not use cookies or any other storage in your browser, and it does not follow you across other websites.</li>
                <li>
                  It records the page address (without anything after a &quot;?&quot;), the site that linked you here, your country, your type
                  of browser and device, and how fast the page loaded.
                </li>
                <li>We only see totals. It does not tell us who you are.</li>
                <li>
                  Your files and anything you type into the tools are never included. Details:{" "}
                  <a href="https://www.cloudflare.com/web-analytics/" {...ext}>
                    Cloudflare Web Analytics
                  </a>
                  .
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "google-cookies",
          name: "4. Cookies from Google",
          short: "Cookies from Google",
          body: (
            <>
              <p>
                LocalTab uses a Google service that can show ads. Google and its partners may use cookies, your IP address and similar
                technologies to choose ads based on your visits to this and other websites, and to measure them. They never receive your files or
                anything you make here.
              </p>
              <ul>
                <li>
                  Read <a href="https://policies.google.com/technologies/partner-sites" {...ext}>how Google uses this information</a>.
                </li>
                <li>
                  You can turn off personalised ads in <a href="https://adssettings.google.com" {...ext}>Google&apos;s settings</a>, or for other
                  companies at <a href="https://www.aboutads.info/choices" {...ext}>aboutads.info</a>.
                </li>
                <li>
                  In the European Economic Area, the United Kingdom and Switzerland, Google asks for your consent first. You can change your
                  choice at any time.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "hosting",
          name: "5. Hosting",
          short: "Hosting",
          body: (
            <>
              <p>
                The website is hosted by Cloudflare, Inc. Like any web host, Cloudflare processes basic technical data needed to deliver the
                page, such as your IP address, browser type and request time, for security and operations. This data is handled under{" "}
                <a href="https://www.cloudflare.com/privacypolicy/" {...ext}>
                  Cloudflare&apos;s Privacy Policy
                </a>
                .
              </p>
            </>
          ),
        },
        {
          id: "not-done",
          name: "6. What we do not do",
          short: "What we do not do",
          body: (
            <>
              <ul>
                <li>We do not upload, store or look at your files.</li>
                <li>We do not ask for accounts, names or email addresses to use the tools.</li>
                <li>We do not sell personal information.</li>
              </ul>
            </>
          ),
        },
        {
          id: "children",
          name: "7. Children",
          short: "Children",
          body: (
            <>
              <p>LocalTab is not directed at children under 13 and does not knowingly collect personal information from them.</p>
            </>
          ),
        },
        {
          id: "changes",
          name: "8. Changes and contact",
          short: "Changes and contact",
          body: (
            <>
              <p>
                If this policy changes, the &quot;Last updated&quot; date above will change. Questions are welcome through the{" "}
                <Link href="/contact">Contact</Link> page.
              </p>
              <p>
                If you write to the address there, your message and email address are used only to answer you and to fix what you reported. The mail is
                forwarded by Cloudflare and kept in a normal inbox. Ask for it to be deleted at any time.
              </p>
              <p>
                <strong>Request a tool</strong> on the home page sends what you write, and your email address if you add one, to that same inbox
                through Cloudflare. To stop floods of requests, Cloudflare counts for a minute how many come from your IP address.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
