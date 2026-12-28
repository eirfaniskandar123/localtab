import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { wordLines } from "./compare";
import { failedAt, mergeWord } from "./merge";
import { readWord } from "./read";
import { docx, head, item, para, part, picture, table } from "./test-docx";

const OWN = { look: "own", start: "page" } as const;
const FIRST = { look: "first", start: "page" } as const;
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.";
const open = async (bytes: Uint8Array) => {
  const zip = await JSZip.loadAsync(bytes);
  const read = (p: string) => zip.file(p)?.async("string") ?? Promise.resolve("");
  return { names: Object.keys(zip.files), read, body: await read("word/document.xml"), rels: await read("word/_rels/document.xml.rels") };
};
const said = async (bytes: Uint8Array) => wordLines(await readWord(bytes), false).map((l) => l.text);
const styles = (font: string, size: number) =>
  part(
    "styles",
    `<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}"/><w:sz w:val="${size}"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:rPr><w:b/></w:rPr></w:style>`,
  );

describe("merging Word files", () => {
  it("puts the text of all the files in order, tables and pictures too", async () => {
    const files = [await docx(head("One") + para("First file.")), await docx(table([["Kopi", "RM 3"]])), await docx(para("Third file.") + picture())];
    const { bytes, contents } = await mergeWord(files, OWN);
    expect(await said(bytes)).toEqual((await Promise.all(files.map(said))).flat());
    expect(contents).toBe(false);
    const { names, body, rels } = await open(bytes);
    expect(names.filter((n) => /^word\/media\/./.test(n))).toHaveLength(2);
    const id = /r:embed="([^"]+)"/.exec(body)![1];
    expect(rels).toMatch(new RegExp(`Id="${id}"[^>]*media/|media/[^>]*Id="${id}"`));
    // One section for each file. Each of the later two starts on a new page.
    expect(body.match(/<w:sectPr/g)).toHaveLength(3);
    expect(body.match(/w:val="nextPage"/g)).toHaveLength(2);
    expect((await open((await mergeWord(files, { look: "own", start: "flow" })).bytes)).body).not.toContain("nextPage");
  });

  it("starts a numbered list again in the next file", async () => {
    const { bytes } = await mergeWord([await docx(item("a") + item("b")), await docx(item("c"))], OWN);
    const { body, read } = await open(bytes);
    const ids = [...body.matchAll(/<w:numId w:val="(\d+)"/g)].map((m) => m[1]);
    expect(ids[0]).toBe(ids[1]);
    expect(ids[2]).not.toBe(ids[0]);
    const numbers = await read("word/numbering.xml");
    expect(numbers).toContain(`w:numId="${ids[2]}"`);
    // Word wants every list kind before the first list.
    expect(numbers.lastIndexOf("<w:abstractNum ")).toBeLessThan(numbers.indexOf("<w:num "));
  });

  it("keeps the fonts of each file, or gives all those of the first", async () => {
    const make = (font: string, size: number, text: string) => docx(head(text) + para("Text."), { extra: { "word/styles.xml": styles(font, size) } });
    const files = [await make("Arial", 22, "One"), await make("Georgia", 28, "Two")];
    const own = await open((await mergeWord(files, OWN)).bytes);
    const look = await own.read("word/styles.xml");
    expect(look).toContain("Georgia");
    expect(look).toContain('w:val="heading 1 (2)"');
    expect(own.body).toContain('<w:pStyle w:val="Heading1_2"');
    expect(own.body).toContain('<w:pStyle w:val="Normal_2"');
    const first = await open((await mergeWord(files, FIRST)).bytes);
    expect(await first.read("word/styles.xml")).not.toContain("Georgia");
    expect(first.body).not.toMatch(/Heading1_2|Normal_2/);
  });

  it("gives notes and places to jump to their own numbers and names", async () => {
    const note = (text: string) =>
      docx(`<w:p><w:bookmarkStart w:id="0" w:name="Spot"/><w:r><w:t>${text}</w:t></w:r><w:bookmarkEnd w:id="0"/><w:r><w:footnoteReference w:id="1"/></w:r></w:p><w:p><w:hyperlink w:anchor="Spot"><w:r><w:t>Go</w:t></w:r></w:hyperlink></w:p>`, {
        extra: { "word/footnotes.xml": part("footnotes", `<w:footnote w:type="separator" w:id="-1"><w:p/></w:footnote><w:footnote w:id="1">${para(`Note ${text}`)}</w:footnote>`) },
        rels: { rId5: ["footnotes", "footnotes.xml"] },
        types: `<Override PartName="/word/footnotes.xml" ContentType="${TYPE}footnotes+xml"/>`,
      });
    const { body, read } = await open((await mergeWord([await note("A"), await note("B")], OWN)).bytes);
    expect([...body.matchAll(/footnoteReference w:id="(\d+)"/g)].map((m) => m[1])).toEqual(["1", "2"]);
    expect(await read("word/footnotes.xml")).toMatch(/w:id="2"[^]*Note B/);
    const [a, b] = [...body.matchAll(/bookmarkStart[^>]*w:name="([^"]+)"/g)].map((m) => m[1]);
    expect(b).not.toBe(a);
    expect([...body.matchAll(/w:anchor="([^"]+)"/g)].map((m) => m[1])).toEqual([a, b]);
  });

  it("doesn’t show the header of the first file on the pages of the next", async () => {
    const sect = '<w:sectPr><w:headerReference w:type="default" r:id="rId5"/><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>';
    const one = await docx(para("A") + sect, { extra: { "word/header1.xml": part("hdr", para("Head A")) }, rels: { rId5: ["header", "header1.xml"] }, types: `<Override PartName="/word/header1.xml" ContentType="${TYPE}header+xml"/>` });
    const { body, rels, read } = await open((await mergeWord([one, await docx(para("B"))], OWN)).bytes);
    const ids = [...body.matchAll(/headerReference [^>]*r:id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(2);
    const file = (id: string) => /Target="([^"]+)"/.exec(rels.match(/<Relationship [^>]+>/g)!.find((r) => r.includes(`Id="${id}"`))!)![1].replace(/^\/?(word\/)?/, "word/");
    expect(await read(file(ids[0]))).toContain("Head A");
    expect(await read(file(ids[1]))).not.toContain("Head A");
  });

  it("is a normal .docx when the first file is a template or has macros", async () => {
    const zip = await JSZip.loadAsync(await docx(para("A")));
    const types = await zip.file("[Content_Types].xml")!.async("string");
    zip.file("[Content_Types].xml", types.replace(`${TYPE}document.main+xml`, "application/vnd.ms-word.document.macroEnabled.main+xml").replace("</Types>", '<Default Extension="bin" ContentType="application/vnd.ms-office.vbaProject"/></Types>'));
    zip.file("word/vbaProject.bin", new Uint8Array([1, 2, 3]));
    const rels = await zip.file("word/_rels/document.xml.rels")!.async("string");
    zip.file("word/_rels/document.xml.rels", rels.replace("</Relationships>", `<Relationship Id="rId7" Type="${REL.replace("schemas.openxmlformats.org/officeDocument", "schemas.microsoft.com/office")}/vbaProject" Target="vbaProject.bin"/></Relationships>`));
    const { names, read, rels: after } = await open((await mergeWord([await zip.generateAsync({ type: "uint8array" }), await docx(para("B"))], OWN)).bytes);
    expect(await read("[Content_Types].xml")).toContain(`${TYPE}document.main+xml`);
    expect(await read("[Content_Types].xml")).not.toContain("macroEnabled");
    expect(names.join()).not.toContain("vbaProject");
    expect(after).not.toContain("vbaProject");
  });

  it("doesn’t name one setting twice when an older file calls it ve:", async () => {
    const MC = "http://schemas.openxmlformats.org/markup-compatibility/2006";
    const make = async (p: string, skip: string) => {
      const zip = await JSZip.loadAsync(await docx(para(p)));
      const doc = await zip.file("word/document.xml")!.async("string");
      zip.file("word/document.xml", doc.replace("<w:document ", `<w:document xmlns:${p}="${MC}" xmlns:${skip}="urn:${skip}" ${p}:Ignorable="${skip}" `));
      return zip.generateAsync({ type: "uint8array" });
    };
    const { body } = await open((await mergeWord([await make("ve", "mv"), await make("mc", "w14")], OWN)).bytes);
    expect(body.match(/\w+:Ignorable="[^"]*"/g)).toEqual(['ve:Ignorable="mv w14"']);
  });

  it("leaves out picture controls when the first file is an old one, and keeps the picture", async () => {
    const control = `<w:sdt><w:sdtPr><w:id w:val="5"/><w:picture/></w:sdtPr><w:sdtContent>${picture()}</w:sdtContent></w:sdt>`;
    const set = (mode: string) => ({
      extra: { "word/settings.xml": part("settings", `<w:compat>${mode}</w:compat>`) },
      rels: { rId5: ["settings", "settings.xml"] as [string, string] },
      types: `<Override PartName="/word/settings.xml" ContentType="${TYPE}settings+xml"/>`,
    });
    const now = '<w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/>';
    const bodies = await Promise.all(["", now].map(async (m) => (await open((await mergeWord([await docx(para("A"), set(m)), await docx(control)], OWN)).bytes)).body));
    expect(bodies.map((b) => b.includes("<w:picture/>"))).toEqual([false, true]);
    expect(bodies.every((b) => b.includes("<a:blip"))).toBe(true);
  });

  it("names the newer kinds of tags that a style uses", async () => {
    const newer = styles("Arial", 22).replace("<w:styles ", '<w:styles xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" ').replace("<w:b/>", '<w:b/><w14:ligatures w14:val="standard"/>');
    const { read } = await open((await mergeWord([await docx(para("A")), await docx(head("B"), { extra: { "word/styles.xml": newer } })], OWN)).bytes);
    const look = await read("word/styles.xml");
    expect(look).toContain("<w14:ligatures");
    expect(look).toMatch(/<w:styles [^>]*xmlns:w14=/);
  });

  it("keeps the text size of a file that doesn’t say which style is the usual one", async () => {
    const plain = styles("Arial", 20).replace(' w:default="1"', "").replace('<w:name w:val="Normal"/>', '<w:name w:val="Normal"/><w:rPr><w:sz w:val="26"/></w:rPr>');
    const { read } = await open((await mergeWord([await docx(para("A")), await docx(para("B"), { extra: { "word/styles.xml": plain } })], OWN)).bytes);
    const all = (await read("word/styles.xml")).match(/<w:style [^]*?<\/w:style>/g)!.filter((s) => s.includes('w:styleId="Normal_2"'));
    expect(all).toHaveLength(1);
    expect(all[0]).toContain('<w:sz w:val="26"/>');
  });

  it("gives new names again when a merged file is merged once more", async () => {
    const make = (font: string) =>
      docx(`<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:bookmarkStart w:id="0" w:name="_Toc1"/><w:r><w:t>${font}</w:t></w:r><w:bookmarkEnd w:id="0"/></w:p><w:p><w:hyperlink w:anchor="_Toc1"><w:r><w:t>Go</w:t></w:r></w:hyperlink></w:p>`, { extra: { "word/styles.xml": styles(font, 22) } });
    for (const o of [OWN, FIRST]) {
      const ab = (await mergeWord([await make("Arial"), await make("Georgia")], o)).bytes;
      for (const files of [[ab, await make("Verdana")], [await make("Verdana"), ab], [ab, ab]]) {
        const { body, read } = await open((await mergeWord(files, o)).bytes);
        const look = await read("word/styles.xml");
        const all = (re: RegExp, s: string) => [...s.matchAll(re)].map((m) => m[1].toLowerCase());
        for (const list of [all(/w:styleId="([^"]+)"/g, look), all(/<w:name w:val="([^"]+)"/g, look), all(/bookmarkStart[^>]*w:name="([^"]+)"/g, body)]) expect(new Set(list).size).toBe(list.length);
        expect(all(/w:anchor="([^"]+)"/g, body)).toEqual(all(/bookmarkStart[^>]*w:name="([^"]+)"/g, body));
        const ids = new Set(all(/w:styleId="([^"]+)"/g, look));
        expect(all(/<w:pStyle w:val="([^"]+)"/g, body).every((s) => ids.has(s))).toBe(true);
      }
    }
  });

  it("points fields to the new names, and lets a contents list find all headings", async () => {
    const field = (code: string) => `<w:p><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve">${code}</w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>`;
    const make = (font: string) => docx(head("A") + field(' TOC \\o "1-3" \\t "heading 1,1" ') + field(' STYLEREF "Heading 1" \\n ') + field(" STYLEREF 1 "), { extra: { "word/styles.xml": styles(font, 22) } });
    const files = [await make("Arial"), await make("Georgia")];
    const codes = async (o: typeof OWN | typeof FIRST) => [...(await open((await mergeWord(files, o)).bytes)).body.matchAll(/<w:instrText[^>]*>([^<]*)/g)].map((m) => m[1].replace(/&quot;/g, '"').trim());
    const [toc, named, level] = ['TOC \\o "1-3" \\t "heading 1,1"', 'STYLEREF "Heading 1" \\n', "STYLEREF 1"];
    expect(await codes(OWN)).toEqual(['TOC \\u \\o "1-3" \\t "heading 1,1"', named, level, 'TOC \\u \\o "1-3" \\t "heading 1 (2),1"', 'STYLEREF "heading 1 (2)" \\n', 'STYLEREF "heading 1 (2)"']);
    expect(await codes(FIRST)).toEqual([toc, named, level, toc, named, level]);
  });

  it("says when the first file is locked, as the merged file then is too", async () => {
    const locked = await docx(para("A"), {
      extra: { "word/settings.xml": part("settings", '<w:documentProtection w:edit="forms" w:enforcement="1"/>') },
      rels: { rId5: ["settings", "settings.xml"] },
      types: `<Override PartName="/word/settings.xml" ContentType="${TYPE}settings+xml"/>`,
    });
    const open = await docx(para("B"));
    expect((await mergeWord([locked, open], OWN)).locked).toBe(true);
    expect((await mergeWord([open, locked], OWN)).locked).toBe(false);
  });

  it("says which file can’t be joined, and when there’s a table of contents", async () => {
    const good = await docx(para("A"));
    const bad = await mergeWord([good, new Uint8Array([1, 2, 3])], OWN).catch((e: unknown) => e);
    expect(failedAt(bad)).toBe(1);
    const toc = await docx('<w:p><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> TOC \\o "1-3" </w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>');
    expect((await mergeWord([good, toc], OWN)).contents).toBe(true);
  });
});
