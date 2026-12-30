"use client";

import { createContext, type ReactNode, type RefObject, useContext, useEffect, useRef, useState } from "react";

export interface Look {
  /** The theme's id in lib/ui-theme/library.ts. */
  id: string;
  name: string;
  hex: string;
  colors: Record<string, string>;
  /** The primary colour's shades, 50 to 950. */
  ramp: string[];
  /** Some of its lines in ui.css. */
  vars: [string, string][];
}

const Ctx = createContext<{ looks: Look[]; look: Look; pick: (id: string) => void; show: (id: string) => void; picked: RefObject<boolean>; dark: boolean } | null>(null);
/** The look that every live example on the page has, and whether the site is dark. */
export const useLook = () => useContext(Ctx)!;

export function LookProvider({ looks, children }: { looks: Look[]; children: ReactNode }) {
  const [id, show] = useState(looks[0].id);
  // The opening shows a few looks by itself, until someone picks one.
  const picked = useRef(false);
  const pick = (to: string) => {
    picked.current = true;
    show(to);
  };
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const html = document.documentElement;
    const read = () => setDark(html.classList.contains("dark"));
    read();
    const see = new MutationObserver(read);
    see.observe(html, { attributeFilter: ["class"] });
    return () => see.disconnect();
  }, []);
  return <Ctx.Provider value={{ looks, look: looks.find((l) => l.id === id)!, pick, show, picked, dark }}>{children}</Ctx.Provider>;
}

export function LookPicker({ label }: { label: string }) {
  const { looks, look, pick } = useLook();
  return (
    <div role="group" aria-label={label} className="bp-looks">
      {looks.map((l) => (
        <button key={l.id} type="button" aria-pressed={l.id === look.id} onClick={() => pick(l.id)}>
          <i style={{ background: l.hex }} aria-hidden="true" />
          {l.name}
        </button>
      ))}
    </div>
  );
}
