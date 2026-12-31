"use client";

import { Download, Loader2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { FolderField } from "@/components/ui-library/FolderField";
import { useInFolder } from "@/components/ui-library/folder";
import { LazyFrame } from "@/components/ui-library/LazyFrame";
import { UI_JS_LINE, UI_JS_LINE_HTML } from "@/components/ui-library/ScriptSetup";
import { downloadBlob } from "@/lib/image/process";
import { componentFiles } from "@/lib/ui-theme/component-files";
import { type UiComponent, componentById } from "@/lib/ui-theme/components";
import { ORDER_MENU, askHtml, menuBlade, menuHtml, popUpBlade, popUpHtml } from "@/lib/ui-theme/components/actions";
import { btnBlade, btnHtml } from "@/lib/ui-theme/components/button";
import { START_HTML, check } from "@/lib/ui-theme/components/data-table";
import { TRY } from "@/lib/ui-theme/components/tries";
import { formatHtml } from "@/lib/ui-theme/format-html";
import { UI_RELEASE } from "@/lib/ui-theme/versions";
import { Code } from "./Code";
import { noLinks } from "./examples-of";
import { useLib } from "./library";
import { CodeChoice } from "./ShowIn";
import { PasteScript } from "./PasteScript";
import { Pick } from "./Pick";

export const LINK = `<link rel="stylesheet" href="{{ asset('css/ui.css') }}">`;
export const LINK_HTML = `<link rel="stylesheet" href="css/ui.css">`;

/** How it looks in a page someone has already: the page, with the lines to add and the ones they replace. */
interface InPage {
  /** What to call it in a sentence, when its name doesn't fit one. */
  noun?: string;
  /** It takes the whole width, where a button stands in the middle. */
  wide?: boolean;
  page: (code: string) => string;
  gone?: string;
  /** What the page needs from Laravel first. */
  data?: { title: string; text: string; file: string; code: string; add?: string };
  /** The page it goes in, without .blade.php. */
  view?: string;
  blade: string;
  html: string;
  /** It is the whole page: the head, the styles and the scripts are in it already. */
  whole?: boolean;
  /** What to show of it, when that isn't the HTML itself: a menu or a pop-up is drawn open. */
  preview?: string;
}
const inside = (code: string, by: number) => code.replace(/^(?=.)/gm, " ".repeat(by)).trimStart();
const isBlade = (code: string) => code.startsWith("<x-");
const ORDERS_ROUTE = `Route::get('/orders', fn () => view('orders', ['orders' => Order::latest()->get()]));`;
const SAVE_ROUTE = `Route::post('/orders', function () {\n    // … save the order …\n    return back()->with('success', 'Order #1042 is saved.');\n});`;
/** In the layout, so every page shows what a route or a controller sends. */
const SENDS: InPage["data"] = { title: "Send a message", text: "Do this where you save something: in a route like this one, or in a controller. The message shows on the page that opens next.", file: "routes/web.php", code: SAVE_ROUTE, add: `    return back()->with('success', 'Order #1042 is saved.');` };
const PAGED_ROUTE = `Route::get('/orders', fn () => view('orders', ['orders' => Order::latest()->paginate(10)]));`;
/** Among the other links of a sidebar. */
const inSidebar = (code: string) => (isBlade(code) ? `<x-ui.sidebar>\n    ${inside(code, 4)}\n    …\n</x-ui.sidebar>` : `<nav class="ui-sidebar" aria-label="Sidebar">\n    ${inside(code, 4)}\n    …\n</nav>`);
const OLD_BUTTON = `<button type="submit" class="btn btn-primary">Save order</button>`;
const LOG_OUT = componentById("dropdown-item")!.examples[0].html.match(/<li>\s*<form[^]*?<\/li>/)![0];
const IN_PAGE: Record<string, InPage> = {
  button: {
    page: (code) => `<form method="post" action="/orders">\n    …\n    ${OLD_BUTTON}\n    ${code}\n</form>`,
    gone: OLD_BUTTON,
    blade: btnBlade({ label: "Save order", type: "submit" }),
    html: btnHtml({ label: "Save order", type: "submit" }),
  },
  "data-table": {
    wide: true,
    page: (code) => (code.startsWith("<x-") ? `@extends('layouts.app')\n\n@section('content')\n${code.replace(/^/gm, "    ")}\n@endsection` : code),
    data: {
      title: "Send your list to the page",
      text: "Any list works. There is no search or page number to handle here: the table does that.",
      file: "routes/web.php",
      code: `use App\\Models\\Order;\n\n${ORDERS_ROUTE}`,
      add: ORDERS_ROUTE,
    },
    blade: componentById("data-table")!.basic!.code,
    html: START_HTML,
  },
  "button-group": {
    page: (code) => `<h1>Orders</h1>\n${code}\n<div id="orders">…</div>`,
    blade: componentById("button-group")!.examples[0].blade,
    html: componentById("button-group")!.examples[0].html,
  },
  dropdown: {
    noun: "menu",
    page: (code) => `<div class="d-flex align-items-center gap-3">\n    <h1>Order #1042</h1>\n    ${inside(code, 4)}\n</div>`,
    blade: menuBlade({ label: "Actions", lines: ORDER_MENU }),
    html: menuHtml({ label: "Actions", lines: ORDER_MENU }),
    preview: `<div style="padding-bottom:12rem">${menuHtml({ label: "Actions", lines: ORDER_MENU }, true)}</div>`,
  },
  "dropdown-item": {
    noun: "menu line",
    page: (code) =>
      isBlade(code)
        ? `<x-ui.dropdown label="Account">\n    <x-ui.dropdown-item href="/profile">Profile</x-ui.dropdown-item>\n    ${inside(code, 4)}\n</x-ui.dropdown>`
        : `<div class="dropdown">\n    <button type="button" class="ui-btn" data-bs-toggle="dropdown" aria-expanded="false">Account</button>\n    <ul class="dropdown-menu ui-menu">\n        <li><a class="dropdown-item" href="/profile">Profile</a></li>\n        ${inside(code, 8)}\n    </ul>\n</div>`,
    blade: `<x-ui.dropdown-item href="/logout" method="POST" icon="sign-out">Log out</x-ui.dropdown-item>`,
    html: LOG_OUT,
    preview: `<ul class="dropdown-menu ui-menu show position-static"><li><a class="dropdown-item" href="#">Profile</a></li>${LOG_OUT}</ul>`,
  },
  modal: {
    noun: "pop-up",
    page: (code) => `<h1>Order #1042</h1>\n<p>12 Jalan Bunga</p>\n${code}`,
    blade: popUpBlade({ inside: "form" }),
    html: popUpHtml({ inside: "form" }),
    preview: componentById("modal")!.examples[0].preview,
  },
  "confirm-delete": {
    noun: "delete button",
    wide: true,
    page: (code) =>
      isBlade(code)
        ? `@foreach ($orders as $order)\n    <tr>\n        <td>#{{ $order->number }}</td>\n        <td class="text-end">\n            ${inside(code, 12)}\n        </td>\n    </tr>\n@endforeach`
        : `<tr>\n    <td>#1042</td>\n    <td class="text-end">\n        ${inside(code, 8)}\n    </td>\n</tr>`,
    blade: `<x-ui.confirm-delete :action="route('orders.destroy', $order)" :title="'Delete order #' . $order->number . '?'" size="sm" icon-only>\n    The order and its items will be deleted. You can't undo this.\n</x-ui.confirm-delete>`,
    html: askHtml({ size: "sm", iconOnly: true }),
    // Three rows of the list. The question opens in the part to try it in, where there is room for it.
    preview: `<table class="ui-table"><tbody>${["#1042", "#1041", "#1040"].map((n) => `<tr><td>${n}</td><td class="text-end">${btnHtml({ label: "Delete", variant: "soft", color: "danger", size: "sm", icon: "trash", iconOnly: true })}</td></tr>`).join("")}</tbody></table>`,
  },
};
IN_PAGE.offcanvas = {
  page: (code) => `<h1>Orders</h1>\n${code}\n<table class="ui-table">…</table>`,
  blade: componentById("offcanvas")!.examples[0].blade,
  html: componentById("offcanvas")!.examples[0].html,
  preview: componentById("offcanvas")!.examples[0].preview,
};
const SAVE = btnHtml({ label: "Save", type: "submit" });
/** A form input goes in a form of your own. */
function inForm(c: UiComponent): InPage {
  const { html, blade } = TRY[c.id].make(TRY[c.id].start);
  const files = c.id === "file" ? ' enctype="multipart/form-data"' : "";
  return {
    page: (code) => (isBlade(code) ? `<form method="POST" action="{{ route('orders.store') }}"${files}>\n    @csrf\n    ${inside(code, 4)}\n    <button type="submit" class="ui-btn">Save</button>\n</form>` : `<form method="post" action="/orders"${files}>\n    ${inside(code, 4)}\n    <button type="submit" class="ui-btn">Save</button>\n</form>`),
    blade,
    html,
    preview: `<div class="d-grid gap-3" style="width:min(100%,22rem)">${html}<div>${SAVE}</div></div>`,
  };
}
/** Where a part of a table goes. ui.js looks for the bar, the columns and the rows per page in the box around the table. */
const yours = (rows = "…") => `<table class="ui-table">\n    ${inside(rows, 4)}\n</table>`;
const inBox = (...parts: string[]) => `<div class="ui-dt" id="orders" data-ui-dt>\n${parts.map((p) => `    ${inside(p, 4)}`).join("\n")}\n</div>`;
/** The form the chips and the footer belong to. */
const finder = (code: string, blade: string) => (isBlade(code) ? `<x-ui.table-toolbar id="orders" ${blade} />` : '<form id="orders-find" method="get" action="/orders" class="ui-dt-toolbar" data-ui-toolbar>…</form>');
/** A row that can be ticked. Without one, the bar for the ticked rows never shows. */
const tickRow = (code: string) => (isBlade(code) ? inRows('<tr>\n    <x-ui.row-check id="orders" :value="$order->id" label="Select order {{ $order->number }}" />\n    <td>#{{ $order->number }}</td>\n</tr>') : `<tr>\n    <td class="ui-cell-check">${check("Select order #1052", 'name="ids[]" value="1052" form="orders-bulk" data-ui-select')}</td>\n    <td>#1052</td>\n</tr>`);
const inRows = (code: string) => `@foreach ($orders as $order)\n    ${inside(code, 4)}\n@endforeach`;
const inCell = (code: string, cell: string) => `<tr>\n    <td>${isBlade(code) ? "#{{ $order->number }}" : "#1052"}</td>\n    <td${cell}>\n        ${inside(code, 8)}\n    </td>\n</tr>`;
/** A whole page in plain HTML. In Laravel, the layout has these lines in its own file. */
const wholePage = (title: string) => (code: string) =>
  isBlade(code)
    ? code
    : `<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title}</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css">
    ${LINK_HTML}
    <script>document.documentElement.dataset.bsTheme = localStorage.getItem('theme') || 'light';</script>
</head>
<body>
    ${inside(code, 4)}
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>`;
const AROUND: Record<string, Partial<InPage>> = {
  layout: { whole: true, page: wholePage("Orders · Order desk") },
  "auth-layout": { whole: true, view: "auth/login", page: wholePage("Log in · Order desk") },
  "page-header": { wide: true, page: (code) => `${code}\n<table class="ui-table">…</table>` },
  divider: { page: (code) => (isBlade(code) ? `<x-ui.button type="submit" block>Log in</x-ui.button>\n${code}\n<x-ui.button variant="outline" color="secondary" block href="/auth/google">Continue with Google</x-ui.button>` : `<button type="submit" class="ui-btn ui-btn-block">Log in</button>\n${code}\n<a href="/auth/google" class="ui-btn ui-btn-outline ui-btn-secondary ui-btn-block">Continue with Google</a>`) },
  "table-toolbar": { page: (code) => inBox(code, yours()) },
  "filter-chips": { page: (code) => inBox(finder(code, ':filters="…"'), code, yours()) },
  "bulk-actions": { page: (code) => inBox(code, yours(tickRow(code))) },
  "row-check": { page: (code) => (code.startsWith("<table") ? code : inRows(code)) },
  "column-picker": { page: (code) => inBox(code, yours('<thead>\n    <tr>\n        <th scope="col">Order</th>\n        <th scope="col" data-column="date">Date</th>\n        <th scope="col" data-column="payment">Payment</th>\n    </tr>\n</thead>\n…')) },
  "row-actions": { page: (code) => (isBlade(code) ? inRows(inCell(code, ' class="ui-cell-actions"')) : inCell(code, ' class="ui-cell-actions"')) },
  person: { page: (code) => (isBlade(code) ? inRows(inCell(code, "")) : inCell(code, "")), blade: `<x-ui.person :name="$order->name" :email="$order->email" />` },
  // On every page, so no link is always the current one: each marks itself.
  navbar: { wide: true, view: "layouts/app", blade: componentById("navbar")!.examples[0].blade.replace(" active", ""), page: (code) => `<body>\n    ${inside(code, 4)}\n    <main class="container py-4">${isBlade(code) ? "@yield('content')" : "…"}</main>\n</body>` },
  "nav-link": { page: inSidebar },
  "nav-group": { page: inSidebar },
  breadcrumb: { page: (code) => `${code}\n<h1>Edit order #1042</h1>` },
  tabs: { page: (code) => `<h1>Order #1042</h1>\n${code}\n<p>…</p>` },
  steps: { page: (code) => `${code}\n<form method="post" action="/orders">\n    …\n</form>` },
  pagination: {
    page: (code) => `<table class="ui-table">…</table>\n${code}`,
    data: { title: "Get one page of the list", text: "Laravel reads the page number from the address, like /orders?page=2.", file: "routes/web.php", code: `use App\\Models\\Order;\n\n${PAGED_ROUTE}`, add: PAGED_ROUTE },
  },
  alert: { page: (code) => `<h1>Batik shirt</h1>\n${code}\n<p>…</p>` },
  flash: { view: "layouts/app", data: SENDS, page: (code) => `<body>\n    <main class="container py-4">\n        ${inside(code, 8)}\n        ${isBlade(code) ? "@yield('content')" : "…"}\n    </main>\n</body>` },
  toast: { wide: true, view: "layouts/app", data: SENDS, blade: `<x-ui.toast color="success" session="success" />`, preview: `<div style="max-width:22rem;margin-inline:auto">${componentById("toast")!.examples[0].preview}</div>`, page: (code) => `<body>\n    <main class="container py-4">${isBlade(code) ? "@yield('content')" : "…"}</main>\n    ${inside(code, 4)}\n</body>` },
  // The hint is held open here, with room above it.
  tooltip: { preview: `<div style="padding-top:2.5rem">${componentById("tooltip")!.examples[0].html.replace('class="ui-tooltip', 'class="ui-tooltip ui-tooltip-open')}</div>` },
  spinner: { preview: componentById("spinner")!.examples[0].html.match(/<span class="ui-spinner ui-spinner-lg[^]*?<\/span><\/span>/)![0], page: (code) => `<div id="orders">\n    ${inside(code, 4)}\n</div>` },
  skeleton: { preview: `<div style="width:min(100%,26rem)">${componentById("skeleton")!.examples[0].html}</div>`, page: (code) => `<div id="comments" aria-busy="true">\n    ${inside(code, 4)}\n</div>` },
  "table-footer": { page: (code) => inBox(finder(code, 'search="Search orders"'), yours(), code) },
};
/** A chart with its route: dummy rows first, so it works before there is a database behind it. */
function aChart(c: UiComponent): InPage {
  const [route, tag] = c.usage!.split(/\n\{\{-- resources\/views\/[^\n]*--\}\}\n/);
  return {
    wide: true,
    view: `${c.id}-demo`,
    page: (code) => (code.includes("<x-") ? `@extends('layouts.app')\n\n@section('content')\n${code.replace(/^(?=.)/gm, "    ")}\n@endsection` : code),
    data: {
      title: "Send your numbers to the page",
      text: "These rows are only to see it work. After that, get them from your database.",
      file: "routes/web.php",
      code: route.replace(/^\/\/[^\n]*\n/, "").trim(),
    },
    blade: tag.trim(),
    html: c.usagePreview!.html,
  };
}
/** Anything else is as it is in the part to try it in. */
function asTried(c: UiComponent): InPage {
  const t = TRY[c.id];
  const { html, blade } = t.make(t.start);
  const drawn = t.draw?.(html, t.start) ?? html;
  return { page: (code) => code, blade, html, wide: t.room === "none", preview: t.room === "none" || t.middle || c.id === "badge" ? drawn : `<div style="width:min(100%,${t.room ?? "28rem"})">${drawn}</div>`, ...AROUND[c.id] };
}
const inPage = (c: UiComponent): InPage => IN_PAGE[c.id] ?? (c.id in TRY ? (c.group === "forms" ? inForm(c) : c.group === "charts" ? aChart(c) : asTried(c)) : null) ?? { page: (code) => code, blade: c.basic?.code ?? c.examples[0].blade, html: c.examples[0].html, preview: c.examples[0].preview };
/** Menus, pop-ups and the like open with Bootstrap's own JavaScript. */
const opensWithBootstrap = (c: UiComponent) => c.examples.some((e) => /data-bs-(toggle|dismiss)/.test(e.html));

/** The component's own files, one at a time, and all of them as a zip. */
function Files({ c }: { c: UiComponent }) {
  const mine = useInFolder();
  const files = useMemo(() => componentFiles(c).filter((f) => f.inZip), [c]);
  const [pick, setPick] = useState(files[0].label);
  const [zipping, setZipping] = useState(false);
  const file = files.find((f) => f.label === pick) ?? files[0];
  const zip = async () => {
    setZipping(true);
    try {
      const { default: JSZip } = await import("jszip");
      const z = new JSZip();
      for (const f of files) z.file(mine(f.path), mine(f.code));
      downloadBlob(await z.generateAsync({ type: "blob" }), `${c.id}-files.zip`);
    } finally {
      setZipping(false);
    }
  };
  /** With this many, nobody copies them one by one. */
  const many = files.length > 3;
  const all = (
    <p className="cx-links">
      <button type="button" onClick={zip} disabled={zipping}>
        {zipping ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />} Download all {files.length} files (.zip)
      </button>
    </p>
  );
  return (
    <>
      <FolderField tag={c.tag} file={many ? undefined : file.label} className="cx-folder" />
      {many && all}
      <Code name={files.length > 1 ? <Pick label="File" value={file.label} options={files.map((f) => [f.label, f.label] as const)} onPick={setPick} /> : <span>{file.label}</span>} code={file.code} copy={`Copy ${file.label}`} />
      {files.length > 1 && !many && all}
    </>
  );
}

/** From nothing to the component on a page, in the order people do it: link ui.css, save the file, write the tag. */
export function SetUp({ id }: { id: string }) {
  const c = componentById(id)!;
  const lib = useLib();
  const html = lib.lang === "html";
  const icons = componentFiles(c).find((f) => f.section === "Icons")?.icons;
  const parts = componentFiles(c).filter((f) => f.inZip).length;
  const use = inPage(c);
  const tag = html ? formatHtml(use.html) : use.blade;
  const page = use.page(tag);
  const lines = [html ? LINK_HTML : LINK, ...(c.script ? [html ? UI_JS_LINE_HTML : UI_JS_LINE] : [])].join("\n");
  const name = use.noun ?? c.name.toLowerCase();
  const bootstrapJs = !use.whole && opensWithBootstrap(c);
  /** A layout loads ui.js for every page in it, also when it has nothing for it itself. */
  const script = !!c.script || (!!use.whole && !html);
  return (
    <>
      <div className="cx-way">
        <CodeChoice label="Your project uses" />
        <p>{html ? "Plain HTML needs no component file: copy the HTML and it works." : "For Laravel. You save the component once, then use it by its name."}</p>
      </div>
      <ol className="cx-steps">
        <li>
          <h3>{use.whole ? "Save" : "Link"} {script ? "ui.css and ui.js" : "ui.css"} once</h3>
          <p>
            Save {script ? "them" : "it"} in <code>{html ? "css" : "public/css"}</code>
            {script && (
              <>
                {" "}
                and <code>{html ? "js" : "public/js"}</code>
              </>
            )}
            {use.whole
              ? `. The ${html ? "page" : "file"} below loads ${script ? "them" : "it"} and Bootstrap, so there is no line to add.`
              : `, then add the lit ${c.script ? "lines" : "line"} to your ${html ? "page" : "layout"}. If another component uses ${c.script ? "them" : "it"} already, skip this step.`}
          </p>
          <p className="cx-links">
            <a href="/ui.css" download="ui.css">
              <Download aria-hidden="true" /> ui.css (default look)
            </a>
            {script && (
              <a href="/ui.js" download="ui.js">
                <Download aria-hidden="true" /> ui.js {UI_RELEASE}
              </a>
            )}
            <Link href="/theme-builder">Make your own look</Link>
          </p>
          {!use.whole && (
            <Code
              name={<span>{html ? "your-page.html" : "resources/views/layouts/app.blade.php"}</span>}
              code={`<head>\n    … your Bootstrap line …\n${lines.replace(/^/gm, "    ")}\n</head>`}
              add={lines}
              copy={c.script ? "Copy the ui.css and ui.js lines" : "Copy the ui.css line"}
            />
          )}
          {bootstrapJs && (
            <p>
              {c.id === "alert" ? "Its close button works" : "It opens"} with Bootstrap&apos;s own JavaScript, <code>bootstrap.bundle.min.js</code>. Your {html ? "page" : "layout"} needs that file{c.id === "alert" ? " if you use that button" : " too"}.
            </p>
          )}
          {c.script && (
            <>
              <p>
                Do you add content later, with Livewire or fetch? Call <code>uiEnhance(element)</code> after it.
              </p>
              <PasteScript />
            </>
          )}
        </li>
        {!html && (
          <li id="files">
            <h3>Save the {name}</h3>
            <p>{parts === 1 ? "It is one file. Make it in your components folder and paste this in." : parts > 3 ? `It is ${parts} files. Download them together, and unzip them in your project's main folder.` : `It is ${parts} files. Make them in your components folder and paste these in.`}</p>
            <Files c={c} />
            {icons && (
              <p>
                The examples use {icons.length} {icons.length === 1 ? "icon" : "icons"}. <Link href={`/icons?add=${icons.join(",")}`}>Get them as one file</Link> and save it in <code>public</code>. Without it, the icons show blank.
              </p>
            )}
          </li>
        )}
        {!html && use.data && (
          <li>
            <h3>{use.data.title}</h3>
            <p>{use.data.text}</p>
            <Code name={<span>{use.data.file}</span>} code={use.data.code} add={use.data.add} copy="Copy the route" />
          </li>
        )}
        <li>
          <h3>{html ? (use.whole ? "Make your page" : "Paste it in your page") : "Write it in your page"}</h3>
          <p>
            {use.gone ? `The lit line takes the place of your old ${name}, the red one.` : use.whole ? (html ? "This is the whole file." : "It goes around everything in the page.") : "Put it where you want it."} The words and the <a href="#options">options</a> are yours to change.
          </p>
          <div className="cx-result">
            <Code name={<span>{html ? "your-page.html" : `resources/views/${use.view ?? "orders"}.blade.php`}</span>} code={page} add={use.whole || page === tag ? undefined : tag} gone={use.gone} copy={`Copy the ${name}`} />
            {/* A calendar has no room to open here. It does in the part to try it in. */}
            <div data-mode={lib.mode} style={{ backgroundColor: lib.ground }} inert={use.whole || (c.script && c.id in TRY)}>
              <span>On your page</span>
              <LazyFrame title={`${c.name} on your page`} html={noLinks(use.preview ?? use.html)} theme={{ css: `${lib.exampleCss}\nbody>.p-4{${use.wide ? "" : "display:grid;justify-items:center;"}padding:12px!important}`, mode: lib.mode, font: lib.font }} minHeight={62} live />
            </div>
          </div>
        </li>
      </ol>
    </>
  );
}
