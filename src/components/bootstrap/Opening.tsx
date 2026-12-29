"use client";

import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { CodeWindow } from "./CodeWindow";
import { LiveFrame } from "./LiveFrame";
import { LookPicker, useLook } from "./look";

/** One line of the code: its depth, its tag, its classes with the step that adds each, and its text. */
interface Line {
  in: number;
  tag: string;
  cls: [step: number, name: string][];
  text?: string;
  /** Other elements follow inside it. */
  open?: boolean;
}
const LINES: (Line | { in: number; close: string })[] = [
  { in: 0, tag: "div", cls: [[1, "ui-card"]], open: true },
  { in: 1, tag: "div", cls: [[2, "ui-card-header"]], open: true },
  { in: 2, tag: "h3", cls: [[3, "ui-card-title"]], text: "Order #1042" },
  { in: 2, tag: "span", cls: [[4, "ui-badge"], [5, "ui-badge-success"]], text: "Paid" },
  { in: 1, close: "div" },
  { in: 1, tag: "p", cls: [[6, "ui-card-text"]], text: "Ships tomorrow with Pos Laju." },
  { in: 1, tag: "div", cls: [[0, "d-flex"], [0, "gap-2"]], open: true },
  { in: 2, tag: "button", cls: [[7, "ui-btn"]], text: "Track order" },
  { in: 2, tag: "button", cls: [[8, "ui-btn"], [9, "ui-btn-outline"]], text: "Edit" },
  { in: 1, close: "div" },
  { in: 0, close: "div" },
];
const LAST = 9;
const at = (l: Line, step: number) => l.cls.filter(([s]) => s <= step).map(([, c]) => c);
const isOpen = (l: (typeof LINES)[number]): l is Line => "tag" in l;

/** The card's HTML with the classes of the steps so far. */
const htmlAt = (step: number) =>
  LINES.map((l) => (isOpen(l) ? `${"  ".repeat(l.in)}<${l.tag} class="${at(l, step).join(" ")}">${l.text ?? ""}${l.open ? "" : `</${l.tag}>`}` : `${"  ".repeat(l.in)}</${l.close}>`)).join("\n");
const HTML = htmlAt(LAST);
const TAGGED = LINES.filter(isOpen);

/** The code beside the card it makes. The classes go in one at a time, once, and the card changes with each. */
export function Opening() {
  const { look } = useLook();
  const [step, setStep] = useState(0);
  const [drawn, setDrawn] = useState(false);
  const [round, setRound] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const page = useRef<Document | null>(null);
  const now = useRef(0);

  const dress = useCallback(() => {
    page.current?.querySelectorAll("#card *").forEach((el, i) => {
      const cls = at(TAGGED[i], now.current).join(" ");
      if (cls) el.className = cls;
      else el.removeAttribute("class");
    });
  }, []);
  useEffect(() => {
    now.current = step;
    dress();
  }, [step, dress]);

  // It starts when the card is there and on the screen.
  useEffect(() => {
    if (!drawn) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStep(LAST);
      return;
    }
    let timer = 0;
    const see = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        see.disconnect();
        timer = window.setInterval(() => setStep((s) => Math.min(s + 1, LAST)), 520);
      },
      { threshold: 0.4 },
    );
    see.observe(box.current!);
    return () => {
      see.disconnect();
      clearInterval(timer);
    };
  }, [drawn, round]);

  return (
    <div ref={box} className="bp-open">
      <CodeWindow
        file="order.html"
        copy="Copy the card's HTML"
        copyText={HTML}
        end={
          <button
            type="button"
            className="bp-again"
            data-off={step < LAST || undefined}
            disabled={step < LAST}
            onClick={() => {
              setStep(0);
              setRound((r) => r + 1);
            }}
          >
            <RotateCcw aria-hidden="true" /> Play again
          </button>
        }
      >
        <pre data-testid="opening-code">
          <code>
            {LINES.map((l, i) => {
              const cls = isOpen(l) ? at(l, step) : [];
              return (
                <span key={i} className="bp-line">
                  {"  ".repeat(l.in)}
                  {isOpen(l) ? (
                    <>
                      &lt;<b>{l.tag}</b>
                      {cls.length > 0 && (
                        <>
                          {" "}
                          <i>class</i>=&quot;
                          {cls.map((c, k) => (
                            <span key={c}>
                              {k > 0 && " "}
                              <em data-new={(step > 0 && l.cls[k][0] === step) || undefined}>{c}</em>
                            </span>
                          ))}
                          &quot;
                        </>
                      )}
                      &gt;{l.text}
                      {!l.open && (
                        <>
                          &lt;/<b>{l.tag}</b>&gt;
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      &lt;/<b>{l.close}</b>&gt;
                    </>
                  )}
                  {"\n"}
                </span>
              );
            })}
          </code>
        </pre>
      </CodeWindow>
      <div className="bp-result">
        <LiveFrame
          title="The card this code makes"
          html={`<div id="card" style="width:min(100%,22rem)">${htmlAt(0)}</div>`}
          first
          fit={false}
          minHeight={300}
          css="#card *{transition:color .3s,background-color .3s,border-color .3s,border-radius .3s,box-shadow .3s,padding .3s,font-size .3s,height .3s}#card h3,#card p{margin-bottom:0}"
          onDraw={(d) => {
            page.current = d;
            dress();
            setDrawn(true);
          }}
        />
        <div className="bp-result-pick">
          <p>Same code, another ui.css</p>
          <LookPicker label={`Look of the examples, now ${look.name}`} />
        </div>
      </div>
    </div>
  );
}
