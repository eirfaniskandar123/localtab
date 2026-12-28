import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/read/ReadPage";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The terms for using LocalTab, a free set of tools for your files and resources for developers.",
  alternates: { canonical: "/terms" },
};

export default function Terms() {
  return (
    <TextPage
      title="Terms of Use"
      updated="12 December 2026"
      line="These terms apply to your use of LocalTab (“the Service”), a free set of tools for your files and resources for developers. By using the Service you agree to these terms. If you do not agree, do not use it."
      parts={[
        {
          id: "service",
          name: "1. What the Service does",
          short: "What it does",
          body: (
            <>
              <p>
                LocalTab provides tools that open, change, convert and create files, such as images, PDFs, videos, sound, data and text.
                It also provides themes, components and icons as code. All processing happens in your own web browser. Your files are
                not uploaded to or stored on our servers. See the{" "}
                <Link href="/privacy">Privacy Policy</Link>.
              </p>
            </>
          ),
        },
        {
          id: "your-content",
          name: "2. Your content and responsibility",
          short: "Your content",
          body: (
            <>
              <ul>
                <li>
                  You keep all rights to the files you use and the files and code you generate. We claim no ownership of them.
                </li>
                <li>
                  You must only use files you own or have permission to use. You are responsible for making sure your use,
                  including any logos, trademarks or brand assets, does not infringe anyone else&apos;s rights.
                </li>
                <li>You must not use the Service for anything unlawful, harmful or misleading.</li>
              </ul>
            </>
          ),
        },
        {
          id: "acceptable-use",
          name: "3. Acceptable use",
          short: "Acceptable use",
          body: (
            <>
              <p>
                Do not attempt to disrupt, overload or gain unauthorised access to the Service or its hosting infrastructure,
                or use automated means to access it in a way that degrades it for others.
              </p>
            </>
          ),
        },
        {
          id: "code",
          name: "4. Code you copy",
          short: "Code you copy",
          body: (
            <>
              <p>
                You may use the components, theme files (ui.css), icon code and other code you copy or download from the Service in
                your own projects, personal or commercial, with or without changes, and without credit. The icons come from Phosphor
                and stay under its licence (MIT). The website itself, including its design, text and source code, is not open source.
              </p>
            </>
          ),
        },
        {
          id: "trademarks",
          name: "5. Trademarks",
          short: "Trademarks",
          body: (
            <>
              <p>
                Apple, iOS, iPadOS and Xcode are trademarks of Apple Inc. Android and Google Play are trademarks of Google LLC.
                Other names may be trademarks of their respective owners. LocalTab is not affiliated with, endorsed or
                sponsored by any of them, nor by the makers of Bootstrap. Platform names are used only to describe compatibility.
              </p>
            </>
          ),
        },
        {
          id: "advertising",
          name: "6. Advertising",
          short: "Advertising",
          body: (
            <>
              <p>
                The Service is free and is supported by advertising provided by Google AdSense and its partners. Ads are shown
                in labelled spaces and are the responsibility of the advertiser. We do not endorse advertised products or
                services. How ad data is handled is described in the <Link href="/privacy">Privacy Policy</Link>.
              </p>
            </>
          ),
        },
        {
          id: "warranty",
          name: "7. No warranty",
          short: "No warranty",
          body: (
            <>
              <p>
                The Service is provided <strong>&quot;as is&quot; and &quot;as available&quot;</strong>, without warranties of
                any kind, express or implied, including fitness for a particular purpose, accuracy or non-infringement. Platform
                requirements (for example App Store or Google Play icon rules) change over time. Always check generated files
                against the current official guidelines before publishing.
              </p>
            </>
          ),
        },
        {
          id: "liability",
          name: "8. Limitation of liability",
          short: "Liability",
          body: (
            <>
              <p>
                To the maximum extent permitted by law, LocalTab and its maker are not liable for any
                indirect, incidental or consequential damages, or for any loss of data, revenue or business, arising from your
                use of or inability to use the Service or the files it produces.
              </p>
            </>
          ),
        },
        {
          id: "changes",
          name: "9. Changes",
          short: "Changes",
          body: (
            <>
              <p>
                We may update the Service or these terms at any time. The &quot;Last updated&quot; date shows the latest
                version. Continued use after a change means you accept the updated terms.
              </p>
            </>
          ),
        },
        {
          id: "contact",
          name: "10. Contact",
          short: "Contact",
          body: (
            <>
              <p>
                Questions about these terms: use the <Link href="/contact">Contact</Link> page.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
