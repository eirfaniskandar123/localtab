"use client";

import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { type Library, type Mode, useLibrary } from "@/components/ui-library/useLibrary";
import { LIBRARY_PREFS_KEY } from "@/lib/ui-theme/library";

/** Whether light or dark was picked for the examples, on this visit or an earlier one. */
function hasPicked() {
  try {
    return localStorage.getItem(LIBRARY_PREFS_KEY) !== null;
  } catch {
    return false;
  }
}

/** The ground of the examples in light and in dark, from the ui.css they are shown in. */
const groundsOf = (css: string) => [...css.matchAll(/--ui-bg:\s*([^;]+);/g)].map((m) => m[1]);

/** An example has no ground of its own, so what is drawn around it can go on behind it. */
const CLEAR = "html,body{background:transparent!important}";

type Shared = Library & { exampleCss: string; ground: string };
const Ctx = createContext<Shared | null>(null);
/** How the examples look and which code they show, the same for the whole page. */
export const useLib = () => useContext(Ctx)!;

export function LibraryProvider({ children }: { children: ReactNode }) {
  const lib = useLibrary();
  // Until light or dark is picked, the examples follow the site.
  const [site, setSite] = useState<Mode | null>(null);
  useEffect(() => {
    if (hasPicked()) return;
    const html = document.documentElement;
    const read = () => setSite((was) => (was === null && hasPicked() ? null : html.classList.contains("dark") ? "dark" : "light"));
    read();
    const see = new MutationObserver(read);
    see.observe(html, { attributeFilter: ["class"] });
    return () => see.disconnect();
  }, []);
  const mode = site ?? lib.mode;
  const exampleCss = useMemo(() => `${lib.css}\n${CLEAR}`, [lib.css]);
  const grounds = useMemo(() => groundsOf(lib.css), [lib.css]);
  const value: Shared = {
    ...lib,
    mode,
    exampleCss,
    ground: grounds[mode === "dark" ? 1 : 0] ?? grounds[0],
    setMode: (m) => {
      setSite(null);
      lib.setMode(m);
    },
    setLang: (l) => {
      // Both choices are kept together: keep the one on the screen.
      if (site) lib.setMode(site);
      lib.setLang(l);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
