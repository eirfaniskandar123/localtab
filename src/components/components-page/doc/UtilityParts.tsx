"use client";

import { ChevronDown, CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { type CSSProperties, useEffect, useState } from "react";
import { BootstrapFrame } from "@/components/ui-library/BootstrapFrame";
import { CopyCode } from "@/components/ui-library/Code";
import { DEVICE_WIDTHS, type Device, DeviceFrame } from "@/components/ui-library/DeviceFrame";
import { LazyFrame, previewBody } from "@/components/ui-library/LazyFrame";
import { ScreenSwitch } from "@/components/ui/icon-switch";
import { formatHtml } from "@/lib/ui-theme/format-html";
import { BREAKPOINT_NAMES, type UtilityGroup } from "@/lib/ui-theme/settings";
import { utilityFromOldId, utilityHref } from "@/lib/ui-theme/utility-pages";
import { Code } from "./Code";
import { noLinks } from "./examples-of";
import { useLib } from "./library";
import { Part } from "./parts";
import { LookChoice } from "./ShowIn";
import { type UtilityPart, topicOf } from "./utility-topics";

/** What a page of utilities is about, with the numbers of the ui.css it is shown in. */
export const UtilityLead = ({ slug }: { slug: string }) => topicOf(slug, useLib().theme.settings).intro;

/** Your ui.css can leave a group out. Then the examples have nothing to show. */
export function LeftOut({ group, what = "these" }: { group?: UtilityGroup; what?: string }) {
  const { theme } = useLib();
  if (!group || theme.settings.utilities[group]) return null;
  return (
    <div className="cx-notes">
      <p>
        <CircleAlert aria-hidden="true" />
        {theme.label} leaves {what} out. Turn them on in Theme Builder&apos;s Export step.
      </p>
    </div>
  );
}

const NAME = <span className="cx-name">HTML</span>;

function Example({ part, title, html }: { part: UtilityPart; title: string; html: string }) {
  const lib = useLib();
  const code = formatHtml(html);
  // The HTML of every shade is ninety lines of the same, so it opens when someone wants it.
  const long = code.split("\n").length > 40;
  const [open, setOpen] = useState(!long);
  const copy = `Copy the ${title.toLowerCase()} example`;
  return (
    <div className="cx-card">
      <div className="cx-show" data-mode={lib.mode} style={{ "--ground": lib.ground } as CSSProperties}>
        <LazyFrame title={title} html={noLinks(html)} theme={{ css: lib.exampleCss, mode: lib.mode, font: lib.font }} minHeight={part.minHeight} live />
      </div>
      {long && (
        <div className="cx-do">
          <button type="button" aria-expanded={open} aria-controls={`${part.id}-code`} aria-label={`Code for ${title}`} onClick={() => setOpen(!open)}>
            Code
            <ChevronDown aria-hidden="true" />
          </button>
          {!open && <CopyCode text={code} label={copy} className="cx-plain" />}
        </div>
      )}
      {open && <Code id={`${part.id}-code`} name={NAME} code={code} copy={copy} />}
    </div>
  );
}

/** An example that changes with the screen. The names of the screens it has reached are lit. */
function Screens({ title, html }: { title: string; html: string }) {
  const lib = useLib();
  const [device, setDevice] = useState<Device>("tablet");
  const width = DEVICE_WIDTHS[device];
  const from = lib.theme.settings.breakpoints;
  return (
    <div className="cx-card">
      <div className="cx-bar">
        <ul className="cx-prefixes" aria-label="Which screen sizes apply">
          {BREAKPOINT_NAMES.map((bp) => (
            <li key={bp} data-on={width >= from[bp] ? "" : undefined}>
              <code>{bp}:</code> {from[bp]}
              <span className="sr-only">{width >= from[bp] ? " applies" : " doesn't apply"}</span>
            </li>
          ))}
        </ul>
        <ScreenSwitch value={device} onPick={setDevice} />
      </div>
      <div className="cx-show" data-mode={lib.mode} data-device="" style={{ "--ground": lib.ground } as CSSProperties}>
        <DeviceFrame width={width} className="">
          <BootstrapFrame title={`${title} preview`} body={previewBody(html)} themeCss={lib.exampleCss} mode={lib.mode} font={lib.font} fit minHeight={120} live />
        </DeviceFrame>
      </div>
      <Code name={NAME} code={formatHtml(html)} copy={`Copy the ${title.toLowerCase()} example`} />
    </div>
  );
}

export function ClassTable({ rows, head = ["Class", "What it does"], plain }: { rows: [string, string][]; head?: [string, string]; /** The first column is words, not classes. */ plain?: boolean }) {
  return (
    <table className="cx-card cx-options cx-classes">
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, what]) => (
          <tr key={name}>
            <th scope="row">{plain ? name : <code>{name}</code>}</th>
            <td>{what}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The parts of a utility page, one after another: an example with its code, or the list of its classes. */
export function UtilityParts({ slug }: { slug: string }) {
  const { theme } = useLib();
  return topicOf(slug, theme.settings).parts.map((p) => (
    <Part key={p.id} id={p.id} title={p.title} text={p.text}>
      <LeftOut group={p.needs} what="the building blocks" />
      {p.html && (p.screens ? <Screens title={p.frame!} html={p.html} /> : <Example part={p} title={p.frame!} html={p.html} />)}
      {p.rows && <ClassTable rows={p.rows} head={p.head} />}
    </Part>
  ));
}

/** The page about screen sizes has no part to try above its examples, so the look is picked on its own. */
export const Look = () => (
  <div className="cx-card">
    <LookChoice />
  </div>
);

/** Old links to the one page Utilities was (/components/utilities#gradients) open the page that part moved to. */
export function OldLinks() {
  const router = useRouter();
  useEffect(() => {
    const page = utilityFromOldId(decodeURIComponent(window.location.hash.slice(1)));
    if (page) router.replace(utilityHref(page.slug));
  }, [router]);
  return null;
}

/** On the overview: whether your ui.css has these. */
export function NotIn({ group }: { group?: UtilityGroup }) {
  const { theme } = useLib();
  return group && !theme.settings.utilities[group] ? <small>Not in {theme.label}</small> : null;
}
