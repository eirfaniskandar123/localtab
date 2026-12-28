/** Taking out what a Word file says about people: names, comments, old text, hidden text and photo details. */
import { type Looks, on, openFile, WordFile } from "./file";
import { photoInfo, withoutInfo } from "./photo-info";
import { attr, child, dropAttr, each, isTag, type Node, root, setAttr, type Tag, tags, words } from "./raw";

export interface CleanOptions {
  /** Names, company, dates and everything else kept about the file. */
  details: boolean;
  comments: boolean;
  /** Accept every tracked change, so the old text goes. */
  changes: boolean;
  hidden: boolean;
  photos: boolean;
}
export interface WordFacts {
  details: { label: string; value: string }[];
  comments: { count: number; by: string[] };
  changes: { count: number; by: string[] };
  /** Pieces of hidden text. */
  hidden: string[];
  photos: { count: number; places: number; cameras: string[] };
  /** Things that stay, and that people should know about. */
  stays: { macros: boolean; /** Excel files, and other files or objects, put inside it. */ sheets: number; objects: number; locked: boolean };
  /** Signed with a digital signature, which can't survive a change. */
  signed: boolean;
}
export interface Cleaned {
  bytes: Uint8Array;
  /** Names that were taken out, but that also stand in the words of the file. */
  names: string[];
  /** The same, but only in the description of a picture. */
  alt: string[];
}

const CHANGE = /^(ins|del|moveFrom|moveTo|cellIns|cellDel|cellMerge|numberingChange|\w+PrChange|\w+PrExChange|tblGridChange)$/;
/** Marks that only say where a change starts or ends. */
const CHANGE_MARK = /^(moveFromRange(Start|End)|moveToRange(Start|End)|customXml(Ins|Del|MoveFrom|MoveTo)Range(Start|End)|cellIns|cellMerge|numberingChange|\w+PrChange|\w+PrExChange|tblGridChange)$/;
/** Names that say nothing about a person. */
const NOBODY = /^(author|user|admin|administrator|microsoft( office)?( user)?|windows( user)?|unknown( author)?|python-docx|apache poi|openpyxl|owner|guest|test)$/i;

const unique = (l: (string | undefined)[]) => [...new Set(l.map((s) => s?.trim()).filter((s): s is string => !!s))];

const DETAILS: [RegExp, string][] = [
  [/(^|:)creator$/, "Author"],
  [/(^|:)lastModifiedBy$/, "Last saved by"],
  [/(^|:)Company$/, "Company"],
  [/(^|:)Manager$/, "Manager"],
  [/(^|:)title$/, "Title"],
  [/(^|:)subject$/, "Subject"],
  [/(^|:)keywords$/, "Keywords"],
  [/(^|:)description$/, "Description"],
  [/(^|:)category$/, "Category"],
  [/(^|:)created$/, "Created"],
  [/(^|:)modified$/, "Last saved"],
  [/(^|:)TotalTime$/, "Minutes of editing"],
];
const INFO = /\/(core-properties|extended-properties|custom-properties|thumbnail)$/;
const SIGNED = /\/digital-signature\/origin$/;
const isInfo = (type: string) => INFO.test(type) || /\/(coreProperties|extendedProperties|customProperties)$/.test(type);

/** What the file says, read before anything is changed. */
export async function wordFacts(bytes: Uint8Array): Promise<WordFacts> {
  const f = await openFile(bytes);
  const details: WordFacts["details"] = [];
  const links = f.links();
  for (const l of links.filter((q) => q.from === "" && isInfo(q.type))) {
    const top = f.top(l.to);
    for (const t of tags(top)) {
      const label = DETAILS.find(([re]) => re.test(t.name))?.[1];
      const value = words(t).trim();
      if (label && value && !(label === "Minutes of editing" && value === "0")) details.push({ label, value: /^(Created|Last saved)$/.test(label) ? value.replace("T", " ").replace(/(:\d\d)?(\.\d+)?Z$/, "") : value });
      if (/(^|:)property$/.test(t.name)) {
        const name = attr(t, "name");
        if (name && value) details.push({ label: name.replace(/^_+/, ""), value });
      }
    }
  }
  const template = links.find((l) => /\/attachedTemplate$/.test(l.type));
  if (template) {
    const target = attr(template.link, "Target") ?? "";
    let path = target;
    try {
      path = decodeURIComponent(target);
    } catch {}
    details.push({ label: "Template", value: path.replace(/^file:\/+/, "") });
  }
  for (const path of localPaths(f)) details.push({ label: "Folder", value: path });
  const makers: string[] = [];
  const talkers: string[] = [];
  let [comments, changes] = [0, 0];
  const hidden: string[] = [];
  let locked = false;
  const looks = f.looks();
  for (const p of f.word) {
    const top = root(p.nodes)!;
    const covered = hiddenIn(top, p.w, looks);
    if (top.name === `${p.w}comments`) {
      for (const c of tags(top, `${p.w}comment`)) {
        comments++;
        talkers.push(attr(c, `${p.w}author`) ?? "");
      }
      continue;
    }
    each(p.nodes, (t) => {
      if (!t.name.startsWith(p.w)) return;
      const n = t.name.slice(p.w.length);
      if (CHANGE.test(n)) {
        changes++;
        makers.push(attr(t, `${p.w}author`) ?? "");
      } else if (n === "r" && covered.runs.has(t)) {
        const s = t.kids.filter((k) => isTag(k) && k.name === `${p.w}t`).map(words).join("");
        if (s.trim()) hidden.push(s.trim());
      } else if (n === "documentProtection") locked = on(t, p.w) && attr(t, `${p.w}enforcement`) !== "0";
    });
  }
  const photos = { count: 0, places: 0, cameras: [] as string[] };
  let [sheets, objects] = [0, 0];
  for (const [path, b] of f.bytes) {
    if (/\/embeddings\/.*\.(xlsx|xlsm|xls|xlsb)$/i.test(path)) sheets++;
    else if (/\/(embeddings|activeX|afchunk)[^/]*\/[^/]+$/i.test(path) && !/\.(xml|rels)$/i.test(path)) objects++;
    const i = /\.(jpe?g|png)$/i.test(path) && /\/media\//.test(path) ? photoInfo(b) : null;
    if (!i) continue;
    photos.count++;
    if (i.place) photos.places++;
    if (i.camera) photos.cameras.push(i.camera);
  }
  return {
    details,
    comments: { count: comments, by: unique(talkers) },
    changes: { count: changes, by: unique(makers) },
    hidden,
    photos: { ...photos, cameras: unique(photos.cameras) },
    signed: links.some((l) => SIGNED.test(l.type)),
    stays: { macros: [...f.bytes.keys()].some((k) => /vbaProject\.bin$/i.test(k)), sheets, objects, locked },
  };
}

/**
 * Hidden words, by their own look or by their style. Fields keep hidden parts for themselves, and those stay.
 * Also the paragraphs whose end is hidden, which close up when their words are.
 */
function hiddenIn(top: Tag, w: string, looks: Looks): { runs: Set<Tag>; ends: Set<Tag> } {
  const out = { runs: new Set<Tag>(), ends: new Set<Tag>() };
  const covered = (pr: Tag | undefined, line: boolean) => {
    const own = child(pr, `${w}vanish`);
    if (child(pr, `${w}specVanish`)) return false;
    const style = child(pr, `${w}rStyle`);
    // A style that hides on top of another one that hides shows the text again.
    return own ? on(own, w) : line !== looks(style && attr(style, `${w}val`));
  };
  const walk = (t: Tag, line: boolean) => {
    for (const k of tags(t)) {
      if (k.name === `${w}p`) {
        const pr = child(k, `${w}pPr`);
        const style = child(pr, `${w}pStyle`);
        const mine = looks(style && attr(style, `${w}val`));
        if (covered(child(pr, `${w}rPr`), mine)) out.ends.add(k);
        walk(k, mine);
        continue;
      }
      if (k.name === `${w}r` && covered(child(k, `${w}rPr`), line) && !tags(k).some((q) => q.name === `${w}fldChar` || q.name === `${w}instrText`)) out.runs.add(k);
      walk(k, line);
    }
  };
  walk(top, false);
  return out;
}

export async function cleanWord(bytes: Uint8Array, o: CleanOptions): Promise<Cleaned> {
  const f = await openFile(bytes);
  const people = new Set<string>();
  const person = (s?: string) => {
    const n = s?.trim();
    if (n && n.length > 2 && !NOBODY.test(n)) people.add(n);
  };
  if (o.details) for (const l of f.links()) if (l.from === "" && isInfo(l.type)) for (const t of tags(f.top(l.to))) if (/(^|:)(creator|lastModifiedBy|Company|Manager)$/.test(t.name)) person(words(t));

  const looks = f.looks();
  for (const p of f.word) {
    const { w } = p;
    const top = root(p.nodes)!;
    each(p.nodes, (t) => {
      const by = attr(t, `${w}author`);
      if (by && (o.details || (top.name === `${w}comments` ? o.comments : o.changes))) person(by);
    });
    // Before the changes, while every run still stands in its own paragraph.
    const covered = o.hidden ? hiddenIn(top, w, looks) : null;
    if (o.changes) {
      accept(top, w);
      if (top.name === `${w}settings`) top.kids = top.kids.filter((k) => !isTag(k) || k.name !== `${w}trackRevisions`);
    }
    if (o.comments) uncomment(top, w);
    if (covered) unhide(top, w, covered);
    if (o.details) {
      undetail(top, w);
      unfield(top, w);
    }
  }
  if (o.comments) f.unlink((l) => /\/(comments|commentsExtended|commentsIds|commentsExtensible|people|documenttasks)$/i.test(l.type));
  if (o.details) {
    f.unlink((l) => (l.from === "" && isInfo(l.type)) || /\/(attachedTemplate|mailMerge\w*|recipientData|printerSettings|people|commentsIds|commentsExtensible|documenttasks)$/i.test(l.type));
    unbind(f);
    unpath(f);
  }
  // A signature stops being good as soon as anything changes, and it names the person.
  f.unlink((l) => SIGNED.test(l.type));
  f.sweep();
  if (o.photos) for (const [path, b] of f.bytes) if (/\/media\/.*\.(jpe?g|png)$/i.test(path)) f.bytes.set(path, withoutInfo(b));

  const flat = (s: string) => s.replace(/\s+/g, " ").toLowerCase();
  const text = flat([...f.parts.values()].map((p) => p.nodes.map(words).join("")).join("\n"));
  const said: string[] = [];
  for (const p of f.parts.values()) if (!p.path.endsWith(".rels")) each(p.nodes, (t) => /\s(descr|title|alt|[\w.-]+:alias|[\w.-]+:title)\s*=/.test(t.open) && said.push(t.open));
  const about = flat(said.join("\n").replace(/&amp;/g, "&"));
  const names = [...people].filter((n) => text.includes(flat(n)));
  return { bytes: await f.zip(), names, alt: [...people].filter((n) => !names.includes(n) && about.includes(flat(n))) };
}

/** Accepts all changes under a tag: new text stays, old text goes. */
function accept(t: Tag, w: string) {
  const is = (k: Node | undefined, ...names: string[]): boolean => isTag(k) && names.some((n) => k.name === w + n);
  const has = (k: Tag, pr: string, ...marks: string[]) => tags(child(k, w + pr)).some((m) => is(m, ...marks));
  const out: Node[] = [];
  /** Paragraphs whose end was deleted. Their words join the next one. */
  const open = new Set<Tag>();
  const add = (list: Node[]) => {
    for (const k of list) {
      if (!isTag(k)) out.push(k);
      else if (is(k, "ins", "moveTo")) add(k.kids);
      else if (is(k, "del", "moveFrom") || (k.name.startsWith(w) && CHANGE_MARK.test(k.name.slice(w.length)))) continue;
      else if ((is(k, "tr") && has(k, "trPr", "del", "moveFrom")) || (is(k, "tc") && has(k, "tcPr", "cellDel"))) continue;
      else {
        const pr = is(k, "p") ? child(child(k, `${w}pPr`), `${w}rPr`) : undefined;
        if (pr && tags(pr).some((m) => is(m, "del", "moveFrom"))) open.add(k);
        accept(k, w);
        if ((is(k, "tbl") && !tags(k).some((r) => !is(r, "tblPr", "tblGrid", "bookmarkStart", "bookmarkEnd"))) || (is(k, "tr") && !tags(k).some((c) => is(c, "tc", "sdt", "customXml")))) continue;
        out.push(k);
      }
    }
  };
  add(t.kids);
  t.kids = out;
  if (open.size) join(t, w, open);
  if (is(t, "tc") && !is(tags(t).at(-1), "p")) t.kids.push({ name: `${w}p`, open: `<${w}p/>`, close: "", kids: [] });
}

const inside = (p: Tag, w: string) => p.kids.filter((k) => !isTag(k) || k.name !== `${w}pPr`);

function join(t: Tag, w: string, open: Set<Tag>) {
  for (let i = 0; i < t.kids.length; i++) {
    const p = t.kids[i];
    if (!isTag(p) || !open.has(p) || child(child(p, `${w}pPr`), `${w}sectPr`)) continue;
    let n = i + 1;
    while (n < t.kids.length && (!isTag(t.kids[n]) || /(bookmark(Start|End)|proofErr|comment\w+|perm(Start|End))$/.test((t.kids[n] as Tag).name))) n++;
    const next = t.kids[n];
    const mine = inside(p, w);
    if (isTag(next) && next.name === `${w}p`) {
      const pr = child(next, `${w}pPr`);
      if (!next.close) {
        next.open = next.open.replace(/\s*\/>$/, ">");
        next.close = `</${next.name}>`;
      }
      next.kids = [...(pr ? [pr] : []), ...mine, ...inside(next, w)];
      t.kids.splice(i--, 1);
    } else if (!mine.some(isTag) && tags(t).length > 1 && isTag(next)) t.kids.splice(i--, 1);
  }
}

function prune(t: Tag, gone: (k: Tag) => boolean) {
  t.kids = t.kids.filter((k) => !isTag(k) || !gone(k));
  for (const k of tags(t)) prune(k, gone);
}

function uncomment(t: Tag, w: string) {
  each([t], (r) => {
    if (r.name === `${w}r`) r.kids = r.kids.filter((k) => !isTag(k) || k.name !== `${w}commentReference` || ((r.open += "\u0000"), false));
  });
  prune(t, (k) => k.name === `${w}commentRangeStart` || k.name === `${w}commentRangeEnd` || (k.open.endsWith("\u0000") && !tags(k).some((q) => q.name !== `${w}rPr`)));
  each([t], (r) => {
    if (r.open.endsWith("\u0000")) r.open = r.open.replace(/\u0000+$/, "");
  });
}

function unhide(t: Tag, w: string, { runs, ends }: { runs: Set<Tag>; ends: Set<Tag> }) {
  const walk = (box: Tag) => {
    const list = tags(box);
    box.kids = box.kids.filter((k) => {
      if (!isTag(k)) return true;
      if (runs.has(k)) return false;
      if (k.name !== `${w}p`) return walk(k), true;
      const had = inside(k, w).some(isTag);
      walk(k);
      // A line that was hidden as a whole goes with its words.
      const pr = child(k, `${w}pPr`);
      return !(had && !inside(k, w).some(isTag) && ends.has(k) && !child(pr, `${w}sectPr`) && list.at(-1) !== k);
    });
  };
  walk(t);
}

const SETTINGS = /^(rsids|docVars|mailMerge|attachedTemplate|docId)$/;
function undetail(t: Tag, w: string) {
  if (t.name === `${w}settings`) t.kids = t.kids.filter((k) => !isTag(k) || !SETTINGS.test(k.name.replace(/^[\w.-]+:/, "")));
  prune(t, (k) => k.name === `${w}printerSettings`);
  each([t], (k) => {
    if (k.open.includes("rsid")) k.open = k.open.replace(/\s[\w.-]+:rsid\w*\s*=\s*("[^"]*"|'[^']*')/g, "");
    if (attr(k, `${w}author`) === undefined) return;
    setAttr(k, `${w}author`, "Author");
    if (attr(k, `${w}initials`) !== undefined) setAttr(k, `${w}initials`, "A");
    dropAttr(k, `${w}date`);
    k.open = k.open.replace(/\s[\w.-]+:dateUtc\s*=\s*("[^"]*"|'[^']*')/g, "");
  });
}

/**
 * Data kept beside the text, often put there by a company's file server, with names and email addresses.
 * The parts that the text shows stay, and so does the list of sources.
 */
function unbind(f: WordFile) {
  const used = new Set<string>();
  for (const p of f.word)
    each(p.nodes, (t) => {
      // A field for the title or the author would go empty with the details. Its words stay as plain text.
      t.kids = t.kids.filter((k) => !isTag(k) || !/(^|:)dataBinding$/.test(k.name) || !/(core|extended|custom)-?properties/i.test(`${attr(k, `${p.w}prefixMappings`)} ${attr(k, `${p.w}xpath`)}`));
      for (const k of tags(t)) if (/(^|:)dataBinding$/.test(k.name)) used.add((attr(k, `${p.w}storeItemID`) ?? attr(k, `${k.name.split(":")[0]}:storeItemID`) ?? "").toLowerCase());
    });
  const links = f.links();
  const spare = new Set<string>();
  for (const l of links.filter((q) => /\/customXml$/.test(q.type))) {
    const props = links.find((q) => q.from === l.to && /\/customXmlProps$/.test(q.type));
    const top = props && f.top(props.to);
    const id = top && /itemID\s*=\s*["']([^"']*)/.exec(top.open)?.[1].toLowerCase();
    if (/(^|:)Sources$/.test(f.top(l.to)?.name ?? "") || (id && used.has(id))) continue;
    spare.add(l.to);
  }
  f.unlink((l) => spare.has(l.to));
}

/** Fields that show what's kept about the file, or about the person at the keyboard. */
const TELLS = /^\s*(DOCPROPERTY|DOCVARIABLE|AUTHOR|TITLE|SUBJECT|KEYWORDS|COMMENTS|LASTSAVEDBY|INFO|TEMPLATE|USERNAME|USERINITIALS|USERADDRESS|CREATEDATE|SAVEDATE|PRINTDATE|EDITTIME|REVNUM)\b/i;
/** A field that takes something from a folder on this computer. */
const tells = (code: string) => TELLS.test(code) || (/^\s*(INCLUDE\w*|LINK|HYPERLINK|RD)\b/i.test(code) && !!folderIn(code));

/** Turns those fields into plain text, as they show now. Otherwise Word would write an error there once the details are gone. */
function unfield(top: Tag, w: string) {
  const plain = (t: Tag) => {
    t.kids = t.kids.flatMap((k) => (isTag(k) && k.name === `${w}fldSimple` && tells(attr(k, `${w}instr`) ?? "") ? k.kids.filter((q) => !isTag(q) || q.name !== `${w}fldData`) : [k]));
    for (const k of tags(t)) plain(k);
  };
  plain(top);
  const list: Tag[] = [];
  const open: { from: number; code: string; to?: number }[] = [];
  const gone = new Set<Node>();
  each([top], (r) => {
    if (r.name !== `${w}r`) return;
    for (const k of tags(r)) {
      if (k.name === `${w}rPr`) continue;
      const at = list.push(k) - 1;
      const f = open.at(-1);
      if (k.name === `${w}instrText` && f && f.to === undefined) f.code += words(k);
      if (k.name !== `${w}fldChar`) continue;
      const kind = attr(k, `${w}fldCharType`);
      if (kind === "begin") open.push({ from: at, code: "" });
      else if (kind === "separate" && f) f.to = at;
      else if (kind === "end" && f) {
        open.pop();
        if (!tells(f.code)) continue;
        for (let i = f.from; i <= (f.to ?? at); i++) gone.add(list[i]);
        gone.add(k);
      }
    }
  });
  if (!gone.size) return;
  prune(top, (k) => {
    if (gone.has(k)) return true;
    if (k.name !== `${w}r` || !k.kids.some((q) => gone.has(q))) return false;
    return !tags(k).some((q) => q.name !== `${w}rPr` && !gone.has(q));
  });
}

/** A folder on someone's computer or server, up to the name of the file. */
const LOCAL = /(?:file:\/+|\b[A-Za-z]:[\\/]|\\\\[\w.-]+\\)(?:[^"<>|?*]*[\\/])?/;
const MAC = /^\/(?:Users|home)\/(?:.*\/)?/;
const SPOTS = /\s(?:descr|title|alt|name|[\w.-]+:title|[\w.-]+:href)\s*=\s*("[^"]*"|'[^']*')/g;
/** The folder in this text, if it names one. Web addresses don't count. */
const folderIn = (s: string) => (MAC.exec(s) ?? LOCAL.exec(s))?.[0];

/** Where the file names such a folder: in the description of a picture, or in a link. */
function paths(f: WordFile): { folder: string; drop: () => void }[] {
  const out: { folder: string; drop: () => void }[] = [];
  for (const p of f.parts.values())
    each(p.nodes, (t) => {
      if (p.path.endsWith(".rels")) {
        const to = attr(t, "Target") ?? "";
        const folder = attr(t, "TargetMode") === "External" ? folderIn(to) : undefined;
        if (folder) out.push({ folder, drop: () => setAttr(t, "Target", to.replace(folder, "") || "file") });
        return;
      }
      for (const m of t.open.matchAll(SPOTS)) {
        const folder = folderIn(m[1].slice(1, -1));
        if (folder) out.push({ folder, drop: () => (t.open = t.open.replace(m[0], () => m[0].replace(folder, ""))) });
      }
    });
  return out;
}
const localPaths = (f: WordFile) =>
  unique(
    paths(f).map(({ folder }) => {
      let s = folder;
      try {
        s = decodeURIComponent(folder);
      } catch {}
      return s.replace(/^file:\/+/, "").replace(/&amp;/g, "&");
    }),
  );
const unpath = (f: WordFile) => {
  for (const p of paths(f)) p.drop();
};
