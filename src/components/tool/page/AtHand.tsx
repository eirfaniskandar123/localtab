"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * The tool. On a phone, its main button stays at the bottom of the screen until its own place comes into view (tool-folder.css),
 * so it's never far below a long list of files. A file that is dropped beside the folder still goes in.
 */
export function AtHand({ className, children }: { className: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!;
    let frame = 0;
    const look = () => {
      frame = 0;
      const panel = el.querySelector("aside");
      const r = panel?.getBoundingClientRect();
      el.toggleAttribute("data-bar", !!r && r.bottom > innerHeight + 8);
    };
    const ask = () => {
      frame ||= requestAnimationFrame(look);
    };
    ask();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    const size = new ResizeObserver(ask);
    size.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
      size.disconnect();
    };
  }, []);

  // The drop area takes its own files first (Dropzone.tsx). Without this, the browser would open the others and leave the page.
  useEffect(() => {
    const el = box.current!;
    let idle: ReturnType<typeof setTimeout>;
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes("Files");
    const onOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      el.toggleAttribute("data-held", true);
      // Browsers disagree about when a drag has left the page, but they all stop sending this event.
      clearTimeout(idle);
      idle = setTimeout(() => el.removeAttribute("data-held"), 400);
    };
    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      clearTimeout(idle);
      el.removeAttribute("data-held");
      if (e.defaultPrevented) return;
      e.preventDefault();
      const input = el.querySelector<HTMLInputElement>('.dropzone input[type="file"]');
      if (!input || !e.dataTransfer!.files.length) return;
      input.files = e.dataTransfer!.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    };
    addEventListener("dragover", onOver);
    addEventListener("drop", onDrop);
    return () => {
      clearTimeout(idle);
      removeEventListener("dragover", onOver);
      removeEventListener("drop", onDrop);
    };
  }, []);

  return (
    <div ref={box} className={className}>
      {children}
    </div>
  );
}

/** Brings the open tool's name into view in a row that scrolls sideways. */
export function Here() {
  const mark = useRef<HTMLElement>(null);
  useEffect(() => {
    const row = mark.current!.parentElement!;
    const on = row.querySelector<HTMLElement>("[aria-current]");
    if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft - 60;
  }, []);
  return <i ref={mark} hidden />;
}
