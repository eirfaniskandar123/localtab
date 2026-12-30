"use client";

import { RotateCcw, SkipForward } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import { CodeWindow } from "./CodeWindow";
import { Compare, restAt } from "./Compare";
import { LiveFrame } from "./LiveFrame";
import { LookPicker, useLook } from "./look";
import { calm } from "./motion";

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
/** The same order with Bootstrap's own classes, for the comparison. */
const OLD = `<div class="card" style="width:min(100%,22rem)">
  <div class="card-body">
    <div class="d-flex justify-content-between align-items-center mb-2">
      <h3 class="card-title h5 mb-0">Order #1042</h3>
      <span class="badge text-bg-success">Paid</span>
    </div>
    <p class="card-text">Ships tomorrow with Pos Laju.</p>
    <div class="d-flex gap-3">
      <button class="btn btn-primary">Track order</button>
      <button class="btn btn-outline-primary">Edit</button>
    </div>
  </div>
</div>`;
const TAGGED = LINES.filter(isOpen);

/** The code beside the card it makes. The classes go in one at a time, once, and the card changes with each. */
export function Opening() {
  const { look, looks, show, picked } = useLook();
  const [step, setStep] = useState(0);
  const [drawn, setDrawn] = useState(false);
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);
  // Beside plain Bootstrap: on once the show is over, unless someone has chosen the card alone.
  const [view, setView] = useState<"card" | "compare">("card");
  const chosen = useRef(false);
  const [split, setSplit] = useState(0);
  const [glide, setGlide] = useState(false);
  const see = (v: typeof view) => {
    setSplit(0);
    setView(v);
  };
  const finish = useCallback(() => {
    setDone(true);
    if (!chosen.current) setView("compare");
  }, []);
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
    if (calm()) {
      setStep(LAST);
      finish();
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
  }, [drawn, round, finish]);

  // Then the finished card tries on two more looks and goes back to the first, unless someone has picked one.
  useEffect(() => {
    if (step < LAST || done) return;
    const home = looks[0].id;
    const end = () => {
      if (!picked.current) show(home);
      finish();
    };
    if (picked.current) return end();
    const wear = (id: string) => () => !picked.current && show(id);
    const timers = [window.setTimeout(wear("starter-purple"), 900), window.setTimeout(wear("starter-sunset"), 2100), window.setTimeout(end, 3400)];
    // Someone who scrolls on finds the other examples in the first look.
    const see = new IntersectionObserver((es) => es.at(-1)!.isIntersecting || end(), { threshold: 0.2 });
    see.observe(box.current!);
    return () => {
      see.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [step, done, looks, show, picked, finish]);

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
            data-off={!drawn || undefined}
            disabled={!drawn}
            onClick={() => {
              if (done) {
                setStep(0);
                setDone(false);
                see("card");
                chosen.current = false;
              } else {
                setStep(LAST);
                if (!picked.current) show(looks[0].id);
                finish();
              }
              setRound((r) => r + 1);
            }}
          >
            {done ? <RotateCcw aria-hidden="true" /> : <SkipForward aria-hidden="true" />}
            {done ? "Play again" : "Skip"}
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
        <div className="bp-result-top">
          <span>What it makes</span>
          <Segmented
            label="The card alone, or beside Bootstrap"
            value={view}
            onChange={(v) => {
              chosen.current = true;
              see(v);
            }}
            options={[
              { value: "card", label: "Card" },
              { value: "compare", label: "Compare" },
            ]}
          />
        </div>
        <Compare
          on={view === "compare"}
          split={split}
          glide={glide}
          onSplit={(v) => {
            setGlide(false);
            setSplit(v);
          }}
          old={
            <LiveFrame
              title="The same card in plain Bootstrap"
              html={OLD}
              bare
              fit={false}
              minHeight={300}
              onDraw={(d) => {
                // The line comes in from the left once there is something behind it.
                setGlide(!calm());
                setSplit(restAt(d.documentElement.clientWidth));
              }}
            />
          }
        >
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
        </Compare>
        <div className="bp-result-pick">
          <p>{view === "card" ? "Same code, another ui.css" : "Pick a look for Bootstrap+"}</p>
          <LookPicker label={`Look of the examples, now ${look.name}`} />
        </div>
      </div>
    </div>
  );
}
