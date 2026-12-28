import { canDecode, pictureText, toPng } from "@/lib/sheet/browser";
import type { Font } from "@/lib/sheet/types";
import type { WordPdfOptions } from "@/lib/word/draw";
import type { Look } from "@/lib/word/fonts";

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const asFont = (l: Look) => ({ name: l.font, bold: l.bold, italic: l.italic }) as Font;
/** How the browser draws the pages of a Word file. */
export const DRAW: WordPdfOptions = { pictureText: (t, l, size, colour) => pictureText(t, asFont(l), size, colour), toPng, canDecode };
