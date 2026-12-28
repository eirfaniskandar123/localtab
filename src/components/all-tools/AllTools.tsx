"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { Ground } from "@/components/folder/Ground";
import { shadesOf } from "@/components/home/shades";
import { DropVeil, FileDialog, useFileDrop } from "@/components/site/FileStart";
import { TOOLS } from "@/tools/registry";
import "@/components/folder/folder-page.css";
import { ALL, type ListFolder } from "./list";
import "./all-tools.css";

const AI = ALL.find((f) => f.id === "ai")!;
const AI_PAGES = new Set(AI.tools.map((t) => t.href));
/** Each tool once, in the folder it belongs to. */
const EACH = ALL.filter((f) => f !== AI).flatMap((f) => f.tools.map((t) => ({ ...t, folder: f.id })));

const shade = (id: string) => shadesOf(id) as CSSProperties;
const inFolder = (t: (typeof EACH)[number], id: string) => id === "all" || (id === "ai" ? AI_PAGES.has(t.href) : t.folder === id);

/** Every tool as a card, under its folder. The row of folders and the search both shorten the same list. */
export function AllTools() {
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<"all" | ListFolder["id"]>("all");
  const field = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const over = useFileDrop((dropped, why) => {
    setError(why);
    setFiles(dropped);
  });

  const pick = (id: string) => {
    setOnly(id);
    // A new list starts at its top.
    if (body.current!.getBoundingClientRect().top < 0) body.current!.scrollIntoView({ behavior: "instant" });
  };
  // A folder in the address, like #pdf, is picked.
  useEffect(() => {
    const read = () => {
      const id = location.hash.slice(1);
      if (ALL.some((f) => f.id === id)) pick(id);
    };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);
  // On a phone, the row brings the picked folder into view.
  useEffect(() => {
    const r = row.current!;
    const b = r.querySelector<HTMLElement>('[aria-pressed="true"]')!;
    if (r.scrollWidth > r.clientWidth) r.scrollTo({ left: b.offsetLeft - 16, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [only]);

  const words = q.trim().toLowerCase();
  const groups = useMemo(() => {
    const parts = words.split(/\s+/);
    const tools = EACH.filter((t) => inFolder(t, only) && parts.every((w) => t.words.includes(w)));
    if (only === "ai") return [{ ...AI, tools }];
    return ALL.map((f) => ({ ...f, tools: tools.filter((t) => t.folder === f.id) })).filter((f) => f.tools.length);
  }, [words, only]);
  const count = groups.reduce((n, g) => n + g.tools.length, 0);

  return (
    <main id="main" className="fp at" style={shade("guides")}>
      <div className="fp-top at-top">
        <Ground id="guides" />
        <div>
          <h1>All tools</h1>
          <p role="status">{words ? (count === 1 ? "1 tool found." : `${count} tools found.`) : `${TOOLS.length} free tools. Your files never leave your device.`}</p>
        </div>
        <div className="at-find">
          <Search aria-hidden="true" />
          <input
            ref={field}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            aria-label="Search tools"
            placeholder="Find a tool, like “heic”"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              // The search looks in every folder.
              if (e.target.value) setOnly("all");
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQ("");
              // Puts a phone's keyboard away, so the list shows.
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
          {q && (
            <button
              type="button"
              aria-label="Clear the search"
              onClick={() => {
                setQ("");
                field.current!.focus();
              }}
            >
              <X aria-hidden="true" />
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="at-error">
            {error}
          </p>
        )}
      </div>

      <div ref={body} className="at-body">
        <div className="at-bar">
          <div ref={row} className="at-row" role="group" aria-label="Show">
            <button type="button" aria-pressed={only === "all"} onClick={() => pick("all")}>
              All
            </button>
            {ALL.map((f) => (
              <button key={f.id} type="button" aria-pressed={only === f.id} style={shade(f.id)} onClick={() => pick(f.id)}>
                <i aria-hidden="true" />
                {f.name}
              </button>
            ))}
          </div>
        </div>
        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`folder-${g.id}`} className="at-group" style={shade(g.id)}>
            <h2 id={`folder-${g.id}`}>
              <Link href={g.href}>{g.title}</Link>
              <span aria-hidden="true">{g.tools.length}</span>
            </h2>
            <ul>
              {g.tools.map((t) => (
                <li key={t.href}>
                  <Link href={t.href}>
                    <span className="at-icon">
                      <t.icon aria-hidden="true" />
                    </span>
                    <b>{t.name}</b>
                    <small>{t.short}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {only === "all" && !words && (
          <p className="at-ai">
            {AI.tools.length} of these tools use AI, on your own device. <Link href={AI.href}>See the AI tools</Link>
          </p>
        )}
        {!count && (
          <div className="at-none">
            <h2>No tool matches “{q.trim()}”</h2>
            <p>Try a shorter word, like “jpg”, “pdf” or “background”. You can also ask for a new tool at the bottom of this page.</p>
          </div>
        )}
      </div>
      <DropVeil over={over} />
      <FileDialog files={files} onClose={() => setFiles([])} onReturn={() => field.current?.focus({ preventScroll: true })} />
    </main>
  );
}
