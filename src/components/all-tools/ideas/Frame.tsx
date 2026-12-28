"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, type ReactNode, useMemo, useRef, useState } from "react";
import { FolderCard } from "@/components/folder/FolderCards";
import { Ground } from "@/components/folder/Ground";
import { shadesOf } from "@/components/home/shades";
import { DropVeil, FileDialog, useFileDrop } from "@/components/site/FileStart";
import { TOOLS } from "@/tools/registry";
import { findTools } from "../list";
import "@/components/folder/folder-page.css";
import "../all-tools.css";
import "./ideas.css";

/** What the designs share: the title, the search with its results, and dropped files. The way to go through the folders is the design's own. */
export function Frame({ children }: { children: ReactNode }) {
  const [q, setQ] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const over = useFileDrop((dropped, why) => {
    setError(why);
    setFiles(dropped);
  });
  const words = q.trim().toLowerCase();
  const found = useMemo(() => (words ? findTools(words) : []), [words]);
  const count = found.reduce((n, f) => n + f.tools.length, 0);

  return (
    <main id="main" className="fp ai" style={shadesOf("guides") as CSSProperties}>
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
            onChange={(e) => setQ(e.target.value)}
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

      {/* It stays on the page during a search, so the folder that was open is still open after it. */}
      <div hidden={!!words}>{children}</div>
      {words && count > 0 && (
        <div className="at-list ai-found" data-found="">
          {found.map((f) => (
            <section key={f.id} aria-label={f.title} style={shadesOf(f.id) as CSSProperties}>
              <h2 className="fp-next">
                <FolderCard id={f.id} title={f.title} href={f.href} />
              </h2>
              <ul>
                {f.tools.map((t) => (
                  <li key={t.href}>
                    <Link href={t.href}>
                      {t.name}
                      <small>{t.short}</small>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {words && !count && (
        <div className="at-none">
          <h2>No tool matches “{q.trim()}”</h2>
          <p>Try a shorter word, like “jpg”, “pdf” or “background”. You can also ask for a new tool at the bottom of this page.</p>
        </div>
      )}
      <DropVeil over={over} />
      <FileDialog files={files} onClose={() => setFiles([])} onReturn={() => field.current?.focus({ preventScroll: true })} />
    </main>
  );
}
