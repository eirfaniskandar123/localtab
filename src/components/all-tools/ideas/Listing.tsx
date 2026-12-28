"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Ground } from "@/components/folder/Ground";
import { shadesOf } from "@/components/home/shades";
import { DropVeil, FileDialog, useFileDrop } from "@/components/site/FileStart";
import { Segmented } from "@/components/ui/segmented";
import { TOOLS } from "@/tools/registry";
import { ALL, type ListFolder } from "../list";
import "@/components/folder/folder-page.css";
import "../all-tools.css";
import "./ideas.css";

type Tool = ListFolder["tools"][number] & { folder: ListFolder };
/** Each tool once, in the folder it belongs to. */
const EACH: Tool[] = ALL.filter((f) => f.id !== "ai").flatMap((f) => f.tools.map((t) => ({ ...t, folder: f })));
const AI = new Set(ALL.find((f) => f.id === "ai")!.tools.map((t) => t.href));
interface Group {
  id: string;
  name: string;
  /** The folder's page. A letter has none. */
  href?: string;
  tools: Tool[];
}

const shade = (id: string) => shadesOf(id) as CSSProperties;

/** Every tool at once, in one of three looks. A row of folders and the search both shorten the same list. */
export function Listing({ look, pictures }: { look: "pictures" | "cards" | "list"; pictures?: Record<string, ReactNode> }) {
  const [q, setQ] = useState("");
  const [only, setOnly] = useState("all");
  const [sort, setSort] = useState<"folder" | "name">("folder");
  const field = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const over = useFileDrop((dropped, why) => {
    setError(why);
    setFiles(dropped);
  });

  // A folder in the address, like #pdf, is picked.
  useEffect(() => {
    const read = () => {
      const id = location.hash.slice(1);
      if (ALL.some((f) => f.id === id)) setOnly(id);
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
  const groups = useMemo<Group[]>(() => {
    const parts = words.split(/\s+/);
    const tools = EACH.filter((t) => (only === "all" || (only === "ai" ? AI.has(t.href) : t.folder.id === only)) && parts.every((w) => t.words.includes(w)));
    if (look === "list" && sort === "name") {
      const byName = [...tools].sort((a, b) => a.name.localeCompare(b.name, "en"));
      return [...new Set(byName.map((t) => t.name[0]))].map((l) => ({ id: `letter-${l}`, name: l, tools: byName.filter((t) => t.name[0] === l) }));
    }
    const folders = ALL.filter((f) => (only === "ai" ? f.id === "ai" : f.id !== "ai"));
    return folders.map((f) => ({ id: f.id, name: f.title, href: f.href, tools: only === "ai" ? tools : tools.filter((t) => t.folder === f) })).filter((g) => g.tools.length);
  }, [words, only, sort, look]);
  const count = groups.reduce((n, g) => n + g.tools.length, 0);

  const pick = (id: string) => {
    setOnly(id);
    // A new list starts at its top.
    if (body.current!.getBoundingClientRect().top < 0) body.current!.scrollIntoView({ behavior: "instant" });
  };

  return (
    <main id="main" className="fp ai" style={shade("guides")}>
      <div className="fp-top ai-top">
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
          <p role="alert" className="ai-error">
            {error}
          </p>
        )}
      </div>

      <div ref={body} className={`ai-body ai-${look}`} data-by={sort}>
        <div className="ai-bar">
          <div ref={row} className="ai-row" role="group" aria-label="Show">
            <button type="button" aria-pressed={only === "all"} onClick={() => pick("all")}>
              All
            </button>
            {ALL.map((f) => (
              <button key={f.id} type="button" aria-pressed={only === f.id} style={shade(f.id)} onClick={() => pick(f.id)}>
                <i className="ai-dir" aria-hidden="true" />
                {f.name}
              </button>
            ))}
          </div>
        </div>
        {look === "list" && (
          <Segmented
            className="ai-sort"
            label="Order"
            value={sort}
            options={[
              { value: "folder", label: "By folder" },
              { value: "name", label: "A to Z" },
            ]}
            onChange={setSort}
          />
        )}
        {groups.map((g) => (
          <section key={g.id} aria-labelledby={g.id} className="ai-group" style={g.href ? shade(g.id) : undefined}>
            <h2 id={g.id}>
              {g.href ? <Link href={g.href}>{g.name}</Link> : g.name}
              {g.href && <span aria-hidden="true">{g.tools.length}</span>}
            </h2>
            <ul>
              {g.tools.map((t) => (
                <li key={t.href} style={g.href ? undefined : shade(t.folder.id)}>
                  <Link href={t.href}>
                    {look === "pictures" ? <span className="ai-pic">{pictures?.[t.href]}</span> : <span className="ai-icon">{<t.icon aria-hidden="true" />}</span>}
                    <b>{t.name}</b>
                    {look !== "pictures" && <small>{t.short}</small>}
                    {!g.href && (
                      <em>
                        <i className="ai-dir" aria-hidden="true" />
                        {t.folder.name}
                      </em>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!count && (
          <div className="ai-none">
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
