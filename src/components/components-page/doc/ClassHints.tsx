"use client";

import { useRef, useState } from "react";
import { useShow } from "@/components/bootstrap/motion";
import { HINTS } from "@/lib/ui-theme/utility-tries";

/** The most to see, so it stays there. */
const REST = 2;

/** A line in VS Code while someone types a class in it. It plays once and ends with the list open. */
export function ClassHints() {
  const box = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(REST);
  useShow(box, [[500, () => setI(0)], [1500, () => setI(1)], [2500, () => setI(2)], [3700, () => setI(3)], [4600, () => setI(4)], [6400, () => setI(REST)]]);
  const { typed, list, at } = HINTS[i];
  return (
    <div ref={box} className="cx-win cx-hints" role="img" aria-label="VS Code lists the classes that start with ui-btn-s while you type: ui-btn-secondary, ui-btn-sm, ui-btn-soft and ui-btn-success.">
      <div className="cx-win-top">
        <div>
          <span className="cx-name">orders.blade.php</span>
        </div>
      </div>
      <div className="cx-hints-code">
        <p>
          &lt;<b>div</b> <i>class</i>=<u>&quot;ui-card&quot;</u>&gt;
        </p>
        <p data-typed="">
          {"  "}&lt;<b>button</b> <i>class</i>=<u>&quot;{typed}</u>
          <span className="cx-caret">
            {list.length > 0 && (
              <span className="cx-hints-list">
                {list.map((c, n) => (
                  <span key={c} data-on={n === at ? "" : undefined}>
                    {c}
                  </span>
                ))}
              </span>
            )}
          </span>
          <u>&quot;</u>&gt;Save&lt;/<b>button</b>&gt;
        </p>
        <p>
          &lt;/<b>div</b>&gt;
        </p>
      </div>
    </div>
  );
}
