"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, useMemo, useRef, useState } from "react";
import { FolderCard } from "@/components/folder/FolderCards";
import { Ground } from "@/components/folder/Ground";
import { shadesOf } from "@/components/home/shades";
import { DropVeil, FileDialog, useFileDrop } from "@/components/site/FileStart";
import { OnThisPage } from "@/components/tool/page/OnThisPage";
import { TOOLS } from "@/tools/registry";
import "@/components/folder/folder-page.css";
import "@/components/tool/page/tool-help.css";
import { ALL, findTools } from "./list";
import "./all-tools.css";

/** The name of every tool beside its folder, with a search that shortens the list and says what each tool does. */
export function AllTools() {
  const [q, setQ] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const over = useFileDrop((dropped, why) => {
    setError(why);
    setFiles(dropped);
  });

  const words = q.trim().toLowerCase();
  const folders = useMemo(() => (words ? findTools(words) : ALL), [words]);
  const places = useMemo(() => folders.map((f) => ({ id: f.id, name: f.name, shade: f.id })), [folders]);
  const found = folders.reduce((n, f) => n + f.tools.length, 0);

  return (
    <main id="main" className="fp" style={shadesOf("guides") as CSSProperties}>
      <div className="fp-top at-top">
        <Ground id="guides" />
        <h1>All tools</h1>
        <p>{TOOLS.length} free tools. Your files never leave your device.</p>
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
        <p role="status" className="at-count">
          {words ? (found === 1 ? "1 tool" : `${found} tools`) : ""}
        </p>
        {error && (
          <p role="alert" className="at-error">
            {error}
          </p>
        )}
      </div>

      {folders.length > 0 ? (
        <div className="tf-help at-page">
          <OnThisPage places={places} title="Folders" />
          <div className="at-list" data-found={words ? "" : undefined}>
            {folders.map((f) => (
              <section key={f.id} aria-labelledby={f.id} style={shadesOf(f.id) as CSSProperties}>
                <h2 id={f.id} className="fp-next">
                  <FolderCard id={f.id} title={f.title} href={f.href} />
                </h2>
                <ul>
                  {f.tools.map((t) => (
                    <li key={t.href}>
                      <Link href={t.href}>
                        {t.name}
                        {words && <small>{t.short}</small>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      ) : (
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
