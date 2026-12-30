"use client";

import { useEffect, useId, useState } from "react";
import { DEFAULT_FOLDER, cleanFolder } from "@/lib/ui-theme/folder";
import { cn } from "@/lib/utils";
import { setFolder, useFolder, useInFolder } from "./folder";

/** Where the component files go, with the folder's name to type over. Every path and tag on the site follows it. */
export function FolderField({ tag, file, className }: { tag: string; /** The file's name, after the folder. */ file?: string; className?: string }) {
  const id = useId();
  const folder = useFolder();
  const mine = useInFolder();
  const [text, setText] = useState(folder);
  // Another tab, or the saved name after the page has loaded.
  useEffect(() => setText((t) => (cleanFolder(t) === folder ? t : folder)), [folder]);
  return (
    <div className={cn("text-[15px]", className)}>
      <div className="flex flex-wrap items-center gap-y-1 rounded-lg bg-accent px-3 py-1.5 font-mono text-[13.5px]">
        <span className="text-muted-foreground">resources/views/components/</span>
        <label htmlFor={id} className="sr-only">
          Your folder
        </label>
        <input
          id={id}
          value={text}
          spellCheck={false}
          autoCapitalize="none"
          autoComplete="off"
          placeholder="no folder"
          maxLength={40}
          aria-describedby={`${id}-d`}
          onChange={(e) => {
            setText(e.target.value);
            setFolder(cleanFolder(e.target.value));
          }}
          onBlur={() => setText(folder)}
          style={{ width: `${Math.max(text.length || 9, 3) + 2.5}ch` }}
          className="h-8 max-w-full rounded-md border border-dashed border-foreground/45 bg-card px-2 text-foreground placeholder:text-muted-foreground"
        />
        {file && <span className="break-all text-muted-foreground">{folder && "/"}{file}</span>}
      </div>
      <p id={`${id}-d`} className="mt-2 text-muted-foreground">
        The folder can have any name{folder !== DEFAULT_FOLDER && ", or none"}. It becomes part of the tag, <code className="font-mono text-[0.9em] text-foreground">&lt;{mine(tag)}&gt;</code>, and all code on this site follows it.
      </p>
    </div>
  );
}
