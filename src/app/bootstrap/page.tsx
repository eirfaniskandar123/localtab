import { pageMetadata } from "@/lib/seo";
import { BootstrapHome } from "@/components/site/BootstrapHome";

export const metadata = pageMetadata({
  title: "Bootstrap+",
  description: "A theme, components, icons and colours that work together on Bootstrap 5. Make your theme once, then copy parts that already match it.",
  path: "/bootstrap",
  image: "section-bootstrap",
});

export default function Page() {
  return <BootstrapHome />;
}
