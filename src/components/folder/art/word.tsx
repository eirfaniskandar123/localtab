import type { ReactNode } from "react";
import { Arrow, Card, Doc, Fill, Go, INK, Ink, MONO, Pic, RED, Sheet, Text, Words } from "./kit";

const BLUE = "#2b6cb0";
/** A page with a coloured top: blue for Word, red for PDF. */
const Page = ({ x, y, w, h, c = BLUE, plain }: { x: number; y: number; w: number; h: number; c?: string; plain?: boolean }) => (
  <>
    <Doc x={x} y={y} w={w} h={h} plain={plain} />
    <Fill d={`M${x} ${y + 2}a2 2 0 0 1 2-2h${w - 4}a2 2 0 0 1 2 2v${h * 0.1}h${-w}z`} c={c} />
  </>
);

/** The Word tools: a page with a blue top, changed by each tool. */
export const WORD_ART: Record<string, ReactNode> = {
  "word-to-pdf": (
    <Sheet>
      <Page x={7} y={18} w={40} h={54} />
      <Arrow x={54} y={45} />
      <Go an="slide" dx="-24px">
        <Page x={71} y={14} w={42} h={58} c={RED} />
      </Go>
    </Sheet>
  ),
  "pdf-to-word": (
    <Sheet>
      <Page x={7} y={18} w={40} h={54} c={RED} />
      <Arrow x={54} y={45} />
      <Go an="slide" dx="-24px">
        <Page x={71} y={14} w={42} h={58} />
      </Go>
    </Sheet>
  ),
  "word-to-text": (
    <Sheet>
      <Page x={8} y={14} w={46} h={62} plain />
      <Arrow x={60} y={45} />
      <Go an="wipe">
        <Text x={77} w={35} at={[33, 42, 51, 60]} c={INK} t={3} />
      </Go>
      <Words x={76} y={25} s={12} font={MONO}>
        #
      </Words>
      <Ink d="M86 21h22" w={3} />
    </Sheet>
  ),
  "pictures-from-word": (
    <Sheet>
      <Page x={7} y={14} w={46} h={62} />
      <Arrow x={58} y={45} />
      <Go an="slide" dx="-34px">
        <Card x={74} y={12} w={38} h={30} />
        <Pic x={76} y={14} w={34} h={26} />
      </Go>
      <Go an="slide" dx="-34px">
        <Card x={74} y={48} w={38} h={30} />
        <Pic x={76} y={50} w={34} h={26} />
      </Go>
    </Sheet>
  ),
};
