"use client";

import { ClipboardPaste } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { picturesIn } from "@/lib/clipboard";

const NOTHING = "There's no picture to paste. Copy a picture first. A file copied from a folder only works with Ctrl + V.";
const BLOCKED = "Your browser didn't allow pasting. Choose the picture instead, or press Ctrl + V on a computer.";

/** A button that pastes the copied picture, for phones and for people who don't use Ctrl + V. */
export function PastePicture({ onFiles, size = "sm", quiet }: { onFiles: (files: File[]) => void; size?: "sm" | "lg"; quiet?: boolean }) {
  const [can, setCan] = useState(false);
  const [msg, setMsg] = useState("");
  // Older browsers can't read the clipboard. The page is built without one, so ask once it's open.
  useEffect(() => setCan(!!navigator.clipboard?.read), []);
  if (!can) return null;

  const paste = async () => {
    setMsg("");
    try {
      const files = await picturesIn(await navigator.clipboard.read());
      if (files.length) onFiles(files);
      else setMsg(NOTHING);
    } catch {
      setMsg(BLOCKED);
    }
  };

  return (
    <>
      <Button type="button" variant={quiet ? "ghost" : "outline"} size={size} className="dz-clip" onClick={paste}>
        <ClipboardPaste aria-hidden="true" /> Paste picture
      </Button>
      {msg && (
        <p role="alert" className="dz-clip-msg rounded-lg px-2 py-1 text-sm text-destructive">
          {msg}
        </p>
      )}
    </>
  );
}
