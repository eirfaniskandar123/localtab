"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { type CSSProperties, type ReactNode, useRef, useState } from "react";
import { shadesOf } from "@/components/home/shades";
import "@/components/site/menu.css";

interface Props {
  /** The section, for its shades */
  id: string;
  href: string;
  title: string;
  icon: ReactNode;
  children: ReactNode;
}

/** A small folder above the tool's name. It opens over the whole screen, like the menu, with the section's tools in it. Without a script it leads to the section's page. */
export function OpenFolder({ id, href, title, icon, children }: Props) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLAnchorElement>(null);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <a
        ref={button}
        href={href}
        role="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        className="sl-open"
        onClick={(e) => {
          if (e.ctrlKey || e.metaKey || e.shiftKey) return;
          e.preventDefault();
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key !== " ") return;
          e.preventDefault();
          setOpen(true);
        }}
      >
        {icon}
        {title}
      </a>
      <Dialog.Portal>
        <Dialog.Overlay className="menu-under" />
        <Dialog.Content
          className="menu sl-full"
          aria-describedby={undefined}
          style={shadesOf(id) as CSSProperties}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            button.current?.focus();
          }}
          onClickCapture={(e) => {
            // The open tool's own tile leads back to it. The others stay until their page is there.
            const on = (e.target as Element).closest("a[aria-current]");
            if (!on) return;
            e.preventDefault();
            setOpen(false);
          }}
        >
          <div className="menu-rising" aria-hidden="true" />
          <div className="menu-page">
            <div className="sl-scroll">
              <Dialog.Title className="sl-top">{title}</Dialog.Title>
              {children}
            </div>
          </div>
          <Dialog.Close className="menu-close">
            <span aria-hidden="true" className="menu-x" />
            Close
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
