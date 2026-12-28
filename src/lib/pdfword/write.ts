/** Writes the document as a .docx: styles for text and headings, real lists, tables, headers and footers. */
import JSZip from "jszip";
import type { FDoc, FSection } from "./flow";
import type { FBlock, FItem, FPara, FTable, Look } from "./paras";
import type { PictureItem } from "./blocks";
import type { Side } from "./tables";

export interface Drawn {
  bytes: Uint8Array;
  ext: "png" | "jpeg";
}
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "");
const tw = (pt: number) => Math.round(pt * 20);
const emu = (pt: number) => Math.round(pt * 12700);
const CJK = /[\u2e80-\u9fff\uac00-\ud7ff\uf900-\ufaff\uff00-\uffef]/;
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;

interface Style {
  id: string;
  name: string;
  look: Look;
  align: FPara["align"];
  line: number;
  before: number;
  after: number;
}

export async function writeDocx(d: FDoc, draw: (p: PictureItem) => Promise<Drawn | null>, o: { title?: string } = {}): Promise<Uint8Array> {
  const zip = new JSZip();
  const media: { name: string; ext: string; bytes: Uint8Array }[] = [];
  const parts: { name: string; type: string; xml: string }[] = [];
  let ids = 1;
  const all: FPara[] = [];
  const collect = (blocks: FBlock[]) => {
    for (const b of blocks) if (b.t === "p") all.push(b); else for (const r of b.rows) for (const c of r.cells) collect(c.blocks);
  };
  for (const s of d.sections) collect(s.blocks);

  // The look of each kind of text goes into a style; paragraphs only say what differs.
  const mode = <T,>(list: T[], key: (t: T) => string, weight: (t: T) => number = () => 1): T | undefined => {
    const m = new Map<string, { t: T; n: number }>();
    for (const t of list) { const k = key(t); const e = m.get(k); if (e) e.n += weight(t); else m.set(k, { t, n: weight(t) }); }
    return [...m.values()].toSorted((a, b) => b.n - a.n)[0]?.t;
  };
  const plain = all.filter((p) => !p.heading && !p.title && p.lines.length && Math.abs(p.size - d.body.look.size) < 0.6);
  const r5 = (n: number) => Math.round(n * 2) / 2;
  const normal: Style = {
    id: "Normal", name: "Normal", look: d.body.look, align: "left",
    line: mode(plain, (p) => p.line.toFixed(2), (p) => p.lines.length)?.line ?? 1, before: 0,
    after: r5(mode(plain.filter((p) => !p.list), (p) => String(r5(p.after)))?.after ?? 0),
  };
  const styles = new Map<string, Style>();
  const styleFor = (kind: string, name: string, list: FPara[]) => {
    if (!list.length) return;
    const look = mode(list, (p) => JSON.stringify(mainLook(p)), (p) => p.chars);
    styles.set(kind, { id: kind, name, look: look ? mainLook(look) : d.body.look, align: mode(list, (p) => p.align)?.align ?? "left", line: mode(list, (p) => p.line.toFixed(2))?.line ?? 1, before: r5(mode(list, (p) => String(r5(p.before)))?.before ?? 0), after: r5(mode(list, (p) => String(r5(p.after)))?.after ?? 0) });
  };
  styleFor("Title", "Title", all.filter((p) => p.title));
  for (let k = 1; k <= 6; k++) styleFor(`Heading${k}`, `heading ${k}`, all.filter((p) => p.heading === k));

  const run = (inner: string, look: Look, base: Look, text = "") => `<w:r>${runProps(look, base, text)}${inner}</w:r>`;
  const words = (t: string) => `<w:t xml:space="preserve">${esc(t)}</w:t>`;

  interface Part { rels: { type: string; target: string; ext?: boolean }[] }
  const relOf = (part: Part, type: string, target: string, ext = false) => {
    let i = part.rels.findIndex((r) => r.type === type && r.target === target);
    if (i < 0) i = part.rels.push({ type, target, ext }) - 1;
    return `rId${i + 100}`;
  };

  async function pictureXml(i: Extract<FItem, { t: "picture" }>, part: Part, small = ""): Promise<string> {
    const p = await draw(i.pic);
    if (!p) return "";
    const name = `image${media.length + 1}.${p.ext}`;
    media.push({ name, ext: p.ext, bytes: p.bytes });
    const rel = relOf(part, "image", `media/${name}`);
    const id = ids++;
    const [cx, cy] = [Math.max(1, emu(i.w)), Math.max(1, emu(i.h))];
    const graphic = `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rel}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>`;
    const doc = `<wp:docPr id="${id}" name="Picture ${id}"${i.pic.alt ? ` descr="${esc(i.pic.alt.slice(0, 400))}"` : ""}/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>`;
    if (!i.at) return `<w:r>${small}<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/>${doc}${graphic}</wp:inline></w:drawing></w:r>`;
    return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="${i.at.behind ? 0 : 114300}" distR="${i.at.behind ? 0 : 114300}" simplePos="0" relativeHeight="${id}" behindDoc="${i.at.behind ? 1 : 0}" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${emu(i.at.x)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${emu(i.at.y)}</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/>${i.at.behind ? "<wp:wrapNone/>" : '<wp:wrapSquare wrapText="bothSides"/>'}${doc}${graphic}</wp:anchor></w:drawing></w:r>`;
  }

  async function paraXml(p: FPara, part: Part, sect = "", where: "body" | "cell" | "edge" = "body"): Promise<string> {
    const st = p.title ? styles.get("Title")! : p.heading ? styles.get(`Heading${p.heading}`)! : normal;
    const pr: string[] = [];
    if (st !== normal) pr.push(`<w:pStyle w:val="${st.id}"/>`);
    else if (where === "edge") void 0;
    if (p.keepNext && !p.heading && !p.title) pr.push("<w:keepNext/>");
    if (p.newPage) pr.push("<w:pageBreakBefore/>");
    if (p.noWidow) pr.push('<w:widowControl w:val="0"/>');
    if (p.list) pr.push(`<w:numPr><w:ilvl w:val="${p.list.level}"/><w:numId w:val="${p.list.num + 1}"/></w:numPr>`);
    if (p.rule) pr.push(`<w:pBdr>${p.rule.top ? border("top", p.rule.top, Math.round(Math.min(31, p.ruleGap?.top ?? 1))) : ""}${p.rule.bottom ? border("bottom", p.rule.bottom, Math.round(Math.min(31, p.ruleGap?.bottom ?? 1))) : ""}</w:pBdr>`);
    if (p.back) pr.push(`<w:shd w:val="clear" w:color="auto" w:fill="${p.back}"/>`);
    if (p.tabs.length) pr.push(`<w:tabs>${p.tabs.toSorted((a, b) => a.at - b.at).map((t) => `<w:tab w:val="${t.kind}"${t.leader ? ` w:leader="${t.leader}"` : ""} w:pos="${tw(t.at)}"/>`).join("")}</w:tabs>`);
    const text = p.items.map((i) => (i.t === "text" ? i.text : "")).join("");
    const rtl = (text.match(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g)?.length ?? 0) > text.length * 0.35;
    if (rtl) pr.push("<w:bidi/>");
    const sp: string[] = [];
    const before = r5(p.before);
    const after = r5(p.after);
    if (before !== st.before) sp.push(`w:before="${tw(before)}"`);
    if (after !== st.after) sp.push(`w:after="${tw(after)}"`);
    if (p.line.toFixed(2) !== st.line.toFixed(2)) sp.push(lineAttr(p.line));
    if (sp.length) pr.push(`<w:spacing ${sp.join(" ")}/>`);
    const lv = p.list && d.lists[d.nums[p.list.num].list].levels[p.list.level];
    const ind: string[] = [];
    const first = p.label && p.list ? p.label.x - p.x0 - p.left : p.first;
    if (lv ? Math.abs(lv.left - p.left) > 1 || Math.abs(lv.first - first) > 1 : p.left || first) {
      ind.push(`w:left="${tw(p.left)}"`);
      ind.push(first < 0 ? `w:hanging="${tw(-first)}"` : `w:firstLine="${tw(first)}"`);
    }
    if (Math.abs(p.right) > 1) ind.push(`w:right="${tw(p.right)}"`);
    if (ind.length) pr.push(`<w:ind ${ind.join(" ")}/>`);
    const align = rtl && p.align === "right" ? "left" : p.align;
    if (align !== st.align) pr.push(`<w:jc w:val="${align === "justify" ? "both" : align}"/>`);
    // A picture on a line of its own takes its own height, without room for letters under it.
    const small = p.items.some((i) => i.t === "picture" && !i.at) && p.items.every((i) => i.t === "picture" || i.t === "tab") ? '<w:rPr><w:sz w:val="2"/></w:rPr>' : "";
    const mark = small || (p.items.length ? "" : runProps(p.look, st.look, ""));
    let out = `<w:p>${pr.length || mark || sect ? `<w:pPr>${pr.join("")}${mark}${sect}</w:pPr>` : ""}`;
    if (p.newColumn) {
      if (p.list) out = `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr><w:r><w:br w:type="column"/></w:r></w:p>${out}`;
      else out += '<w:r><w:br w:type="column"/></w:r>';
    }
    let link: string | undefined;
    for (const i of p.items) {
      const to = i.t === "text" ? i.look.link : undefined;
      if (to !== link) {
        if (link) out += "</w:hyperlink>";
        if (to) out += `<w:hyperlink r:id="${relOf(part, "hyperlink", to, true)}">`;
        link = to;
      }
      if (i.t === "text") out += i.text ? run(words(i.text), i.look, st.look, i.text) : "";
      else if (i.t === "tab") out += small ? `<w:r>${small}<w:tab/></w:r>` : run("<w:tab/>", i.look, st.look);
      else if (i.t === "break") out += run("<w:br/>", i.look, st.look);
      else if (i.t === "page" || i.t === "pages") out += `<w:fldSimple w:instr=" ${i.t === "page" ? "PAGE" : "NUMPAGES"} ">${run("<w:t>1</w:t>", i.look, st.look)}</w:fldSimple>`;
      else if (i.t === "note") out += `${noteMark(i.id, i.look, st.look, "Reference")}`;
      else if (i.t === "picture") out += await pictureXml(i, part, small);
    }
    if (link) out += "</w:hyperlink>";
    return out + "</w:p>";
  }

  function noteMark(id: number, look: Look, base: Look, kind: "Reference" | "Ref"): string {
    const own = d.notes.get(id)?.mark;
    const props = runProps({ ...look, vert: "super", underline: undefined, link: undefined }, base, "");
    if (kind === "Reference") return `<w:r>${props}<w:footnoteReference${own ? ' w:customMarkFollows="1"' : ""} w:id="${id}"/>${own ? words(own) : ""}</w:r>`;
    return `<w:r>${props}${own ? words(own) : "<w:footnoteRef/>"}</w:r><w:r>${runProps(look, base, "")}${words(" ")}</w:r>`;
  }

  async function tableXml(t: FTable, part: Part): Promise<string> {
    const grid = t.xs.slice(1).map((x, i) => Math.max(20, tw(x) - tw(t.xs[i])));
    const total = grid.reduce((a, b) => a + b, 0);
    let out = `<w:tbl><w:tblPr><w:tblW w:w="${total}" w:type="dxa"/>${Math.abs(t.left) > 0.4 ? `<w:tblInd w:w="${tw(t.left)}" w:type="dxa"/>` : '<w:tblInd w:w="0" w:type="dxa"/>'}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="${tw(t.pad)}" w:type="dxa"/><w:right w:w="${tw(Math.min(t.pad, 5.4))}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${grid.map((w) => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>`;
    /** Cells that reach down into rows below. */
    const down = new Map<number, { left: number; cell: FTable["rows"][number]["cells"][number] }>();
    for (const r of t.rows) {
      const cells: string[] = [];
      let c = 0;
      const width = (col: number, cols: number) => grid.slice(col, col + cols).reduce((a, b) => a + b, 0);
      while (c < grid.length) {
        const d2 = down.get(c);
        const cell = r.cells.find((q) => q.col === c);
        if (d2 && d2.left > 0) {
          cells.push(`<w:tc><w:tcPr><w:tcW w:w="${width(c, d2.cell.cols)}" w:type="dxa"/>${d2.cell.cols > 1 ? `<w:gridSpan w:val="${d2.cell.cols}"/>` : ""}<w:vMerge/>${cellSides(d2.cell)}</w:tcPr><w:p/></w:tc>`);
          d2.left--;
          c += d2.cell.cols;
        } else if (cell) {
          if (cell.rows > 1) down.set(c, { left: cell.rows - 1, cell });
          let inner = "";
          for (const b of cell.blocks) inner += b.t === "p" ? await paraXml(b, part, "", "cell") : await tableXml(b, part);
          if (!cell.blocks.length || cell.blocks.at(-1)!.t === "table") inner += emptyPara(normal, r.h);
          cells.push(`<w:tc><w:tcPr><w:tcW w:w="${width(c, cell.cols)}" w:type="dxa"/>${cell.cols > 1 ? `<w:gridSpan w:val="${cell.cols}"/>` : ""}${cell.rows > 1 ? '<w:vMerge w:val="restart"/>' : ""}${cellSides(cell)}${cell.turn ? `<w:textDirection w:val="${cell.turn === "up" ? "btLr" : "tbRl"}"/>` : ""}${cell.valign ? `<w:vAlign w:val="${cell.valign}"/>` : ""}</w:tcPr>${inner}</w:tc>`);
          c += cell.cols;
        } else {
          cells.push(`<w:tc><w:tcPr><w:tcW w:w="${grid[c]}" w:type="dxa"/></w:tcPr>${emptyPara(normal, r.h)}</w:tc>`);
          c++;
        }
      }
      // Word adds a thick line to the height of its row.
      const thick = Math.max(0, ...r.cells.map((q) => (q.top?.w ?? 0) - 1));
      out += `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${tw(Math.max(2, r.h - thick))}" w:hRule="${r.exact ? "exact" : "atLeast"}"/>${r.header ? "<w:tblHeader/>" : ""}</w:trPr>${cells.join("")}</w:tr>`;
    }
    return out + "</w:tbl>";
  }

  async function blocksXml(blocks: FBlock[], part: Part, sect: string, where: "body" | "edge"): Promise<string> {
    let out = "";
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const last = i === blocks.length - 1;
      if (b.t === "p") out += await paraXml(b, part, last ? sect : "", where);
      else {
        if (b.newPage) out += '<w:p><w:pPr><w:pageBreakBefore/><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>';
        out += await tableXml(b, part);
        const next = blocks[i + 1];
        if (last || next?.t === "table") out += `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>${last ? sect : ""}</w:pPr></w:p>`;
      }
    }
    if (!blocks.length) out += `<w:p>${sect ? `<w:pPr>${sect}</w:pPr>` : ""}</w:p>`;
    return out;
  }

  // Sections, with their headers and footers.
  const main: Part = { rels: [] };
  const relsOf = new Map<string, Part>([["document", main]]);
  let body = "";
  for (const [k, s] of d.sections.entries()) {
    let refs = "";
    const edge = async (kind: "header" | "footer") => {
      for (const [type, blocks] of [["even", s[kind].even], ["default", s[kind].default], ["first", s[kind].first]] as const) {
        const need = type === "default" || (type === "first" ? s.titlePage : d.evenOdd);
        if (!need || (k > 0 && !blocks && type !== "default" && !s.titlePage)) continue;
        if (!blocks && !d.sections.some((q) => q[kind].default || q[kind].first || q[kind].even)) continue;
        const name = `${kind}${parts.length + 1}`;
        const part: Part = { rels: [] };
        const tag = kind === "header" ? "hdr" : "ftr";
        const xml = `${HEAD}<w:${tag} ${W}>${blocks?.length ? await blocksXml(blocks, part, "", "edge") : "<w:p/>"}</w:${tag}>`;
        parts.push({ name, type: kind, xml });
        relsOf.set(name, part);
        refs += `<w:${kind}Reference w:type="${type}" r:id="${relOf(main, kind, `${name}.xml`)}"/>`;
      }
    };
    await edge("header");
    await edge("footer");
    const sect = `<w:sectPr>${refs}${sectProps(s)}</w:sectPr>`;
    const last = k === d.sections.length - 1;
    // The way a section starts is written with the section itself.
    body += await blocksXml(s.blocks, main, last ? "" : sect, "body");
    if (last) body += sect;
  }

  const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  main.rels.push({ type: "styles", target: "styles.xml" }, { type: "settings", target: "settings.xml" }, { type: "fontTable", target: "fontTable.xml" });
  if (d.nums.length) main.rels.push({ type: "numbering", target: "numbering.xml" });
  if (d.notes.size) {
    main.rels.push({ type: "footnotes", target: "footnotes.xml" });
    const part: Part = { rels: [] };
    let x = '<w:footnote w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:footnote><w:footnote w:type="continuationSeparator" w:id="0"><w:p><w:r><w:continuationSeparator/></w:r></w:p></w:footnote>';
    for (const [id, { paras: ps }] of d.notes) {
      let inner = "";
      for (const [i, p] of ps.entries()) {
        const xml = await paraXml(p, part);
        inner += i ? xml : xml.replace(/^(<w:p>(?:<w:pPr>[\s\S]*?<\/w:pPr>)?)/, (m) => m + noteMark(id, p.look, normal.look, "Ref"));
      }
      x += `<w:footnote w:id="${id}">${inner}</w:footnote>`;
    }
    zip.file("word/footnotes.xml", `${HEAD}<w:footnotes ${W}>${x}</w:footnotes>`);
    relsOf.set("footnotes", part);
  }
  zip.file("word/document.xml", `${HEAD}<w:document ${W}><w:body>${body}</w:body></w:document>`);
  for (const p of parts) zip.file(`word/${p.name}.xml`, p.xml);
  for (const [name, part] of relsOf)
    if (part.rels.length || name === "document") zip.file(`word/_rels/${name}.xml.rels`, `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${part.rels.map((r, i) => `<Relationship Id="rId${i + 100}" Type="${REL}/${r.type}" Target="${esc(r.target)}"${r.ext ? ' TargetMode="External"' : ""}/>`).join("")}</Relationships>`);
  for (const m of media) zip.file(`word/media/${m.name}`, m.bytes);

  const styleXml = (s: Style, base: Look, extra: string) => `<w:style w:type="paragraph"${s.id === "Normal" ? ' w:default="1"' : ""} w:styleId="${s.id}"><w:name w:val="${s.name}"/>${s.id === "Normal" ? "" : '<w:basedOn w:val="Normal"/><w:next w:val="Normal"/>'}<w:qFormat/><w:pPr>${s.id === "Normal" ? "" : "<w:keepNext/><w:suppressAutoHyphens/>"}<w:spacing w:before="${tw(s.before)}" w:after="${tw(s.after)}" ${lineAttr(s.line)}/>${s.align !== "left" ? `<w:jc w:val="${s.align === "justify" ? "both" : s.align}"/>` : ""}${extra}</w:pPr>${s.id === "Normal" ? "" : runProps(s.look, base, "")}</w:style>`;
  const b = normal.look;
  zip.file(
    "word/styles.xml",
    `${HEAD}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr>${fontXml(b.font.family)}${b.color !== "000000" ? `<w:color w:val="${b.color}"/>` : ""}${b.font.scale ? `<w:w w:val="${b.font.scale}"/>` : ""}<w:sz w:val="${b.size * 2}"/><w:szCs w:val="${b.size * 2}"/><w:lang w:val="en-US" w:eastAsia="zh-CN" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults>${styleXml(normal, b, "")}${[...styles.values()].map((s) => styleXml(s, b, s.id === "Title" ? "" : `<w:outlineLvl w:val="${Number(s.id.slice(-1)) - 1}"/>`)).join("")}<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`,
  );
  zip.file("word/settings.xml", `${HEAD}<w:settings ${W}><w:defaultTabStop w:val="720"/>${d.hyphens ? "<w:autoHyphenation/>" : ""}${d.evenOdd ? "<w:evenAndOddHeaders/>" : ""}<w:characterSpacingControl w:val="doNotCompress"/>${d.notes.size ? `<w:footnotePr>${d.noteStart > 1 ? `<w:numStart w:val="${d.noteStart}"/>` : ""}${d.noteEachPage ? '<w:numRestart w:val="eachPage"/>' : ""}<w:footnote w:id="-1"/><w:footnote w:id="0"/></w:footnotePr>` : ""}<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`);
  const fonts = new Set([b.font.family]);
  for (const p of [...all, ...[...d.notes.values()].flatMap((n) => n.paras)]) for (const i of p.items) if (i.t === "text") fonts.add(i.look.font.family);
  zip.file("word/fontTable.xml", `${HEAD}<w:fonts ${W}>${[...fonts].map((f) => `<w:font w:name="${esc(f)}"/>`).join("")}</w:fonts>`);
  if (d.nums.length)
    zip.file(
      "word/numbering.xml",
      `${HEAD}<w:numbering ${W}>${d.lists
        .map(
          (l, i) =>
            `<w:abstractNum w:abstractNumId="${i}"><w:multiLevelType w:val="hybridMultilevel"/>${l.levels
              .map((v, k) => `<w:lvl w:ilvl="${k}"><w:start w:val="${Math.max(0, v.start)}"/><w:numFmt w:val="${v.format}"/>${v.flush ? '<w:suff w:val="space"/>' : ""}<w:lvlText w:val="${esc(v.text)}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${tw(v.left)}" ${v.first < 0 ? `w:hanging="${tw(-v.first)}"` : `w:firstLine="${tw(v.first)}"`}/></w:pPr>${v.font ? `<w:rPr><w:rFonts w:ascii="${v.font}" w:hAnsi="${v.font}" w:cs="${v.font}" w:hint="default"/>${v.look && v.look.color !== b.color ? `<w:color w:val="${v.look.color}"/>` : ""}</w:rPr>` : v.look ? runProps({ ...v.look, underline: undefined, link: undefined, back: undefined }, b, "") : ""}</w:lvl>`)
              .join("")}</w:abstractNum>`,
        )
        .join("")}${d.nums.map((n, i) => `<w:num w:numId="${i + 1}"><w:abstractNumId w:val="${n.list}"/>${[...n.starts].toSorted((p, q) => p[0] - q[0]).map(([k, v]) => `<w:lvlOverride w:ilvl="${k}"><w:startOverride w:val="${v}"/></w:lvlOverride>`).join("")}</w:num>`).join("")}</w:numbering>`,
    );
  zip.file("docProps/core.xml", `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">${o.title ? `<dc:title>${esc(o.title)}</dc:title>` : ""}</cp:coreProperties>`);
  zip.file("_rels/.rels", `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
  const M = "application/vnd.openxmlformats-officedocument.wordprocessingml";
  zip.file(
    "[Content_Types].xml",
    `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="${M}.document.main+xml"/>${["styles", "settings", "fontTable", ...(d.nums.length ? ["numbering"] : []), ...(d.notes.size ? ["footnotes"] : [])].map((n) => `<Override PartName="/word/${n}.xml" ContentType="${M}.${n}+xml"/>`).join("")}${parts.map((p) => `<Override PartName="/word/${p.name}.xml" ContentType="${M}.${p.type}+xml"/>`).join("")}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
  );
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}

const mainLook = (p: FPara): Look => {
  const by = new Map<string, { l: Look; n: number }>();
  for (const i of p.items) if (i.t === "text" && !i.look.vert) { const l = { font: i.look.font, size: i.look.size, color: i.look.color }; const k = JSON.stringify(l); const e = by.get(k); if (e) e.n += i.text.length; else by.set(k, { l, n: i.text.length }); }
  return [...by.values()].toSorted((a, b) => b.n - a.n)[0]?.l ?? p.look;
};
const lineAttr = (m: number) => (m > 0 ? `w:line="${Math.round(m * 240)}" w:lineRule="auto"` : `w:line="${tw(-m)}" w:lineRule="exact"`);
const fontXml = (f: string) => `<w:rFonts w:ascii="${esc(f)}" w:hAnsi="${esc(f)}" w:cs="${esc(f)}"/>`;
const emptyPara = (n: Style, h: number) => {
  const size = Math.max(1, Math.min(n.look.size, Math.floor(h * 0.7)));
  return `<w:p><w:pPr>${n.after || n.before ? '<w:spacing w:before="0" w:after="0"/>' : ""}${size !== n.look.size ? `<w:rPr><w:sz w:val="${size * 2}"/></w:rPr>` : ""}</w:pPr></w:p>`;
};

function runProps(l: Look, base: Look, text: string): string {
  const x: string[] = [];
  const font = l.font.symbol && /[\uf000-\uf0ff]/.test(text) ? (/wingdings/i.test(l.font.raw) ? "Wingdings" : /webdings/i.test(l.font.raw) ? "Webdings" : "Symbol") : l.font.family;
  if (font !== base.font.family) x.push(CJK.test(text) ? `<w:rFonts w:ascii="${esc(font)}" w:hAnsi="${esc(font)}" w:cs="${esc(font)}" w:hint="eastAsia"/>` : fontXml(font));
  if (l.font.bold !== base.font.bold) x.push(l.font.bold ? "<w:b/><w:bCs/>" : '<w:b w:val="0"/><w:bCs w:val="0"/>');
  if (l.font.italic !== base.font.italic) x.push(l.font.italic ? "<w:i/><w:iCs/>" : '<w:i w:val="0"/><w:iCs w:val="0"/>');
  if (l.strike) x.push("<w:strike/>");
  if (l.color !== base.color) x.push(`<w:color w:val="${l.color}"/>`);
  if ((l.font.scale ?? 100) !== (base.font.scale ?? 100)) x.push(`<w:w w:val="${l.font.scale ?? 100}"/>`);
  const size = l.vert ? Math.max(l.size, Math.round((l.size / 0.65) * 2) / 2) : l.size;
  if (size !== base.size) x.push(`<w:sz w:val="${Math.round(size * 2)}"/><w:szCs w:val="${Math.round(size * 2)}"/>`);
  if (l.underline) x.push('<w:u w:val="single"/>');
  if (l.back) x.push(`<w:shd w:val="clear" w:color="auto" w:fill="${l.back}"/>`);
  if (l.vert) x.push(`<w:vertAlign w:val="${l.vert === "super" ? "superscript" : "subscript"}"/>`);
  if (RTL.test(text)) x.push("<w:rtl/>");
  return x.length ? `<w:rPr>${x.join("")}</w:rPr>` : "";
}
const border = (side: string, s: Side | undefined, space = 0) => (s ? `<w:${side} w:val="single" w:sz="${Math.max(2, Math.min(48, Math.round(s.w * 8)))}" w:space="${space}" w:color="${s.color}"/>` : "");
const cellSides = (c: { top?: Side; left?: Side; bottom?: Side; right?: Side; back?: string }) => {
  const b = `${border("top", c.top)}${border("left", c.left)}${border("bottom", c.bottom)}${border("right", c.right)}`;
  return `${b ? `<w:tcBorders>${b}</w:tcBorders>` : ""}${c.back ? `<w:shd w:val="clear" w:color="auto" w:fill="${c.back}"/>` : ""}`;
};
function sectProps(s: FSection) {
  const [t, r, b, l] = s.margin.map((m) => Math.max(0, tw(m)));
  const even = s.cols.every((c) => Math.abs(c.w - s.cols[0].w) < 4);
  const cols = s.cols.length > 1 ? (even ? `<w:cols w:num="${s.cols.length}" w:space="${tw(s.cols[0].gap)}"/>` : `<w:cols w:num="${s.cols.length}" w:equalWidth="0" w:space="720">${s.cols.map((c) => `<w:col w:w="${tw(c.w)}" w:space="${tw(c.gap)}"/>`).join("")}</w:cols>`) : '<w:cols w:space="720"/>';
  return `<w:type w:val="${s.start}"/><w:pgSz w:w="${tw(s.w)}" w:h="${tw(s.h)}"${s.w > s.h ? ' w:orient="landscape"' : ""}/><w:pgMar w:top="${t}" w:right="${r}" w:bottom="${b}" w:left="${l}" w:header="${tw(s.headerAt)}" w:footer="${tw(s.footerAt)}" w:gutter="0"/>${s.startNumber !== undefined || s.numberFormat ? `<w:pgNumType${s.numberFormat ? ` w:fmt="${s.numberFormat}"` : ""}${s.startNumber !== undefined ? ` w:start="${Math.max(0, s.startNumber)}"` : ""}/>` : ""}${cols}${s.titlePage ? "<w:titlePg/>" : ""}`;
}
