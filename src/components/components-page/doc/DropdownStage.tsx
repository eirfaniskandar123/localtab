"use client";

import { useState } from "react";
import type { Device } from "@/components/ui-library/DeviceFrame";
import { DROPDOWN, type Menu, ORDER_MENU, menuBlade, menuHtml } from "@/lib/ui-theme/components/actions";
import { UI_COLORS, colorHex, colorNames } from "@/lib/ui-theme/settings";
import { useLib } from "./library";
import { OpenStage } from "./OpenStage";
import { orderPage } from "./pages";
import { Option, Pick, PickColour } from "./Pick";

const START = { variant: "outline", color: "secondary", size: "sm", face: "words", align: "start" } as const;
type Choice = { variant: "outline" | "soft" | "solid" | "ghost"; color: string; size: "sm" | "md" | "lg"; face: "words" | "icon"; align: "start" | "end" };
const PAGE = orderPage("top");

/** Try the menu: it opens on an order's page, from its button. */
export function DropdownStage() {
  const theme = useLib().theme.settings;
  const [p, setP] = useState<Choice>(START);
  const [screen, setScreen] = useState<Device>("desktop");
  const set = (patch: Partial<Choice>) => setP((was) => ({ ...was, ...patch }));
  // A colour this ui.css doesn't have falls back to the usual one.
  const color = colorNames(theme).includes(p.color) ? p.color : START.color;
  const menu: Menu = { label: "Actions", variant: p.variant, color, size: p.size, iconOnly: p.face === "icon", align: p.align === "end" ? "end" : undefined, lines: ORDER_MENU };
  return (
    <OpenStage
      c={DROPDOWN}
      opens="Menu"
      page={PAGE}
      html={menuHtml(menu)}
      blade={menuBlade(menu)}
      screen={screen}
      setScreen={setScreen}
      tall={320}
      tallOnPhone={430}
      fills
      steps={[
        [2300, () => set({ align: "end" })],
        [3700, () => setP(START)],
      ]}
    >
      <Option name="Lines up" half>
        <Pick label="Lines up" value={p.align} options={[["start", "Left"], ["end", "Right"]]} onPick={(align) => set({ align })} />
      </Option>
      <Option name="Button">
        <Pick label="Button" value={p.face} options={[["words", "Words"], ["icon", "Icon"]]} onPick={(face) => set({ face })} />
      </Option>
      <Option name="Style">
        <Pick label="Style" value={p.variant} options={[["outline", "Outline"], ["soft", "Soft"], ["solid", "Solid"], ["ghost", "Ghost"]]} onPick={(variant) => set({ variant })} />
      </Option>
      <Option name="Size">
        <Pick label="Size" value={p.size} options={[["sm", "Small"], ["md", "Normal"], ["lg", "Large"]]} onPick={(size) => set({ size })} />
      </Option>
      <Option name="Colour">
        <PickColour label="Colour" value={color} options={[...UI_COLORS, ...theme.extraColors.map((c) => c.name)].map((c) => [c, c, colorHex(theme, c)] as const)} onPick={(c) => set({ color: c })} />
      </Option>
    </OpenStage>
  );
}
