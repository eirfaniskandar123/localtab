"use client";

import { useEffect } from "react";

/** Old links to this page's setup sections (/components#setup, #editor) go to Add ui.css, where they are now. */
export function MovedSections() {
  useEffect(() => {
    if (location.hash === "#setup" || location.hash === "#editor") location.replace(`/components/install${location.hash}`);
  }, []);
  return null;
}
