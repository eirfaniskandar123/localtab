import { readSettings } from "./css";
import type { UiSettings } from "./settings";
import { readVersion } from "./versions";

/** Reads the theme in a ui.css that someone opens, or says why it can't. The file stays in the browser. */
export async function openUiCss(file: File): Promise<{ problem: string } | { settings: UiSettings; version: number }> {
  if (file.size > 2_000_000) return { problem: "That file is too big to be a ui.css." };
  const text = await file.text();
  const settings = readSettings(text);
  if (!settings) return { problem: "That file has no Theme Builder settings. Choose a ui.css made with Theme Builder." };
  return { settings, version: readVersion(text) };
}
