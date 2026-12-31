"use client";

import { useState } from "react";
import type { Device } from "@/components/ui-library/DeviceFrame";
import { type Ask, CONFIRM_DELETE, askBlade, askHtml } from "@/lib/ui-theme/components/actions";
import { OpenStage } from "./OpenStage";
import { ordersPage } from "./pages";
import { Option, Pick } from "./Pick";

/** Try the question before deleting: it opens from a row in a list of orders. */
export function ConfirmStage() {
  const [face, setFace] = useState<"words" | "icon">("words");
  const [size, setSize] = useState<"sm" | "md">("sm");
  const [screen, setScreen] = useState<Device>("desktop");
  const ask: Ask = { size: size === "sm" ? "sm" : undefined, iconOnly: face === "icon" };
  return (
    <OpenStage c={CONFIRM_DELETE} opens="Pop-up" page={ordersPage} html={askHtml(ask)} blade={askBlade(ask)} screen={screen} setScreen={setScreen} tall={360} fills>
      <Option name="Button" half>
        <Pick label="Button" value={face} options={[["words", "Words"], ["icon", "Icon"]]} onPick={setFace} />
      </Option>
      <Option name="Size" wide>
        <Pick label="Size" value={size} options={[["sm", "Small"], ["md", "Normal"]]} onPick={setSize} />
      </Option>
    </OpenStage>
  );
}
