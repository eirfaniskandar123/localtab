/** A Word file as the tools use it. Every measure is in points. */

export type Underline = "single" | "double" | "thick" | "dotted" | "dash" | "wave";

export interface RunProps {
  font: string;
  /** The font for Chinese, Japanese and Korean letters. */
  eastFont?: string;
  size: number;
  bold: boolean;
  italic: boolean;
  underline?: Underline;
  strike?: "single" | "double";
  /** Hex without #, or undefined for automatic. */
  color?: string;
  /** The colour behind the letters. */
  back?: string;
  caps?: boolean;
  smallCaps?: boolean;
  vert?: "super" | "sub";
  hidden?: boolean;
  /** Extra room after each letter. */
  spacing?: number;
  /** Moved up (or down, below 0). */
  raise?: number;
  /** Stretched, 1 is normal. */
  stretch?: number;
  rtl?: boolean;
}

export type Edge = { w: number; color?: string; style: "single" | "double" | "dotted" | "dash" | "none"; space?: number };
export interface Edges {
  top?: Edge;
  bottom?: Edge;
  left?: Edge;
  right?: Edge;
  insideH?: Edge;
  insideV?: Edge;
  between?: Edge;
}

export type TabKind = "left" | "center" | "right" | "decimal" | "bar" | "clear";
export interface TabStop {
  at: number;
  kind: TabKind;
  leader?: "dot" | "hyphen" | "underscore";
}

export interface ParaProps {
  align: "left" | "center" | "right" | "justify";
  left: number;
  right: number;
  /** The first line, from the left indent. Below 0 when it hangs. */
  first: number;
  before: number;
  after: number;
  /** A multiple of the font's line height, or points. */
  line: { rule: "auto" | "exact" | "atLeast"; value: number };
  /** Room that Word works out itself, as web pages do. */
  autoBefore?: boolean;
  autoAfter?: boolean;
  contextual?: boolean;
  keepNext?: boolean;
  keepLines?: boolean;
  pageBreakBefore?: boolean;
  widow: boolean;
  tabs: TabStop[];
  num?: { id: string; level: number };
  borders?: Edges;
  back?: string;
  /** 1 to 9 for headings. */
  outline?: number;
  rtl?: boolean;
  style?: string;
}

export type FieldKind = "page" | "pages" | "sectionPages";

export interface Picture {
  /** Its place in the file, a key of Doc.media. */
  ref: string;
  /** Cut off at the left, top, right and bottom, as parts of 1. */
  crop?: [number, number, number, number];
}

export interface Shape {
  kind: "rect" | "round" | "ellipse" | "line" | "path";
  /** For a path: M, L, C and Z in a box of 1 by 1. */
  path?: (string | number)[][];
  /** Drawn from the other corner. */
  flip?: { h?: boolean; v?: boolean };
  arrow?: { start?: boolean; end?: boolean };
  fill?: string;
  stroke?: { color: string; w: number; dash?: boolean };
  text?: { blocks: Block[]; inset: [number, number, number, number]; anchor: "top" | "center" | "bottom"; /** As high as its text. */ grow?: boolean; /** Room for the text inside the outline, as parts of 1. */ box?: [number, number, number, number] };
}

export interface Part {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Degrees, clockwise. */
  turn?: number;
  picture?: Picture;
  shape?: Shape;
  /** Smaller parts inside it, from its top left. */
  parts?: Part[];
}

export interface Place {
  behind: boolean;
  /** Drawn in this order. */
  z?: number;
  h: { from: "page" | "margin" | "column" | "character" | "leftMargin" | "rightMargin"; align?: "left" | "center" | "right"; at?: number };
  v: { from: "page" | "margin" | "paragraph" | "line" | "topMargin" | "bottomMargin"; align?: "top" | "center" | "bottom"; at?: number };
  wrap: "none" | "square" | "topBottom";
  dist: [number, number, number, number];
}

export interface Drawing {
  t: "drawing";
  w: number;
  h: number;
  parts: Part[];
  /** Set when it stands on the page, not in the line. */
  place?: Place;
  alt?: string;
}

export type Inline =
  | { t: "text"; text: string; props: RunProps; link?: string }
  | { t: "field"; kind: FieldKind; props: RunProps; format?: string }
  | { t: "tab"; props: RunProps }
  | { t: "break"; kind: "line" | "page" | "column"; props: RunProps }
  | { t: "note"; kind: "foot" | "end"; id: string; label: string; props: RunProps; link?: string }
  | (Drawing & { props: RunProps; link?: string });

export interface Para {
  t: "p";
  props: ParaProps;
  items: Inline[];
  /** The look of the paragraph mark. It sets the height of an empty line. */
  mark: RunProps;
  /** The number or bullet in front, already worked out. */
  label?: { text: string; props: RunProps; suffix: "tab" | "space" | "none"; align: "left" | "center" | "right"; bullet: boolean };
  /** Set on the last paragraph of a section. */
  section?: Section;
  /** Names that links in the file can jump to. */
  marks?: string[];
}

export interface Cell {
  /** Grid columns it covers. */
  span: number;
  /** Rows it covers, 0 when a cell above covers it. */
  rows: number;
  blocks: Block[];
  back?: string;
  borders: Edges;
  pad: [number, number, number, number];
  valign: "top" | "center" | "bottom";
  /** Text that runs up or down. */
  turn?: "up" | "down";
  noWrap?: boolean;
}

export interface Row {
  cells: Cell[];
  /** Empty grid columns in front. */
  skip: number;
  height?: { rule: "atLeast" | "exact"; value: number };
  header?: boolean;
  whole?: boolean;
}

export interface Table {
  t: "table";
  grid: number[];
  rows: Row[];
  /** Room round every cell. */
  spacing?: number;
  align: "left" | "center" | "right";
  /** From the left margin. */
  indent: number;
  /** Set when it stands on the page with text beside it. */
  place?: Place;
  /** The usual room at the left inside its cells. */
  pad: number;
  /** Its width as a part of the text width. */
  pct?: number;
  /** Not a table but a frame, with its settings. */
  frame?: string;
  /** Columns may shrink or grow to fit. */
  auto?: boolean;
}

export type Block = Para | Table;

export interface Section {
  w: number;
  h: number;
  /** Top, right, bottom, left. */
  margin: [number, number, number, number];
  headerAt: number;
  footerAt: number;
  gutter: number;
  start: "nextPage" | "continuous" | "oddPage" | "evenPage" | "nextColumn";
  columns: { w: number; gap: number }[];
  /** A line between the columns. */
  rule?: boolean;
  titlePage?: boolean;
  header: { default?: Block[]; first?: Block[]; even?: Block[] };
  footer: { default?: Block[]; first?: Block[]; even?: Block[] };
  numbers: { start?: number; format?: string };
  valign?: "top" | "center" | "bottom";
  borders?: Edges & { fromText?: boolean };
}

export interface Doc {
  title: string;
  body: Block[];
  /** The section of the last paragraphs. */
  last: Section;
  footnotes: Map<string, Block[]>;
  endnotes: Map<string, Block[]>;
  media: Map<string, { bytes: Uint8Array; mime: string; name: string }>;
  /** Word's own list of what each font looks like. */
  fontKinds: Map<string, string>;
  evenOdd: boolean;
  /** Space after and space before are added up. Word normally takes the larger one. */
  addSpace: boolean;
  /** 15 for files from Word 2013 and later. */
  mode: number;
  tabEvery: number;
  /** The colour of every page. */
  back?: string;
  /** The file has changes tracked in it. The pages show the text as if they were all accepted. */
  tracked: boolean;
  /** What the reader leaves out, in plain words, with how many. */
  left: Map<string, number>;
}
