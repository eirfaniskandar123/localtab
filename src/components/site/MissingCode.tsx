"use client";

import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type Why = "offline" | "updated" | "dropped";

const TEXT: Record<Why, string> = {
  offline: "You're offline. Connect to the internet, then try again.",
  updated: "LocalTab was updated. Reload the page and add your file again.",
  dropped: "Part of this tool didn't load. Check your connection, then try again.",
};

/** A file that's gone from the site means a release. */
async function reason(src: string): Promise<Why> {
  if (!navigator.onLine) return "offline";
  const status = await fetch(src, { method: "HEAD", cache: "no-store" }).then((r) => r.status, () => 0);
  return status === 404 ? "updated" : "dropped";
}

/**
 * Tools load more code when they need it, such as when a file arrives. When that fails, this says why and what to do, for
 * every tool at once. The tool itself only says that it didn't work.
 */
export function MissingCode() {
  const [why, setWhy] = useState<Why | null>(null);
  const path = usePathname();
  useEffect(() => setWhy(null), [path]);

  useEffect(() => {
    let live = true;
    const missed = async (e: Event) => {
      // A page that can't open has its own screen (error.tsx).
      if (!(e.target instanceof HTMLScriptElement) || !e.target.src.startsWith(`${location.origin}/_next/static/`) || e.target.src.includes("/chunks/app/")) return;
      const found = await reason(e.target.src);
      if (live && !document.querySelector("[data-crash]")) setWhy(found);
    };
    const back = () => setWhy((w) => (w === "offline" ? null : w));
    // A script's error doesn't bubble, so listen on its way down.
    window.addEventListener("error", missed, true);
    window.addEventListener("online", back);
    return () => {
      live = false;
      window.removeEventListener("error", missed, true);
      window.removeEventListener("online", back);
    };
  }, []);

  if (!why) return null;
  return (
    <div role="alert" className="fixed inset-x-3 top-[76px] z-[55] mx-auto flex w-fit max-w-xl items-center gap-3 rounded-2xl border border-border bg-card p-2 pl-4 text-[15px] leading-snug text-card-foreground shadow-lg">
      <p className="py-1.5">{TEXT[why]}</p>
      {why === "updated" && (
        <Button variant="outline" className="shrink-0" onClick={() => location.reload()}>
          Reload page
        </Button>
      )}
      <Button variant="ghost" size="icon" className="shrink-0" aria-label="Close this message" onClick={() => setWhy(null)}>
        <X aria-hidden="true" />
      </Button>
    </div>
  );
}
