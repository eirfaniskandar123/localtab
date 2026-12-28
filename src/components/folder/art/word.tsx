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
  "compare-word": (
    <Sheet>
      <Page x={7} y={14} w={48} h={62} />
      <Page x={65} y={14} w={48} h={62} />
      <Text x={14} w={34} at={[30, 39, 57, 66]} t={3} />
      <Text x={72} w={34} at={[30, 39, 57, 66]} t={3} />
      <Fill d="M14 45.500h26v5h-26z" c="#e2867d" />
      <Go an="wipe">
        <Fill d="M72 45.500h32v5h-32z" c="#5fae7b" />
      </Go>
    </Sheet>
  ),
  "merge-word": (
    <Sheet>
      <Page x={7} y={8} w={30} h={34} />
      <Page x={7} y={48} w={30} h={34} />
      <Arrow x={46} y={45} />
      <Go an="slide" dx="-24px">
        <Page x={66} y={10} w={48} h={70} plain />
        <Text x={73} w={34} at={[25, 32, 39]} t={3} />
        <Text x={73} w={34} at={[55, 62, 69]} t={3} />
      </Go>
    </Sheet>
  ),
  "clean-word": (
    <Sheet>
      <Page x={30} y={10} w={56} h={70} plain />
      <Text x={38} w={40} at={[28, 37, 46, 55, 64]} t={3} />
      <Go an="slide" dx="-20px">
        <Fill d="M66 60l18-18a4 4 0 0 1 5.6 0l8.400 8.400a4 4 0 0 1 0 5.600l-18 18z" c={BLUE} />
        <Fill d="M66 60l14 14-4 4h-8l-6-6a4 4 0 0 1 0-5.600z" c="#f4a6a0" />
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
