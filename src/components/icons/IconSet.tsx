"use client";

import { Check, Download, ListChecks, X } from "lucide-react";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { CodeWindow } from "@/components/bootstrap/CodeWindow";
import { Rule } from "@/components/bootstrap/Rule";
import { Button } from "@/components/ui/button";
import { downloadBlob } from "@/lib/image/process";
import type { Icon } from "@/lib/icons/library";
import { LEGACY_NAMES } from "@/lib/icons/legacy-names";
import { findIcon, iconsByName, libraryIcons, newLines, pickedFile, pickedIcons, type Picks } from "@/lib/icons/picks";
import { PHOSPHOR_WEIGHTS, type PhosphorWeight } from "@/lib/icons/phosphor-meta";
import { WEIGHT_LABELS, phosphorName } from "@/lib/icons/phosphor";
import { SPRITE_FILE, spriteFile } from "@/lib/icons/sprite";
import { ICON_COMPONENT_SOURCE } from "@/lib/ui-theme/components/icon-source";
import { IconSvg } from "./shared";

export type Step = "pick" | "get" | "use";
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
    <dialog ref={ref} aria-label="Export icons" onClose={close} onClick={(e) => e.target === ref.current && close()} className="ic-dialog">
      <div className="ic-name">
        <h2>Export icons</h2>
        <button type="button" aria-label="Close" onClick={close} className="ic-x">
          <X aria-hidden="true" />
        </button>
      </div>
      <button type="button" onClick={choose} className="ic-choice">
        <ListChecks aria-hidden="true" />
        <span>
          <b>Choose icons</b>
          <span>Tick the ones you need, for a small file.</span>
        </span>
      </button>
      <div className="ic-whole">
        <p className="ic-small">Or take the whole library. Choose one weight or more.</p>
        <div role="group" aria-label="Weights for the whole library" className="ic-weights">
          {PHOSPHOR_WEIGHTS.map((w) => (
            <button key={w} type="button" aria-pressed={weights.includes(w)} onClick={() => toggleWeight(w)}>
              <span className="ic-box">
                <Check strokeWidth={3} aria-hidden="true" />
              </span>
              {WEIGHT_LABELS[w]}
            </button>
          ))}
        </div>
        <p className="ic-small">Names you&apos;ll write</p>
        <ul aria-label="Names you'll write" className="ic-write">
          {weights.map((w) => {
            const name = phosphorName(SAMPLE, w);
            const icon = findIcon(icons, name);
            return (
              <li key={w}>
                {icon ? <IconSvg icon={icon} size={20} /> : <i className="size-5" />}
                <code>{name}</code>
                <span>{WEIGHT_LABELS[w]}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <button
        type="button"
        disabled={loading}
        onClick={() => {
          downloadBlob(new Blob([all.file], { type: "image/svg+xml" }), SPRITE_FILE);
          setDone(true);
        }}
        className="ic-choice"
      >
        <Download aria-hidden="true" />
        <span>
          <b>
            Download all {all.count.toLocaleString("en")} icons{weights.length > 1 && ` in ${weights.length} weights`}
          </b>
          <span>{loading ? "Loading the icons…" : `One file, ${all.size}.${weights.includes("regular") ? "" : " It also has the regular icons the components use."}`}</span>
        </span>
      </button>
      {done && (
        <div className="ic-done">
          <p role="status" className="ic-good">
            Downloaded {SPRITE_FILE}.
          </p>
          <button type="button" onClick={howTo} className="ic-plain">
            How to use it
          </button>
        </div>
      )}
    </dialog>
  );
}

/** The file with the ticked icons, to download or to paste into your own. */
export function GetFile({ picks, icons, builtIn, add, remove, back, next }: { picks: Picks; icons: Icon[]; builtIn: string[]; add: (names: string[]) => void; remove: (name: string) => void; back: () => void; next: () => void }) {
  const ticked = useMemo(() => new Set(picks.names), [picks.names]);
  const byName = useMemo(() => iconsByName(icons), [icons]);
  const missing = builtIn.filter((n) => !ticked.has(n));
  const { file, size, count } = useFile(picks, icons);
  const lines = useMemo(() => newLines(picks, icons), [picks, icons]);
  const [done, setDone] = useState(false);
  const opened = Object.keys(picks.kept).length + picks.others.length > 0;
  const removed = Object.keys(picks.kept).some((n) => !ticked.has(n));
  return (
    <div className="bp-part ic-view !pt-0">
      <Rule />
      <div className="ic-two">
        <section aria-labelledby="ticked">
          <h2 id="ticked">{countText(count)}</h2>
          <ul className="ic-names">
            {picks.names.map((name) => {
              const icon = byName.get(name);
              return (
                <li key={name}>
                  <button type="button" aria-label={`Remove ${name}`} onClick={() => remove(name)}>
                    {icon && <IconSvg icon={icon} size={18} />}
                    {name}
                    <X aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
          {picks.others.length > 0 && (
            <p className="ic-small">
              Your file has {picks.others.length} {picks.others.length === 1 ? "symbol" : "symbols"} of your own. {picks.others.length === 1 ? "It stays" : "They stay"} in the download.
            </p>
          )}
          <p>File size {size}</p>
          {missing.length > 0 && (
            <>
              <p className="ic-small">
                Using the Laravel components? They draw {missing.length} {missing.length === 1 ? "icon" : "icons"} not in your list.
              </p>
              <button type="button" onClick={() => add(missing)} className="ic-plain">
                Add them
              </button>
            </>
          )}
          <button type="button" onClick={back} className="ic-plain">
            Tick more icons
          </button>
        </section>

        <div>
          <section aria-labelledby="new-file">
            <h2 id="new-file">Download a new file</h2>
            <p className="ic-small">For your first time, or to replace the file you have.</p>
            <Button
              disabled={!count && !picks.others.length}
              onClick={() => {
                downloadBlob(new Blob([file], { type: "image/svg+xml" }), SPRITE_FILE);
                setDone(true);
              }}
            >
              <Download aria-hidden="true" /> Download {SPRITE_FILE}
            </Button>
            {done && (
              <p role="status" className="ic-good">
                Downloaded. Next, use it.
              </p>
            )}
          </section>
          <section aria-labelledby="own-file">
            <h2 id="own-file">Or add to your file</h2>
            {lines ? (
              <>
                <p className="ic-small">
                  Copy these lines and paste them just above <code>&lt;/svg&gt;</code> at the end of your file.
                  {opened && " Icons your file already has are left out."}
                </p>
                <CodeWindow file="Lines to paste" code={lines} copy="Copy Lines to paste" />
              </>
            ) : (
              <p className="ic-small">{opened ? "Your file already has every ticked icon." : "Tick an icon first."}</p>
            )}
            {removed && <p className="ic-bad">You unticked an icon your file has. Download the file to take it out.</p>}
            <button type="button" onClick={next} className="ic-plain">
              Next: use it
            </button>
          </section>
        </div>
      </div>
    </div>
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
    <div className="bp-part ic-view !pt-0">
      <Rule />
      <div className="ic-two" style={{ "--n": 3 } as CSSProperties}>
        <section aria-labelledby="use-1">
          <h2 id="use-1">1. Save the files</h2>
          <p className="ic-small">Put the icon file in your public folder. Your page head needs no line for it. The file has to be on the same site as your pages.</p>
          <CodeWindow file="Where it goes" code={`public/${SPRITE_FILE}`} />
          <p className="ic-small">In Laravel, save the icon component once too. If you have an older one, replace it. Icons you saved one file each still work.</p>
          <details>
            <summary>The icon component</summary>
            <CodeWindow file="components/pt/icon.blade.php" code={ICON_COMPONENT_SOURCE} copy="Copy resources/views/components/pt/icon.blade.php" />
            <p className="ic-small mt-2.5">
              Save it as <code className="wrap-anywhere">resources/views/components/pt/icon.blade.php</code>.
            </p>
          </details>
        </section>
        <section aria-labelledby="use-2">
          <h2 id="use-2">2. Call an icon by name</h2>
          <CodeWindow file="In a button" code={'<x-pt.button icon="floppy-disk">Save</x-pt.button>'} copy="Copy the button" />
          <CodeWindow file="On its own" code={'<x-pt.icon name="floppy-disk" size="24" color="primary" />'} copy="Copy the icon" />
          <CodeWindow file="Without Blade" code={`<svg class="ui-icon" aria-hidden="true">\n  <use href="/${SPRITE_FILE}#ui-i-floppy-disk"></use>\n</svg>`} copy="Copy the HTML" />
        </section>
        <section aria-labelledby="use-3">
          <h2 id="use-3">3. Change it any time</h2>
          <dl>
            {PROPS.map(([name, text]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          <p className="ic-small">For another icon later, press Export icons and choose icons again. Open your file, tick the icon and download.</p>
        </section>
      </div>
    </div>
  );
}
