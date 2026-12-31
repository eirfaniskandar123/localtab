"use client";

import { useState } from "react";
import type { Device } from "@/components/ui-library/DeviceFrame";
import { MODAL, type PopUp, popUpBlade, popUpHtml } from "@/lib/ui-theme/components/actions";
import { OpenStage } from "./OpenStage";
import { orderPage } from "./pages";
import { Option, Pick } from "./Pick";

const PAGE = orderPage("address");
const SIZES = [["sm", "Small"], ["md", "Normal"], ["lg", "Large"], ["xl", "Extra large"]] as const;
type Size = (typeof SIZES)[number][0];

/** Bootstrap makes the larger ones wider only where there is room for them. */
const note = (size: Size) => (px: number) =>
  px < 576 ? "On a phone, every size is as wide as the screen." : (size === "lg" || size === "xl") && px < 992 ? "This size needs a screen of 992 px or wider. Below that, it's the same as Normal." : false;

/** Try the pop-up: it opens over an order's page, from its button. */
export function PopUpStage() {
  const [size, setSize] = useState<Size>("md");
  const [inside, setInside] = useState<PopUp["inside"]>("form");
  const [screen, setScreen] = useState<Device>("desktop");
  const popUp: PopUp = { inside, size: size === "md" ? undefined : size };
  return (
    <OpenStage
      c={MODAL}
      opens="Pop-up"
      page={PAGE}
      html={popUpHtml(popUp)}
      blade={popUpBlade(popUp)}
      screen={screen}
      setScreen={setScreen}
      tall={440}
      tallOnPhone={490}
      note={note(size)}
      steps={[
        [2300, () => setSize("lg")],
        [3700, () => setSize("md")],
      ]}
    >
      <Option name="Inside" half>
        <Pick label="Inside" value={inside} options={[["form", "Form"], ["message", "Message"]]} onPick={setInside} />
      </Option>
      <Option name="Size" wide>
        <Pick
          label="Size"
          value={size}
          options={SIZES}
          onPick={(to) => {
            setSize(to);
            // A phone shows them all the same.
            setScreen("desktop");
          }}
        />
      </Option>
    </OpenStage>
  );
}
