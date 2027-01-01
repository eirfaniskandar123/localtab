import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { HomeHeader } from "@/components/home/HomeHeader";
import { HOME_SHARE } from "@/lib/seo";

/** The home page keeps the layout's title and description, and names its own address. */
export const metadata = { alternates: { canonical: "/" }, openGraph: { ...HOME_SHARE, url: "/" } };

/** The homepage: one full screen with a folder for each section, and a footer. */
export default function Home() {
  return (
    <>
      <HomeBar />
      <HomeHeader />
      <HomeFooter />
    </>
  );
}
