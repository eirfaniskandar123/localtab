/**
 * Copies HTML and plain text together, so Word and Google Docs paste the formatting (a table, italics)
 * and plain editors get the text. Falls back to copying a hidden copy on the page in older browsers.
 */
export async function copyRich(html: string, text: string): Promise<boolean> {
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([text], { type: "text/plain" }) })]);
      return true;
    } catch {
      /* falls back below */
    }
  }
  const box = document.createElement("div");
  box.innerHTML = html;
  box.style.cssText = "position:fixed;left:-9999px;top:0";
  document.body.append(box);
  const range = document.createRange();
  range.selectNodeContents(box);
  const sel = getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
  const ok = document.execCommand("copy");
  sel?.removeAllRanges();
  box.remove();
  return ok;
}

const FIELDS = "input, textarea, [contenteditable=true]";

/** Pasted words stay in the box you're typing in. A pasted picture goes to the tool, also from a box. */
export function pasteIsForText(target: EventTarget | null, types: readonly string[] = []): boolean {
  return !!(target as Element | null)?.closest?.(FIELDS) && types.includes("text/plain");
}

/** A copied picture arrives as a PNG, so only tools that take a PNG can have a paste button. */
export const takesPicture = (accept: readonly string[]) => accept.includes("image/png") || accept.includes("image/*");

/** The pictures on the clipboard, as files. */
export async function picturesIn(items: readonly Pick<ClipboardItem, "types" | "getType">[]): Promise<File[]> {
  const files: File[] = [];
  for (const item of items) {
    const type = item.types.find((t) => t.startsWith("image/"));
    if (type) files.push(new File([await item.getType(type)], `image.${type.slice(6).replace("+xml", "")}`, { type }));
  }
  return files;
}
