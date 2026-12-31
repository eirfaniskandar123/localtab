"use client";

import { Check, Download, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { downloadBlob } from "@/lib/image/process";
import type { Icon } from "@/lib/icons/library";
import { LEGACY_NAMES } from "@/lib/icons/legacy-names";
import { findIcon, iconsByName, libraryIcons, newLines, pickedFile, pickedIcons, type Picks } from "@/lib/icons/picks";
import { PHOSPHOR_WEIGHTS, type PhosphorWeight } from "@/lib/icons/phosphor-meta";
import { WEIGHT_LABELS, phosphorName } from "@/lib/icons/phosphor";
import { SPRITE_FILE, spriteFile } from "@/lib/icons/sprite";
import { ICON_COMPONENT_SOURCE } from "@/lib/ui-theme/components/icon-source";
import { Part, Window } from "./IconParts";
import { IconSvg } from "./shared";

export type Step = "pick" | "get" | "use";
export const STEPS: [Step, string][] = [
  ["pick", "1. Pick icons"],
  ["get", "2. Get the file"],
  ["use", "3. Use it"],
];

export const countText = (n: number) => (n === 1 ? "1 icon ticked" : `${n.toLocaleString()} icons ticked`);

/** The size of the file as it would download. */
function fileSize(file: string) {
  const kb = new Blob([file]).size / 1024;
  return kb < 1024 ? `${kb.toFixed(1)} KB` : `${(kb / 1024).toFixed(1)} MB`;
}

export function useFile(picks: Picks, icons: Icon[]) {
  return useMemo(() => {
    const file = pickedFile(picks, icons);
    return { file, size: fileSize(file), count: pickedIcons(picks, icons).length };
  }, [picks, icons]);
}

/** The icon shown beside each name in the export dialog. */
const SAMPLE = "floppy-disk";

/**
 * Export icons: pick your own, or take the whole library in one weight or several. `icons` is
 * everything loaded, in any weights. Each icon is in the file under its own name: heart is regular,
 * and the other weights say which they are (heart-fill).
 */
export function ExportDialog({ icons, weights, setWeights, builtIn, choose, howTo, close }: { icons: Icon[]; weights: PhosphorWeight[]; setWeights: (w: PhosphorWeight[]) => void; builtIn: string[]; choose: () => void; howTo: () => void; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [done, setDone] = useState(false);
  const lists = useMemo(() => weights.map((w) => icons.filter((i) => i.name === phosphorName(i.base!, w))), [icons, weights]);
  /** A chosen weight is still loading. */
  const loading = lists.some((l) => l.length === 0);
  const all = useMemo(() => {
    const regular = icons.filter((i) => i.name === i.base);
    const file = spriteFile(libraryIcons(lists.flat(), regular, [...builtIn, ...Object.keys(LEGACY_NAMES)]));
    return { file, size: fileSize(file), count: regular.length };
  }, [icons, lists, builtIn]);
  const toggleWeight = (w: PhosphorWeight) => {
    const next = PHOSPHOR_WEIGHTS.filter((x) => (x === w ? !weights.includes(w) : weights.includes(x)));
    // A file needs at least one weight.
    if (!next.length) return;
    setWeights(next);
    setDone(false);
  };
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} aria-label="Export icons" onClose={close} onClick={(e) => e.target === ref.current && close()} className="ic-export-box">
      <div className="ic-export-top">
        <h2>Export icons</h2>
        <button type="button" className="ic-close" aria-label="Close" onClick={close}>
          <X aria-hidden="true" />
        </button>
      </div>
      <section>
        <h3>Only the ones you need</h3>
        <p>Tick them in the list. Your file stays small.</p>
        <Button variant="outline" onClick={choose}>
          Choose icons
        </Button>
      </section>
      <section>
        <h3>The whole library</h3>
        <p>Choose one weight or more. Below them are the names you write.</p>
        <div role="group" aria-label="Weights for the whole library" className="ic-weights">
          {PHOSPHOR_WEIGHTS.map((w) => (
            <button key={w} type="button" aria-pressed={weights.includes(w)} onClick={() => toggleWeight(w)}>
              <i aria-hidden="true">
                <Check strokeWidth={3} />
              </i>
              {WEIGHT_LABELS[w]}
            </button>
          ))}
        </div>
        <ul aria-label="Names you'll write" className="ic-names">
          {weights.map((w) => {
            const name = phosphorName(SAMPLE, w);
            const icon = findIcon(icons, name);
            return (
              <li key={w}>
                <span>{icon && <IconSvg icon={icon} size={20} />}</span>
                <code>{name}</code>
              </li>
            );
          })}
        </ul>
        <Button
          className="ic-all"
          disabled={loading}
          onClick={() => {
            downloadBlob(new Blob([all.file], { type: "image/svg+xml" }), SPRITE_FILE);
            setDone(true);
          }}
        >
          <Download aria-hidden="true" />
          <span>
            Download all {all.count.toLocaleString()} icons{weights.length > 1 && ` in ${weights.length} weights`} · {loading ? "loading…" : all.size}
          </span>
        </Button>
        {!weights.includes("regular") && <p>It also has the regular icons the components use.</p>}
        {done && (
          <div className="ic-done">
            <p role="status">Downloaded {SPRITE_FILE}.</p>
            <Button variant="outline" className="h-9 px-3" onClick={howTo}>
              How to use it
            </Button>
          </div>
        )}
      </section>
    </dialog>
  );
}

export function GetFile({ picks, icons, builtIn, add, remove, next }: { picks: Picks; icons: Icon[]; builtIn: string[]; add: (names: string[]) => void; remove: (name: string) => void; next: () => void }) {
  const ticked = useMemo(() => new Set(picks.names), [picks.names]);
  const byName = useMemo(() => iconsByName(icons), [icons]);
  const missing = builtIn.filter((n) => !ticked.has(n));
  const { file, size, count } = useFile(picks, icons);
  const lines = useMemo(() => newLines(picks, icons), [picks, icons]);
  const [done, setDone] = useState(false);
  const opened = Object.keys(picks.kept).length + picks.others.length > 0;
  const removed = Object.keys(picks.kept).some((n) => !ticked.has(n));
  return (
    <>
      <Part
        title={countText(count)}
        lead={
          <>
            File size <b>{size}</b>. Press an icon to take it out.
          </>
        }
      >
        <div className="ic-pad">
          <ul className="ic-chips">
            {picks.names.map((name) => {
              const icon = byName.get(name);
              return (
                <li key={name}>
                  <button type="button" aria-label={`Remove ${name}`} onClick={() => remove(name)}>
                    {icon && <IconSvg icon={icon} size={20} />}
                    {name}
                    <X aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
          {picks.others.length > 0 && (
            <p>
              Your file has {picks.others.length} {picks.others.length === 1 ? "symbol" : "symbols"} of your own. {picks.others.length === 1 ? "It stays" : "They stay"} in the download.
            </p>
          )}
          {missing.length > 0 && (
            <div className="ic-missing">
              <p>
                Using the Laravel components? They draw {missing.length} {missing.length === 1 ? "icon" : "icons"} not in your list.
              </p>
              <Button variant="outline" className="h-9 px-3" onClick={() => add(missing)}>
                Add them
              </Button>
            </div>
          )}
        </div>
      </Part>
      <Part title="Download a new file" lead="For your first time, or to replace the file you have.">
        <div className="ic-pad">
          <div className="ic-saves">
            <Button
              disabled={!count && !picks.others.length}
              onClick={() => {
                downloadBlob(new Blob([file], { type: "image/svg+xml" }), SPRITE_FILE);
                setDone(true);
              }}
            >
              <Download aria-hidden="true" /> Download {SPRITE_FILE}
            </Button>
            <Button variant="outline" onClick={next}>
              Next: use it
            </Button>
          </div>
          {done && <p role="status">Downloaded. Next, use it.</p>}
        </div>
      </Part>
      <Part
        title="Or add to your file"
        lead={
          <>
            Paste these lines just above <code>&lt;/svg&gt;</code> at the end of your file.
          </>
        }
      >
        <div className="ic-pad">
          {lines ? <Window file="Lines to paste" code={lines} copy="Copy Lines to paste" /> : <p>{opened ? "Your file already has every ticked icon." : "Tick an icon first."}</p>}
          {lines && opened && <p>Icons your file already has are left out.</p>}
          {removed && <p className="ic-warn">You unticked an icon your file has. Download the file to take it out.</p>}
        </div>
      </Part>
    </>
  );
}

const PROPS: [string, string][] = [
  ["name", "Any icon in your file. Change floppy-disk to trash and it swaps. For another weight, use its name, like floppy-disk-bold."],
  ["size", "Any number of pixels. Without it, the icon follows the text."],
  ["color", "A theme colour such as primary, or your own such as #6d28d9."],
  ["label", "Read out by screen readers. Give one when the icon stands alone."],
];

export function UseIt() {
  return (
    <>
      <Part n={1} title="Save the files" lead="Put the icon file in your public folder, on the same site as your pages. There is no line to add to your page head.">
        <div className="ic-pad">
          <ul className="ic-files">
            <li>
              <code>{`public/${SPRITE_FILE}`}</code>
              <span>Your icons</span>
            </li>
            <li>
              <code>resources/views/components/ui/icon.blade.php</code>
              <span>The icon component, only for Laravel</span>
            </li>
          </ul>
          <details className="ic-more">
            <summary>Show the icon component</summary>
            <div>
              <p>Save it once. If you have an older one, replace it. Icons you saved one file each still work.</p>
              <Window file="resources/views/components/ui/icon.blade.php" code={ICON_COMPONENT_SOURCE} copy="Copy the icon component" />
            </div>
          </details>
        </div>
      </Part>
      <Part n={2} title="Call an icon by its name" lead="The same names work in HTML and in Laravel Blade.">
        <div className="ic-pad">
          <h3>In HTML</h3>
          <Window file="page.html" copy="Copy the HTML" code={`<svg class="ui-icon" aria-hidden="true">\n  <use href="/${SPRITE_FILE}#ui-i-floppy-disk"></use>\n</svg>`} />
          <h3>In Blade</h3>
          <Window file="page.blade.php" copy="Copy the icon in Blade" code={'<x-ui.icon name="floppy-disk" size="24" color="primary" />'} />
          <h3>In a Blade button</h3>
          <Window file="page.blade.php" copy="Copy the button in Blade" code={'<x-ui.button icon="floppy-disk">Save</x-ui.button>'} />
        </div>
      </Part>
      <Part n={3} title="Change it any time" lead="Need another icon later? Choose icons again, open your file, tick the icon and download.">
        <div className="ic-pad">
          <dl className="ic-props">
            {PROPS.map(([name, text]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Part>
    </>
  );
}
