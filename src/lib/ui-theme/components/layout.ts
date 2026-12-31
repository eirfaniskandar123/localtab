import { btnBlade, btnHtml } from "./button";
import { fieldHtml } from "./forms";
import { svg } from "./icons";

import type { UiComponent } from "./types";

/** The <head> both page layouts share. */
const HEAD = `    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>{{ $title ? $title . ' · ' : '' }}{{ config('app.name') }}</title>
    {{-- Bootstrap, then ui.css and ui.js. With Vite, load Bootstrap with @vite instead of the two CDN lines. --}}
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css">
    <link rel="stylesheet" href="{{ asset('css/ui.css') }}">
    <script src="{{ asset('js/ui.js') }}" defer></script>
    <script>document.documentElement.dataset.bsTheme = localStorage.getItem('theme') || 'light';</script>
    {{ $head }}`;
const BS_JS = `<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>`;

const lines = (...parts: (string | false | undefined)[]) => parts.filter((p): p is string => typeof p === "string").join("\n");
const inside = (code: string, by: number) => code.replace(/^(?=.)/gm, " ".repeat(by)).trimStart();

// ---- Page header ----
const EXPORT = { label: "Export", variant: "outline", color: "secondary", icon: "download" } as const;
const NEW_ORDER = { label: "New order", icon: "plus" } as const;
export interface Header {
  title: string;
  text?: string;
  /** How many buttons: the main one is always the last. */
  buttons: 0 | 1 | 2;
}
const headerButtons = (h: Header) => (h.buttons === 2 ? [EXPORT, NEW_ORDER] : h.buttons ? [NEW_ORDER] : []);
export function headerHtml(h: Header): string {
  const buttons = headerButtons(h);
  return lines(
    `<div class="ui-page-header">\n  <div>\n    <h1 class="ui-page-title">${h.title}</h1>`,
    h.text && `    <p class="ui-page-text">${h.text}</p>`,
    "  </div>",
    buttons.length > 0 && lines('  <div class="ui-page-actions">', ...buttons.map((b) => `    ${btnHtml(b)}`), "  </div>"),
    "</div>",
  );
}
export function headerBlade(h: Header): string {
  const [buttons, tag] = [headerButtons(h), `<x-ui.page-header title="${h.title}"${h.text ? ` description="${h.text}"` : ""}`];
  return buttons.length ? lines(`${tag}>`, "    <x-slot:actions>", ...buttons.map((b) => `        ${btnBlade(b)}`), "    </x-slot:actions>", "</x-ui.page-header>") : `${tag} />`;
}

export const PAGE_HEADER: UiComponent = {
  id: "page-header",
  name: "Page header",
  group: "layout",
  tag: "x-ui.page-header",
  lede: "The title row at the top of a page, with buttons on the right.",
  uses: ["button"],
  examples: [
    {
      id: "basic",
      title: "With a button",
      text: "A <code>title</code>, an optional <code>description</code>, and buttons in the <code>actions</code> slot. Every page gets the same heading size and spacing.",
      blade: headerBlade({ title: "Orders", text: "12 waiting to ship", buttons: 2 }),
      html: headerHtml({ title: "Orders", text: "12 waiting to ship", buttons: 2 }),
    },
  ],
  options: [
    ["title", "required", "The page's heading, an <code>&lt;h1&gt;</code>."],
    ["description", "none", "One line under the heading."],
    ["actions (slot)", "none", "Buttons on the right. On phones they wrap under the title."],
  ],
  a11y: ["<b>One h1.</b> The title is the page's only <code>&lt;h1&gt;</code>."],
  source: `{{-- Page header: <x-ui.page-header title="Orders">…</x-ui.page-header>. Docs: /components/page-header --}}
@props(['title', 'description' => null, 'actions' => null])

<div {{ $attributes->class(['ui-page-header']) }}>
    <div>
        <h1 class="ui-page-title">{{ $title }}</h1>
        @if ($description)
            <p class="ui-page-text">{{ $description }}</p>
        @endif
    </div>
    @if ($actions)
        <div class="ui-page-actions">{{ $actions }}</div>
    @endif
</div>
`,
};

// ---- Page layout ----
/** What the light/dark switch does. It remembers the choice in the browser. */
const FLIP = "const d = document.documentElement; d.dataset.bsTheme = d.dataset.bsTheme === 'dark' ? 'light' : 'dark'; localStorage.setItem('theme', d.dataset.bsTheme)";
export const FLIP_LABEL = "Switch light and dark";
export interface Shell {
  now: "Orders" | "Customers";
  /** A message from the page before, like "Order saved". */
  message?: string;
  button?: boolean;
}
const PLACES = ["Orders", "Customers"] as const;
const CARDS: Record<Shell["now"], [title: string, text: string]> = { Orders: ["Order #1042", "3 items · RM 248.00"], Customers: ["Aisyah Rahman", "12 orders · RM 2,140.00"] };
export function layoutHtml(s: Shell): string {
  const [title, text] = CARDS[s.now];
  const menu = btnHtml({ label: "Open the menu", icon: "list", iconOnly: true, variant: "ghost", tip: "bottom", attrs: 'data-bs-toggle="collapse" data-bs-target="#main-nav" aria-controls="main-nav" aria-expanded="false"' }).replace('class="ui-btn', 'class="d-md-none ui-btn');
  return lines(
    '<div class="ui-shell">\n  <nav class="navbar navbar-expand-md ui-navbar">\n    <div class="container">\n      <a class="navbar-brand" href="/">Order desk</a>',
    `      ${menu}`,
    '      <div class="collapse navbar-collapse" id="main-nav">\n        <div class="navbar-nav me-auto gap-1 py-2 py-md-0">',
    ...PLACES.map((p) => `          <a href="/${p.toLowerCase()}" class="ui-nav-link"${p === s.now ? ' aria-current="page"' : ""}>${p}</a>`),
    '        </div>\n        <div class="d-flex align-items-center gap-2 pb-2 pb-md-0">',
    s.button && `          ${btnHtml({ label: "New order", size: "sm", icon: "plus" })}`,
    `          ${btnHtml({ label: FLIP_LABEL, icon: "moon", iconOnly: true, variant: "ghost", tip: "bottom", attrs: `onclick="${FLIP}"` })}`,
    '        </div>\n      </div>\n    </div>\n  </nav>\n  <main class="ui-main">',
    s.message && `    <div class="ui-alert ui-alert-success" role="status">\n      ${svg("check-circle")}\n      <div class="ui-alert-body">${s.message}</div>\n    </div>`,
    `    ${inside(headerHtml({ title: s.now, buttons: 0 }), 4)}`,
    `    <div class="ui-card">\n      <h3 class="ui-card-title">${title}</h3>\n      <p class="ui-card-text">${text}</p>\n    </div>\n  </main>\n</div>`,
  );
}
export function layoutBlade(s: Shell): string {
  const [title, text] = CARDS[s.now];
  return lines(
    `<x-ui.layout title="${s.now}">\n    <x-slot:nav>`,
    ...PLACES.map((p) => `        <x-ui.nav-link href="/${p.toLowerCase()}">${p}</x-ui.nav-link>`),
    "    </x-slot:nav>",
    s.button && `    <x-slot:actions>\n        ${btnBlade({ label: "New order", size: "sm", icon: "plus" })}\n    </x-slot:actions>`,
    "",
    `    <x-ui.page-header title="${s.now}" />`,
    `    <x-ui.card title="${title}" description="${text}" />`,
    "</x-ui.layout>",
  );
}

export const LAYOUT: UiComponent = {
  id: "layout",
  name: "Page layout",
  group: "layout",
  tag: "x-ui.layout",
  lede: "The outside of every page: top bar, flash messages and a light/dark switch.",
  uses: ["navbar", "button", "flash"],
  icons: ["list", "moon"],
  examples: [
    {
      id: "basic",
      title: "A page",
      text: "Wrap each page in it. It loads Bootstrap, ui.css and ui.js, and the light/dark switch remembers the choice. Links go in the <code>nav</code> slot, and everything else is the page.",
      blade: layoutBlade({ now: "Orders" }),
      html: layoutHtml({ now: "Orders" }),
    },
    {
      id: "button",
      title: "With a button in the top bar",
      text: "For something people do on every page. It goes in the <code>actions</code> slot, before the light/dark switch.",
      blade: layoutBlade({ now: "Customers", button: true }),
      html: layoutHtml({ now: "Customers", button: true }),
    },
  ],
  options: [
    ["title", "app name", "Text in the browser tab."],
    ["nav (slot)", "none", "Links in the top bar. Use <code>x-ui.nav-link</code>."],
    ["actions (slot)", "none", "Buttons on the right of the top bar."],
    ["head (slot)", "none", "Extra lines for <code>&lt;head&gt;</code>, like more CSS."],
  ],
  a11y: ["<b>Structure.</b> The page has one <code>&lt;main&gt;</code>, a language from your app's locale, and a labelled light/dark button."],
  source: `{{-- The outside of every page: <x-ui.layout title="Orders">…</x-ui.layout>. Docs: /components/layout --}}
@props(['title' => null, 'nav' => null, 'actions' => null, 'head' => null])

<!doctype html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
${HEAD}
</head>
<body class="ui-shell">
    <x-ui.navbar>
        {{ $nav }}
        <x-slot:actions>
            {{ $actions }}
            <x-ui.button variant="ghost" icon="moon" label="${FLIP_LABEL}" class="ui-tooltip-bottom"
                onclick="${FLIP}" />
        </x-slot:actions>
    </x-ui.navbar>
    <main class="ui-main">
        <x-ui.flash />
        {{ $slot }}
    </main>
    ${BS_JS}
</body>
</html>
`,
};

// ---- Login page layout ----
interface AuthField { id: string; label: string; type: string; autocomplete: string }
const EMAIL: AuthField = { id: "email", label: "Email", type: "email", autocomplete: "username" };
export const AUTH_PAGES = {
  login: { name: "Log in", heading: "Welcome back", address: "/login", fields: [EMAIL, { id: "password", label: "Password", type: "password", autocomplete: "current-password" }], button: "Log in", foot: ["No account yet? ", "/register", "Sign up"], wrong: "That email or password is wrong." },
  register: { name: "Sign up", heading: "Make an account", address: "/register", fields: [{ id: "name", label: "Name", type: "text", autocomplete: "name" }, EMAIL, { id: "password", label: "Password", type: "password", autocomplete: "new-password" }], button: "Sign up", foot: ["Have an account? ", "/login", "Log in"], wrong: "The email has already been taken." },
  forgot: { name: "Forgot password", heading: "Get a new password", address: "/forgot-password", fields: [EMAIL], button: "Email me a link", foot: ["", "/login", "Back to log in"], wrong: "Please wait a minute before you ask again." },
} satisfies Record<string, { name: string; heading: string; address: string; fields: AuthField[]; button: string; foot: [string, string, string]; wrong: string }>;
export interface Auth {
  page: keyof typeof AUTH_PAGES;
  foot: boolean;
  /** Sent with something wrong in it. */
  wrong?: boolean;
}
export function authHtml(a: Auth): string {
  const p = AUTH_PAGES[a.page];
  const [before, to, link] = p.foot;
  const field = (f: AuthField) => {
    const error = a.wrong && f.id === "email" ? p.wrong : undefined;
    return fieldHtml({ id: f.id, label: f.label, error, control: (aria) => `<input type="${f.type}" id="${f.id}" name="${f.id}" class="ui-input${error ? " is-invalid" : ""}"${error ? ' value="aisyah@example.com"' : ""} autocomplete="${f.autocomplete}" required${aria}>` });
  };
  return lines(
    '<main class="ui-auth">\n  <div class="ui-auth-box">\n    <a href="/" class="ui-auth-brand">Order desk</a>\n    <div class="ui-card">',
    `      <h1 class="ui-card-title">${p.heading}</h1>`,
    a.wrong && `      <div class="ui-alert ui-alert-danger" role="alert">\n        ${svg("warning-circle")}\n        <div class="ui-alert-body">Please fix the error below.</div>\n      </div>`,
    `      <form method="POST" action="${p.address}" class="d-grid gap-3">`,
    ...p.fields.map((f) => `        ${inside(field(f), 8)}`),
    `        ${btnHtml({ label: p.button, type: "submit", block: true })}\n      </form>\n    </div>`,
    a.foot && `    <p class="ui-auth-foot">${before}<a href="${to}">${link}</a></p>`,
    "  </div>\n</main>",
  );
}
export function authBlade(a: Auth): string {
  const p = AUTH_PAGES[a.page];
  const [before, to, link] = p.foot;
  return lines(
    `<x-ui.auth-layout title="${p.name}" heading="${p.heading}">\n    <form method="POST" action="${p.address}" class="d-grid gap-3">\n        @csrf`,
    ...p.fields.map((f) => `        <x-ui.input name="${f.id}" label="${f.label}"${f.type === "text" ? "" : ` type="${f.type}"`} autocomplete="${f.autocomplete}" required />`),
    `        <x-ui.button type="submit" block>${p.button}</x-ui.button>\n    </form>`,
    a.foot && `    <x-slot:footer>${before}<a href="${to}">${link}</a></x-slot:footer>`,
    "</x-ui.auth-layout>",
  );
}

export const AUTH_LAYOUT: UiComponent = {
  id: "auth-layout",
  name: "Login page layout",
  group: "layout",
  tag: "x-ui.auth-layout",
  lede: "A page with one centred card, for login and sign-up.",
  uses: ["flash"],
  examples: [
    {
      id: "basic",
      title: "Log in",
      text: "The <code>heading</code> goes at the top of the card, and the <code>footer</code> slot under it. It loads Bootstrap and ui.css, like the page layout.",
      blade: authBlade({ page: "login", foot: true }),
      html: authHtml({ page: "login", foot: true }),
    },
  ],
  options: [
    ["title", "app name", "Text in the browser tab."],
    ["heading", "none", "The heading at the top of the card."],
    ["footer (slot)", "none", "Text under the card, like a link to sign up."],
    ["head (slot)", "none", "Extra lines for <code>&lt;head&gt;</code>, like more CSS."],
  ],
  a11y: ["<b>One h1.</b> The card's heading is the page's <code>&lt;h1&gt;</code>."],
  source: `{{-- A page with one centred card, for login and register: <x-ui.auth-layout heading="Log in">…</x-ui.auth-layout>. Docs: /components/auth-layout --}}
@props(['title' => null, 'heading' => null, 'footer' => null, 'head' => null])

<!doctype html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
${HEAD}
</head>
<body>
    <main class="ui-auth">
        <div class="ui-auth-box">
            <a href="{{ url('/') }}" class="ui-auth-brand">{{ config('app.name') }}</a>
            <div class="ui-card">
                @if ($heading)
                    <h1 class="ui-card-title">{{ $heading }}</h1>
                @endif
                <x-ui.flash />
                {{ $slot }}
            </div>
            @if ($footer)
                <p class="ui-auth-foot">{{ $footer }}</p>
            @endif
        </div>
    </main>
    ${BS_JS}
</body>
</html>
`,
};

// ---- Side panel ----
export type Side = "end" | "start" | "top" | "bottom";
export interface Panel { inside: "filters" | "menu"; side: Side }
const PANELS = {
  filters: { title: "Filters", button: { label: "Filters", variant: "outline", color: "secondary", icon: "sliders-horizontal" } },
  menu: { title: "Menu", button: { label: "Menu", variant: "outline", color: "secondary", icon: "list" } },
} as const;
const MENU_LINKS = [["Orders", "package"], ["Customers", "users"], ["Settings", "gear"]] as const;
const FILTERS = [["paid", "Paid"], ["pending", "Pending"], ["refunded", "Refunded"]] as const;
const opensIt = (id: string) => `data-bs-toggle="offcanvas" data-bs-target="#${id}"`;
export function panelHtml(p: Panel): string {
  const { title, button } = PANELS[p.inside];
  const close = btnHtml({ label: "Close", icon: "x", iconOnly: true, variant: "ghost", size: "sm", tip: "left", attrs: 'data-bs-dismiss="offcanvas"' }).replace('class="ui-btn', 'class="ms-auto ui-btn');
  const status = fieldHtml({ id: "status", label: "Status", control: (aria) => `<select id="status" name="status" class="ui-input"${aria}>${FILTERS.map(([v, name]) => `<option value="${v}">${name}</option>`).join("")}</select>` });
  return lines(
    btnHtml({ ...button, attrs: `${opensIt(p.inside)} aria-controls="${p.inside}"` }),
    "",
    `<div class="offcanvas offcanvas-${p.side} ui-panel" tabindex="-1" id="${p.inside}" aria-labelledby="${p.inside}-title">\n  <div class="offcanvas-header">\n    <h2 class="ui-panel-title" id="${p.inside}-title">${title}</h2>\n    ${close}\n  </div>\n  <div class="offcanvas-body">`,
    p.inside === "filters" && `    <form method="GET" action="/orders" class="d-grid gap-3">\n      ${inside(status, 6)}\n      ${btnHtml({ label: "Show orders", type: "submit", block: true })}\n    </form>`,
    p.inside === "menu" && lines('    <nav class="ui-sidebar" aria-label="Main">', ...MENU_LINKS.map(([name, icon], i) => `      <a href="/${name.toLowerCase()}" class="ui-nav-link"${i ? "" : ' aria-current="page"'}>${svg(icon)}${name}</a>`), "    </nav>"),
    "  </div>\n</div>",
  );
}
export function panelBlade(p: Panel): string {
  const { title, button } = PANELS[p.inside];
  return lines(
    btnBlade({ ...button, attrs: `${opensIt(p.inside)} aria-controls="${p.inside}"` }),
    "",
    `<x-ui.offcanvas id="${p.inside}" title="${title}"${p.side === "end" ? "" : ` placement="${p.side}"`}>`,
    p.inside === "filters" && `    <form method="GET" action="/orders" class="d-grid gap-3">\n        <x-ui.select name="status" label="Status" :options="[${FILTERS.map(([v, name]) => `'${v}' => '${name}'`).join(", ")}]" />\n        <x-ui.button type="submit" block>Show orders</x-ui.button>\n    </form>`,
    p.inside === "menu" && lines('    <x-ui.sidebar label="Main">', ...MENU_LINKS.map(([name, icon], i) => `        <x-ui.nav-link href="/${name.toLowerCase()}" icon="${icon}"${i ? "" : " active"}>${name}</x-ui.nav-link>`), "    </x-ui.sidebar>"),
    "</x-ui.offcanvas>",
  );
}
/** Open and in place, without its button, for a picture of it. */
const panelOpen = (p: Panel) =>
  panelHtml(p)
    .replace(/^[^]*?\n\n/, "")
    .replace(`offcanvas-${p.side} ui-panel"`, `offcanvas-${p.side} ui-panel show position-static" style="visibility: visible; transform: none; height: auto; max-width: 22rem; width: 100%; border: 1px solid var(--ui-border)"`);

export const OFFCANVAS: UiComponent = {
  id: "offcanvas",
  name: "Side panel",
  group: "layout",
  tag: "x-ui.offcanvas",
  lede: "A panel that slides in from the side, using Bootstrap's JavaScript.",
  uses: ["button"],
  icons: ["x"],
  examples: [
    {
      id: "basic",
      title: "Filters",
      text: 'For filters or a phone menu. Point a button at its <code>id</code> with <code>data-bs-toggle="offcanvas"</code>.',
      blade: panelBlade({ inside: "filters", side: "end" }),
      html: panelHtml({ inside: "filters", side: "end" }),
      preview: panelOpen({ inside: "filters", side: "end" }),
    },
    {
      id: "menu",
      title: "A menu on the left",
      text: "With <code>placement=\"start\"</code>, it comes in from the left. A <a href=\"/components/sidebar\">Sidebar</a> in it is a menu for phones.",
      blade: panelBlade({ inside: "menu", side: "start" }),
      html: panelHtml({ inside: "menu", side: "start" }),
      preview: panelOpen({ inside: "menu", side: "start" }),
    },
  ],
  options: [
    ["id", "required", 'A unique name. The button uses it: <code>data-bs-target="#filters"</code>.'],
    ["title", "required", "The panel's heading."],
    ["placement", "end", "<code>end</code> (right), <code>start</code> (left), <code>top</code> or <code>bottom</code>."],
  ],
  a11y: ["<b>Focus.</b> Bootstrap's JavaScript keeps focus inside while it's open, and closes it with Escape.", "<b>Name.</b> The title names the panel for screen readers."],
  source: `{{-- Panel that slides in (Bootstrap's JavaScript): <x-ui.offcanvas id="filters" title="Filters">…</x-ui.offcanvas>. Docs: /components/offcanvas --}}
@props(['id', 'title', 'placement' => 'end'])

<div tabindex="-1" id="{{ $id }}" aria-labelledby="{{ $id }}-title" {{ $attributes->class(['offcanvas offcanvas-' . $placement . ' ui-panel']) }}>
    <div class="offcanvas-header">
        <h2 class="ui-panel-title" id="{{ $id }}-title">{{ $title }}</h2>
        <x-ui.button variant="ghost" size="sm" icon="x" label="Close" class="ms-auto ui-tooltip-left" data-bs-dismiss="offcanvas" />
    </div>
    <div class="offcanvas-body">
        {{ $slot }}
    </div>
</div>
`,
};

// ---- Divider ----
export interface Line { text?: string; /** A class of Bootstrap for the room around it. */ room?: string }
export const dividerHtml = (l: Line) => {
  const cls = `class="ui-divider${l.room ? ` ${l.room}` : ""}"`;
  return l.text ? `<div role="separator" ${cls}>${l.text}</div>` : `<hr ${cls}>`;
};
export const dividerBlade = (l: Line) => {
  const cls = l.room ? ` class="${l.room}"` : "";
  return l.text ? `<x-ui.divider${cls}>${l.text}</x-ui.divider>` : `<x-ui.divider${cls} />`;
};

export const DIVIDER: UiComponent = {
  id: "divider",
  name: "Divider",
  group: "layout",
  tag: "x-ui.divider",
  lede: 'A line between parts of a page, with optional text like "or".',
  examples: [
    {
      id: "basic",
      title: "With text",
      text: "The text sits in the middle of the line. Without text, it's a plain line.",
      column: true,
      blade: dividerBlade({ text: "or" }),
      html: dividerHtml({ text: "or" }),
    },
    {
      id: "plain",
      title: "A plain line",
      text: "Between two parts of a page. <code>class=\"my-3\"</code> gives it 16 px above and below, and not 24.",
      column: true,
      blade: `<p class="mb-0">3 items · RM 248.00</p>\n${dividerBlade({ room: "my-3" })}\n<p class="mb-0">Delivered to 12 Jalan Bunga on 28 December.</p>`,
      html: `<p class="mb-0">3 items · RM 248.00</p>\n${dividerHtml({ room: "my-3" })}\n<p class="mb-0">Delivered to 12 Jalan Bunga on 28 December.</p>`,
    },
  ],
  options: [
    ["slot", "none", "The text in the middle. Without it, it's a plain line."],
    ["class", "none", "Bootstrap's <code>my-0</code> or <code>my-2</code> for less room around it. It has 24 px above and below."],
  ],
  a11y: ['<b>Separator.</b> With text it has <code>role="separator"</code>. A plain one is an <code>&lt;hr&gt;</code>.'],
  source: `{{-- A line, with optional text in the middle: <x-ui.divider>or</x-ui.divider>. Docs: /components/divider --}}
@props([])

@if ($slot->isEmpty())
    <hr {{ $attributes->class(['ui-divider']) }}>
@else
    <div role="separator" {{ $attributes->class(['ui-divider']) }}>{{ $slot }}</div>
@endif
`,
};

