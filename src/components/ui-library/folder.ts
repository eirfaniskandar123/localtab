"use client";

import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_FOLDER, FOLDER_KEY, cleanFolder, inFolder } from "@/lib/ui-theme/folder";

const CHANGED = "localtab:component-folder";
/** Kept here too, for a browser that blocks storage. */
let last: string | null = null;

function read(): string {
  try {
    last = localStorage.getItem(FOLDER_KEY) ?? last;
  } catch {
    /* storage blocked: the choice lasts for this visit */
  }
  return last === null ? DEFAULT_FOLDER : cleanFolder(last);
}

export function setFolder(folder: string) {
  last = folder;
  try {
    localStorage.setItem(FOLDER_KEY, folder);
  } catch {
    /* storage blocked: the choice lasts for this visit */
  }
  window.dispatchEvent(new Event(CHANGED));
}

function listen(tell: () => void) {
  window.addEventListener(CHANGED, tell);
  window.addEventListener("storage", tell);
  return () => {
    window.removeEventListener(CHANGED, tell);
    window.removeEventListener("storage", tell);
  };
}

/** The folder someone keeps the components in, the same on every page. */
export const useFolder = () => useSyncExternalStore(listen, read, () => DEFAULT_FOLDER);

/** Puts the library's code in that folder: tags and paths. */
export function useInFolder() {
  const folder = useFolder();
  return useCallback((code: string) => inFolder(code, folder), [folder]);
}
