import { describe, expect, test } from "vitest";
import { pasteIsForText, picturesIn, takesPicture } from "./clipboard";

const inField = { closest: () => ({}) } as unknown as EventTarget;
const onPage = { closest: () => null } as unknown as EventTarget;
const item = (type: string, body = "x") => ({ types: [type], getType: async () => new Blob([body], { type }) });

describe("pasting", () => {
  test("pasted words stay in the box you're typing in", () => {
    expect(pasteIsForText(inField, ["text/plain"])).toBe(true);
    // A spreadsheet puts a picture of the cells on the clipboard too.
    expect(pasteIsForText(inField, ["text/plain", "Files"])).toBe(true);
  });

  test("a pasted picture goes to the tool, also while a box has the cursor", () => {
    expect(pasteIsForText(inField, ["Files"])).toBe(false);
    expect(pasteIsForText(inField, ["text/html", "Files"])).toBe(false);
  });

  test("away from a box, everything goes to the tool", () => {
    expect(pasteIsForText(onPage, ["text/plain", "Files"])).toBe(false);
    expect(pasteIsForText(null, ["text/plain"])).toBe(false);
  });

  test("only tools that take a PNG can take a copied picture", () => {
    expect(takesPicture(["image/jpeg", "image/png"])).toBe(true);
    expect(takesPicture(["image/*"])).toBe(true);
    expect(takesPicture(["image/heic"])).toBe(false);
    expect(takesPicture(["application/pdf"])).toBe(false);
    expect(takesPicture([])).toBe(false);
  });

  test("the picture on the clipboard comes out as a file", async () => {
    const [file, ...more] = await picturesIn([item("text/html"), item("image/png", "abc")]);
    expect(more).toEqual([]);
    expect([file.name, file.type, file.size]).toEqual(["image.png", "image/png", 3]);
  });

  test("a clipboard without a picture gives no file", async () => {
    expect(await picturesIn([item("text/plain"), item("text/html")])).toEqual([]);
  });
});
