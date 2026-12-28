"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, LoaderCircle, RotateCcw, RotateCw, Trash2, X, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { PagePlan } from "@/lib/pdf/pages";
import { thumbnail } from "@/lib/pdf/render";
import { cn } from "@/lib/utils";

/** One page, large enough to read, with the buttons to go to the next one. A tool that changes pages can also turn and delete them here. */
export function PageView({
  file,
  plan,
  at,
  onGo,
  onTurn,
  onRemove,
  onClose,
}: {
  file: File;
  plan: PagePlan[];
  /** The open page, by its place in the plan. */
  at: number;
  onGo: (i: number) => void;
  onTurn?: (i: number, deg: number) => void;
  onRemove?: (i: number) => void;
  onClose: () => void;
}) {
  const { from, turn } = plan[at];
  const [drawn, setDrawn] = useState<{ key: string; url: string } | null>(null);
  const [zoom, setZoom] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const key = `${from}/${turn}`;

  useEffect(() => {
    let live = true;
    let made = "";
    thumbnail(file, from + 1, 1700, turn)
      .catch(() => "")
      .then((url) => {
        made = url;
        if (live) setDrawn({ key: `${from}/${turn}`, url });
        else if (url) URL.revokeObjectURL(url);
      });
    scroller.current?.scrollTo(0, 0);
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [file, from, turn]);

  const go = (d: -1 | 1) => at + d >= 0 && at + d < plan.length && onGo(at + d);
  const ready = drawn?.key === key;

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-overlay fixed inset-0 z-[70] bg-black/60" />
        <Dialog.Content
          aria-describedby={undefined}
          onKeyDown={(e) => {
            // Zoomed in, the arrow keys move over the page.
            if (zoom) return;
            if (e.key === "ArrowLeft") go(-1);
            if (e.key === "ArrowRight") go(1);
          }}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            scroller.current?.focus();
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            document.querySelector<HTMLElement>(`[data-page="${at}"]`)?.focus();
          }}
          className="fixed inset-0 z-[70] mx-auto flex flex-col overflow-hidden bg-card shadow-2xl outline-none sm:inset-x-4 sm:inset-y-5 sm:max-w-4xl sm:rounded-2xl sm:border sm:border-border"
        >
          <div className="flex items-center gap-3 border-b border-border py-2 pr-2 pl-5">
            <Dialog.Title className="font-semibold">
              Page {at + 1} of {plan.length}
            </Dialog.Title>
            {from !== at && <span className="text-sm text-muted-foreground">was {from + 1}</span>}
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Close" className="ml-auto size-11">
                <X />
              </Button>
            </Dialog.Close>
          </div>
          {/* The page scrolls here, and the arrow keys reach it. */}
          <div ref={scroller} tabIndex={-1} className="min-h-0 flex-1 overflow-auto bg-muted p-3 outline-none sm:p-5">
            {!ready ? (
              <div className="grid h-full place-items-center">
                <LoaderCircle aria-label={`Drawing page ${at + 1}`} className="size-6 animate-spin text-muted-foreground" />
              </div>
            ) : drawn.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={drawn.url}
                alt={`Page ${at + 1}`}
                onClick={() => setZoom(!zoom)}
                className={cn("block h-auto max-w-none bg-white shadow-md ring-1 ring-black/10", zoom ? "w-[200%] cursor-zoom-out" : "w-full cursor-zoom-in")}
              />
            ) : (
              <p role="alert" className="grid h-full place-items-center px-4 text-center">
                This page can’t be shown here. {onTurn && "It stays in your PDF, and you can still move or turn it."}
              </p>
            )}
          </div>
          <div className="flex items-center justify-between gap-1 border-t border-border px-2 py-1.5 sm:px-4">
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" className="size-11" aria-label="Previous page" disabled={at === 0} onClick={() => go(-1)}>
                <ChevronLeft />
              </Button>
              <Button variant="ghost" size="icon" className="size-11" aria-label="Next page" disabled={at === plan.length - 1} onClick={() => go(1)}>
                <ChevronRight />
              </Button>
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" className="size-11" aria-label={zoom ? "Zoom out" : "Zoom in"} onClick={() => setZoom(!zoom)}>
                {zoom ? <ZoomOut /> : <ZoomIn />}
              </Button>
              {onTurn && (
                <>
                  <Button variant="ghost" size="icon" className="size-11" aria-label="Turn left" onClick={() => onTurn(at, -90)}>
                    <RotateCcw />
                  </Button>
                  <Button variant="ghost" size="icon" className="size-11" aria-label="Turn right" onClick={() => onTurn(at, 90)}>
                    <RotateCw />
                  </Button>
                </>
              )}
              {onRemove && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11"
                  aria-label="Delete this page"
                  disabled={plan.length === 1}
                  onClick={() => {
                    onRemove(at);
                    // The next page takes its place. After the last one, the one before it shows.
                    onGo(Math.min(at, plan.length - 2));
                  }}
                >
                  <Trash2 />
                </Button>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
