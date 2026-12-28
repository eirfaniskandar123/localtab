/** The fonts of a PDF, as fonts that Word has. */
import { WIDTHS } from "@/lib/word/widths";

export interface FontLook {
  /** The name to write into the Word file. */
  family: string;
  bold: boolean;
  italic: boolean;
  /** Letters stand for signs, such as bullets. */
  symbol?: boolean;
  /** The PDF's own name for it. */
  raw: string;
  /** How wide its letters are, in hundredths of those of Word's font. */
  scale?: number;
  /** Word has this very font. */
  own?: boolean;
}

const NICE = new Map(
  "Arial,Arial Black,Arial Narrow,Aptos,Aptos Display,Aptos Narrow,Bahnschrift,Book Antiqua,Bookman Old Style,Calibri,Calibri Light,Cambria,Cambria Math,Candara,Century,Century Gothic,Century Schoolbook,Comic Sans MS,Consolas,Constantia,Corbel,Courier New,Ebrima,Franklin Gothic Book,Franklin Gothic Medium,Gadugi,Garamond,Georgia,Gill Sans MT,Impact,Leelawadee UI,Lucida Console,Lucida Sans,Lucida Sans Unicode,Malgun Gothic,Microsoft Sans Serif,Microsoft YaHei,MS Gothic,MS Mincho,Nirmala UI,Palatino Linotype,Perpetua,Rockwell,Segoe UI,Segoe UI Light,Segoe UI Semibold,SimSun,Sitka,Sylfaen,Tahoma,Times New Roman,Trebuchet MS,Tw Cen MT,Verdana,Montserrat,Open Sans,Roboto,Noto Sans"
    .split(",")
    .map((n) => [n.toLowerCase().replace(/[^a-z]/g, ""), n]),
);

const LIKE: [RegExp, string][] = [
  [/^(cmmi|cmsy|cmex|cmmib|msam|msbm|eufm|euex|mtmi|mtsy|mtex|rmtmi|txsy|txmi|pxsy|pxmi)/, "Times New Roman"],
  [/^(times|nimbusrom|termes|tinos|liberationserif|cmr|cmbx|cmti|cmsl|sfrm|sfbx|sfti|lmroman|stix|newtx|txr|ptmr|minion|timesten|libertin|sourceserif|notoserif|droidserif|charter|utopia|baskerville|caslon|sabon|bembo|plantin)/, "Times New Roman"],
  [/^(courier|nimbusmon|cursor|cousine|liberationmono|cmtt|sftt|lmmono|menlo|monaco|dejavusansmono|sourcecode|inconsolata|robotomono)/, "Courier New"],
  [/^(helveticaneueltstd.*cn|helvetica.*cond|helvetica.*cn|arialnarrow|univers.*cond|liberationsansnarrow)/, "Arial Narrow"],
  [/^(helvetica|nimbussan|heros|arimo|liberationsans|univers|sfss|lmsans|cmss|swiss|frutiger|akzidenz|sanfrancisco|sfpro|inter|dejavusans|bitstreamvera|notosans|lato|sourcesans|ptsans|ubuntu|itcfranklin|myriad)/, "Arial"],
  [/^carlito/, "Calibri"],
  [/^caladea/, "Cambria"],
  [/^(garamond|ebgaramond|adobegaramond)/, "Garamond"],
  [/^(palatino|palladio|pagella|urwpalladio|bookantiqua)/, "Book Antiqua"],
  [/^(newcentury|centuryschool|newcenturyschlbk|centuryschl)/, "Century Schoolbook"],
  [/^georgia/, "Georgia"],
  [/^(bookman)/, "Bookman Old Style"],
  [/^(avantgarde|centurygothic|futura|questrial)/, "Century Gothic"],
  [/^gillsans/, "Gill Sans MT"],
];

const SIGNS = /^(symbol|wingdings|webdings|zapfdingbats|dingbats|cmsy|cmex|cmmi|msam|msbm|fontawesome|materialicons|opensymbol)/i;

const kept = new Map<string, FontLook>();

export function lookOfFont(o: { name?: string; isSerifFont?: boolean; isMonospace?: boolean; bold?: boolean; italic?: boolean; black?: boolean; isType3Font?: boolean }): FontLook {
  const raw = (o.name ?? "").replace(/^[A-Z]{6}\+/, "");
  const key = `${raw}|${o.bold}|${o.italic}|${o.isSerifFont}|${o.isMonospace}`;
  let f = kept.get(key);
  if (!f) kept.set(key, (f = make(raw, o)));
  return f;
}

function make(raw: string, o: Parameters<typeof lookOfFont>[0]): FontLook {
  const flat = raw.toLowerCase().replace(/[^a-z0-9]/g, "");
  // Bold and italic are in the name: Arial-BoldMT, Aptos,Bold, NimbusRomNo9L-Medi, HelveticaNeueLTStd-Bd, CMBX10.
  const tail = raw.replace(/^[^-,]*/, "").toLowerCase();
  const bold = !!o.bold || !!o.black || /bold|black|heavy|demi|semibd|[-, ](bd|blk|hv|md)/.test(raw.toLowerCase()) || /-medi/i.test(raw) || /^(cmbx|sfbx|cmb\d|cmssbx)/.test(flat);
  const italic = !!o.italic || /italic|oblique|kursiv/.test(raw.toLowerCase()) || /(it|obl|ital|bdit|slant)$/.test(tail) || /^(cmti|cmsl|cmbxti|sfti|cmmi)/.test(flat);
  const base = flat.replace(/(psmt|mt|ps)?(regular|roman|normal|book)?$/, "").replace(/(ps|mt)?(bold|italic|oblique|semibold|light|black|medium)*(ps|mt)*$/, "");
  const whole = flat.replace(/(ps)?(bold|italic|oblique|regular|ps|mt)*$/, "");
  const own = NICE.get(whole.replace(/\d/g, "")) ?? NICE.get(base.replace(/\d/g, ""));
  const family =
    own ??
    LIKE.find(([r]) => r.test(flat))?.[1] ??
    [...NICE].sort((a, b) => b[0].length - a[0].length).find(([k]) => k.length > 4 && flat.startsWith(k))?.[1] ??
    (o.isMonospace && /mono|code|type|cour/i.test(raw) ? "Courier New" : o.isSerifFont || /serif|roman|rom/i.test(raw) && !/sans/i.test(raw) ? "Times New Roman" : o.isType3Font ? "Times New Roman" : "Arial");
  return { family, bold, italic, raw, ...(own && { own: true }), ...(SIGNS.test(raw) && { symbol: true }) };
}

/** Whether Word's own widths of the font are known here. */
export const known = (family: string) => !!WIDTHS[family.toLowerCase()];
