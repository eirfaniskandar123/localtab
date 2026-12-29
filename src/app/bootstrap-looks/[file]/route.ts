import { DEFAULT_THEME, previewCss, STARTER_THEMES } from "@/lib/ui-theme/library";
import { minifyCss } from "@/lib/ui-theme/minify";

/**
 * The ui.css of each look on the Bootstrap+ page, minified. The live examples link to these files, so the page doesn't have
 * to load the code that makes them.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

const LOOKS = [DEFAULT_THEME, ...STARTER_THEMES];

export const generateStaticParams = () => LOOKS.map((l) => ({ file: `${l.id}.css` }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const look = LOOKS.find((l) => `${l.id}.css` === file)!;
  return new Response(minifyCss(previewCss({ ...look.settings, datatables: false })), { headers: { "Content-Type": "text/css; charset=utf-8" } });
}
