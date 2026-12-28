import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { cleanWord, wordFacts } from "./clean";
import { photoInfo, withoutInfo } from "./photo-info";
import { parseRaw, writeRaw } from "./raw";

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const A = 'w:id="7" w:author="Mira Tan" w:date="2026-01-02T03:04:05Z"';
const t = (s: string) => `<w:r w:rsidR="00AB12CD"><w:t xml:space="preserve">${s}</w:t></w:r>`;
const del = (s: string) => `<w:del ${A}><w:r><w:delText xml:space="preserve">${s}</w:delText></w:r></w:del>`;
const ins = (s: string) => `<w:ins ${A}>${t(s)}</w:ins>`;
const p = (x: string, mark = "") => `<w:p>${mark ? `<w:pPr><w:rPr><w:${mark} ${A}/></w:rPr></w:pPr>` : ""}${x}</w:p>`;
const tc = (x: string) => `<w:tc><w:tcPr/>${x}</w:tc>`;
const tr = (x: string, mark = "") => `<w:tr>${mark ? `<w:trPr><w:${mark} ${A}/></w:trPr>` : ""}${x}</w:tr>`;
const tbl = (x: string) => `<w:tbl><w:tblPr/><w:tblGrid/>${x}</w:tbl>`;

/** A photo of 0 dots with a camera, a place and a turn in its details. */
function photo(turn: number): Uint8Array {
  const e: number[] = [];
  const u16 = (n: number) => e.push(n >> 8, n & 255);
  const u32 = (n: number) => (u16(n >>> 16), u16(n & 65535));
  const line = (tag: number, type: number, count: number, value: number) => (u16(tag), u16(type), u32(count), type === 3 ? (u16(value), u16(0)) : u32(value));
  e.push(0x4d, 0x4d);
  u16(42);
  u32(8);
  u16(3);
  line(0x110, 2, 7, 50);
  line(0x112, 3, 1, turn);
  line(0x8825, 4, 1, 58);
  u32(0);
  e.push(...[..."Fone 9\0\0"].map((c) => c.charCodeAt(0)));
  u16(1);
  line(2, 5, 3, 0);
  u32(0);
  const seg = [...[..."Exif\0\0"].map((c) => c.charCodeAt(0)), ...e];
  return Uint8Array.of(0xff, 0xd8, 0xff, 0xe1, (seg.length + 2) >> 8, (seg.length + 2) & 255, ...seg, 0xff, 0xdb, 0, 4, 1, 2, 0xff, 0xda, 0, 2, 9, 9, 9, 0xff, 0xd9);
}

async function file(body: string, more: Record<string, string | Uint8Array> = {}, links = "") {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/comments.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml"/></Types>`);
  zip.file("_rels/.rels", `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${REL}/officeDocument" Target="word/document.xml"/><Relationship Id="r2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
  zip.file("docProps/core.xml", `${HEAD}<cp:coreProperties xmlns:cp="c" xmlns:dc="d"><dc:creator>Mira Tan</dc:creator><cp:lastModifiedBy>Sam Lee</cp:lastModifiedBy></cp:coreProperties>`);
  zip.file("word/document.xml", `${HEAD}<w:document ${NS}><w:body>${body}<w:sectPr/></w:body></w:document>`);
  zip.file("word/_rels/document.xml.rels", `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${links}</Relationships>`);
  for (const [k, v] of Object.entries(more)) zip.file(k, v);
  return zip.generateAsync({ type: "uint8array" });
}
const ALL = { details: true, comments: true, changes: true, hidden: true, photos: true };
const NONE = { details: false, comments: false, changes: false, hidden: false, photos: false };
const doc = async (b: Uint8Array) => (await JSZip.loadAsync(b)).file("word/document.xml")!.async("string");
const lines = (xml: string) => [...xml.matchAll(/<w:p(?:\/>|[ >][\s\S]*?<\/w:p>)/g)].map((m) => [...m[0].matchAll(/<w:t[ >][^<]*/g)].map((x) => x[0].replace(/^[^>]*>/, "")).join(""));

describe("raw XML", () => {
  it("comes back letter for letter", () => {
    const xml = `${HEAD}<!-- a > b --><a  x = 'it"s' y="1>2"\n><b/><c ></c >&amp;<![CDATA[<z>]]> t\t</a>\n`;
    expect(writeRaw(parseRaw(xml))).toBe(xml);
  });
  it("says no to tags that don't match", () => {
    expect(() => parseRaw("<a><b></a>")).toThrow();
    expect(() => parseRaw("<a>")).toThrow();
  });
});

describe("cleaning a Word file", () => {
  // Word's own "Accept all changes" gives the same lines.
  it("accepts changes as Word does", async () => {
    const b = await file(
      [
        p(t("Start ") + del("old") + ins("new") + t(" end.")),
        p(t("First half, "), "del"),
        p(t("second half.")),
        p(del("A whole line gone."), "del"),
        p(t("Joined a "), "del"),
        p(t("joined b "), "del"),
        p(t("joined c.")),
        p(`<w:moveFrom ${A}>${t("I moved.")}</w:moveFrom>`, "moveFrom"),
        p(t("Between.")),
        p(`<w:moveTo ${A}>${t("I moved.")}</w:moveTo>`, "moveTo"),
        tbl(tr(tc(p(del("b1"), "del")), "del") + tr(tc(p(ins("c1"), "ins")), "ins") + tr(tc(p(t("x "), "del") + p(t("y"))) + tc(p(del("only"))))),
        tbl(tr(tc(p(del("gone"), "del")), "del")),
        p(t("Last")),
      ].join(""),
    );
    const { bytes } = await cleanWord(b, { ...NONE, changes: true });
    const xml = await doc(bytes);
    expect(lines(xml)).toEqual(["Start new end.", "First half, second half.", "Joined a joined b joined c.", "Between.", "I moved.", "c1", "x y", "", "Last"]);
    expect(xml).not.toMatch(/Mira|w:del|w:ins|w:move/);
    expect(xml.match(/<w:tbl>/g)).toHaveLength(1);
  });

  it("takes out names, comments and hidden text, and says where a name is left", async () => {
    const hidden = '<w:r><w:rPr><w:vanish/></w:rPr><w:t>secret price</w:t></w:r>';
    const b = await file(
      p(`<w:commentRangeStart w:id="1"/>${t("Sam Lee signs here.")}<w:commentRangeEnd w:id="1"/><w:r><w:rPr/><w:commentReference w:id="1"/></w:r>`) + p(t("Seen ") + hidden) + `<w:p><w:pPr><w:rPr><w:vanish/></w:rPr></w:pPr>${hidden}</w:p>` + p(t("End")),
      { "word/comments.xml": `${HEAD}<w:comments ${NS}><w:comment w:id="1" w:author="Ann Ng" w:initials="AN"><w:p>${t("Too much?")}</w:p></w:comment></w:comments>` },
      `<Relationship Id="c1" Type="${REL}/comments" Target="comments.xml"/>`,
    );
    const f = await wordFacts(b);
    expect(f.details).toEqual([{ label: "Author", value: "Mira Tan" }, { label: "Last saved by", value: "Sam Lee" }]);
    expect(f.comments).toEqual({ count: 1, by: ["Ann Ng"] });
    expect(f.hidden).toEqual(["secret price", "secret price"]);

    const { bytes, names } = await cleanWord(b, ALL);
    expect(names).toEqual(["Sam Lee"]);
    const zip = await JSZip.loadAsync(bytes);
    expect(Object.keys(zip.files).sort()).toEqual(["[Content_Types].xml", "_rels/.rels", "word/_rels/document.xml.rels", "word/document.xml"]);
    expect(await zip.file("[Content_Types].xml")!.async("string")).not.toContain("comments");
    const xml = await doc(bytes);
    expect(lines(xml)).toEqual(["Sam Lee signs here.", "Seen ", "End"]);
    expect(xml).not.toMatch(/comment|rsid|vanish/);

    // Comments that stay lose their names.
    const kept = await JSZip.loadAsync((await cleanWord(b, { ...NONE, details: true })).bytes);
    const c = await kept.file("word/comments.xml")!.async("string");
    expect(c).toContain('w:author="Author" w:initials="A"');
    expect(c).toContain("Too much?");
  });

  it("finds text that a style hides", async () => {
    const styles = `${HEAD}<w:styles ${NS}><w:style w:styleId="Base"><w:rPr><w:vanish/></w:rPr></w:style><w:style w:styleId="Notes"><w:basedOn w:val="Base"/></w:style></w:styles>`;
    const by = (style: string, s: string, own = "") => `<w:r><w:rPr><w:rStyle w:val="${style}"/>${own}</w:rPr><w:t>${s}</w:t></w:r>`;
    const b = await file(
      p(t("Shown ") + by("Notes", "by letters") + by("Notes", "shown again", '<w:vanish w:val="0"/>')) + `<w:p><w:pPr><w:pStyle w:val="Notes"/></w:pPr>${t("by line")}</w:p>` + p(t("End")),
      { "word/styles.xml": styles },
      `<Relationship Id="s1" Type="${REL}/styles" Target="styles.xml"/>`,
    );
    expect((await wordFacts(b)).hidden).toEqual(["by letters", "by line"]);
    expect(lines(await doc((await cleanWord(b, { ...NONE, hidden: true })).bytes))).toEqual(["Shown shown again", "End"]);
  });

  it("takes out folders, but leaves web links alone", async () => {
    const pic = (d: string) => `<w:r><w:drawing><docPr id="1" name="Picture 1" descr="${d}"/></w:drawing></w:r>`;
    const link = (id: string, to: string) => `<Relationship Id="${id}" Type="${REL}/hyperlink" Target="${to}" TargetMode="External"/>`;
    const b = await file(p(pic("Description: C:\\Users\\mtan\\Desktop\\logo.png") + pic("/Users/mira/logo2.png") + pic("Our shop: open till 9") + pic("https://x.com/home/a.png")), {}, link("a", "file:///\\\\srv1\\Sales\\price.xlsx") + link("b", "https://x.com/home/mira/page.html"));
    expect((await wordFacts(b)).details.filter((d) => d.label === "Folder").map((d) => d.value).sort()).toEqual(["/Users/mira/", "C:\\Users\\mtan\\Desktop\\", "\\\\srv1\\Sales\\"]);
    const zip = await JSZip.loadAsync((await cleanWord(b, ALL)).bytes);
    expect([...(await zip.file("word/document.xml")!.async("string")).matchAll(/descr="([^"]*)"/g)].map((m) => m[1])).toEqual(["Description: logo.png", "logo2.png", "Our shop: open till 9", "https://x.com/home/a.png"]);
    expect([...(await zip.file("word/_rels/document.xml.rels")!.async("string")).matchAll(/ Target="([^"]*)"/g)].map((m) => m[1])).toEqual(["price.xlsx", "https://x.com/home/mira/page.html"]);
  });

  it("keeps the words of a field that shows a detail, and leaves other fields", async () => {
    const mark = (k: string) => `<w:r><w:fldChar w:fldCharType="${k}"/></w:r>`;
    const field = (code: string, s: string) => mark("begin") + `<w:r><w:instrText xml:space="preserve"> ${code} </w:instrText></w:r>` + mark("separate") + t(s) + mark("end");
    const b = await file(p(t("By ") + field("DOCPROPERTY Client", "Kedai Kopi") + t(", page ") + field("PAGE", "3")) + p(`<w:fldSimple w:instr=" AUTHOR ">${t("The team")}</w:fldSimple>`));
    const xml = await doc((await cleanWord(b, { ...NONE, details: true })).bytes);
    expect(lines(xml)).toEqual(["By Kedai Kopi, page 3", "The team"]);
    expect(xml).not.toMatch(/DOCPROPERTY|fldSimple/);
    expect(xml.match(/fldChar /g)).toHaveLength(3);
    expect(xml).toContain(" PAGE ");
  });

  it("changes nothing that wasn't asked for", async () => {
    const b = await file(p(ins("new") + del("old")));
    expect(await doc((await cleanWord(b, NONE)).bytes)).toBe(await doc(b));
  });

  it("takes the place and camera out of a photo, and keeps its turn", async () => {
    const jpg = photo(6);
    expect(photoInfo(jpg)).toEqual({ place: true, camera: "Fone 9" });
    const clean = withoutInfo(jpg);
    expect(photoInfo(clean)).toBeNull();
    expect([...clean].slice(-15)).toEqual([...jpg].slice(-15));
    expect(String.fromCharCode(...clean)).toContain("Exif");
    expect(String.fromCharCode(...withoutInfo(photo(1)))).not.toContain("Exif");
    const b = await file(p(t("x")), { "word/media/a.jpg": jpg }, `<Relationship Id="i1" Type="${REL}/image" Target="media/a.jpg"/>`);
    expect((await wordFacts(b)).photos).toEqual({ count: 1, places: 1, cameras: ["Fone 9"] });
    const out = await JSZip.loadAsync((await cleanWord(b, ALL)).bytes);
    expect([...(await out.file("word/media/a.jpg")!.async("uint8array"))]).toEqual([...clean]);
  });
});
