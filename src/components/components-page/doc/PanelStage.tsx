"use client";

import { useState } from "react";
import type { Device } from "@/components/ui-library/DeviceFrame";
import { OFFCANVAS, type Panel, type Side, panelBlade, panelHtml } from "@/lib/ui-theme/components/layout";
import { OpenStage } from "./OpenStage";
import { listPage } from "./pages";
import { Option, Pick } from "./Pick";

const SIDES = [["end", "Right"], ["start", "Left"], ["top", "Top"], ["bottom", "Bottom"]] as const;

/** Try the side panel: it slides in over a list of orders, from its button. */
export function PanelStage() {
  const [panel, setPanel] = useState<Panel>({ inside: "filters", side: "end" });
  const [screen, setScreen] = useState<Device>("desktop");
  const side = (to: Side) => setPanel((p) => ({ ...p, side: to }));
  return (
    <OpenStage
      c={OFFCANVAS}
      opens="Side panel"
      page={listPage}
      html={panelHtml(panel)}
      blade={panelBlade(panel)}
      screen={screen}
      setScreen={setScreen}
      tall={440}
      tallOnPhone={490}
      note={(px) => (panel.side === "top" || panel.side === "bottom" ? "It is as tall as what is in it. On a phone, the bottom is near the thumb." : px < 576 && "On a phone, a strip of the page stays in view. A tap on it closes the panel.")}
      steps={[
        [2500, () => side("bottom")],
        [3900, () => setPanel({ inside: "menu", side: "start" })],
        [5300, () => setPanel({ inside: "filters", side: "end" })],
      ]}
    >
      <Option name="Inside" half>
        {/* A menu is on the left, where people look for one. */}
        <Pick label="Inside" value={panel.inside} options={[["filters", "Filters"], ["menu", "Menu"]]} onPick={(inside) => setPanel({ inside, side: inside === "menu" ? "start" : "end" })} />
      </Option>
      <Option name="Side" wide>
        <Pick label="Side" value={panel.side} options={SIDES} onPick={side} />
      </Option>
    </OpenStage>
  );
}
