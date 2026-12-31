import type { Metadata } from "next";
import { InstallPage } from "@/components/components-page/doc/InstallPage";
import { ogImage } from "@/lib/seo";

const title = "Add ui.css: set up the LocalTab components in Laravel and Bootstrap";
const description = "Add one ui.css file after Bootstrap, and ui.js for the components that need it. Then copy components. Plus class suggestions in VS Code.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/components/install" },
  openGraph: { title, description, url: "/components/install", images: [ogImage("theme-builder", "Add ui.css · LocalTab components")] },
  twitter: { card: "summary_large_image", title, description },
};

export default function Page() {
  return <InstallPage />;
}
