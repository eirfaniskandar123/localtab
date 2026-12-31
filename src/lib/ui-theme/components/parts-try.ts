import { btnHtml } from "./button";
import { type Order, ORDERS, ROW_LINES, type RowLine, START, STATUSES, bulkHtml, check, chipsHtml, columnPicker, filterMenu, footer, indent, outline, person, rowMenu, searchBox } from "./data-table";
import { UI_COLORS } from "../settings";
import type { Try, Values } from "./forms-try";

const lines = (...parts: (string | false | undefined)[]) => parts.filter((p): p is string => typeof p === "string").join("\n");
const words = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");
const list = (items: readonly string[]) => `[${items.map((s) => `'${s}'`).join(", ")}]`;
const YES_NO = [["yes", "Yes"], ["no", "None"]] as const;

// ---- The table around a part. It isn't in the code: people have their own. ----
type Col = "number" | "customer" | "date" | "status" | "payment" | "total";
const HEAD: Record<Col, string> = { number: "Order", customer: "Customer", date: "Date", status: "Status", payment: "Payment", total: "Total" };
const cell = (o: Order, c: Col) =>
  ({
    number: `<td class="ui-cell-id">#${o.n}</td>`,
    customer: `<td>${o.name}</td>`,
    date: `<td>${o.date}</td>`,
    status: `<td><span class="ui-badge ui-badge-${o.colour} ui-badge-dot">${o.status}</span></td>`,
    payment: `<td class="ui-cell-muted">${o.pay}</td>`,
    total: `<td class="ui-num">${o.total}</td>`,
  })[c];
interface Around {
  rows: Order[];
  /** Tick boxes: these rows are ticked. */
  ticked?: number[];
  /** A box in the heading too. */
  all?: boolean;
  menu?: (o: Order) => string;
  /** What it does on a phone. */
  phone?: "columns" | "scroll";
  /** The columns that go first on a phone. */
  fold?: Col[];
}
const table = (cols: Col[], { rows, ticked, all, menu, phone, fold = [] }: Around) =>
  lines(
    `<div${phone ? ` data-ui-mobile="${phone}"` : ""}><div class="ui-table-wrap"><table class="ui-table ui-table-hover">`,
    "<thead><tr>",
    ticked && (all ? `<th scope="col" class="ui-cell-check">${check("Select all orders", "data-ui-select-all")}</th>` : '<th scope="col" class="ui-cell-check"></th>'),
    ...cols.map((c) => `<th scope="col" data-column="${c}"${fold.includes(c) ? ' data-priority="2"' : ""}${c === "total" ? ' class="ui-num"' : ""}>${HEAD[c]}</th>`),
    menu && '<th scope="col" class="ui-cell-actions"><span class="visually-hidden">Actions</span></th>',
    "</tr></thead><tbody>",
    ...rows.map((o) =>
      lines(
        "<tr>",
        ticked && `<td class="ui-cell-check">${check(`Select order #${o.n}`, `name="ids[]" value="${o.n}" form="orders-bulk" data-ui-select${ticked.includes(o.n) ? " checked" : ""}`)}</td>`,
        ...cols.map((c) => cell(o, c)),
        menu && `<td class="ui-cell-actions">${menu(o)}</td>`,
        "</tr>",
      ),
    ),
    "</tbody></table></div></div>",
  );
/** The box ui.js works in. */
const inBox = (id: string, ...parts: string[]) => `<div class="ui-dt" id="${id}" data-ui-dt data-ui-noun="orders">\n${parts.join("\n")}\n</div>`;

// ---- Table toolbar ----
const PAYMENTS = ["FPX", "Card", "DuitNow QR"];
const TWO_COLUMNS: [string, string][] = [["date", "Date"], ["payment", "Payment"]];
const columnsBlade = (cols: [string, string][]) => `:columns="[${cols.map(([k, n]) => `'${k}' => '${n}'`).join(", ")}]"`;
const toolbar: Try = {
  tall: 420,
  tallOnPhone: 500,
  room: "none",
  screens: true,
  opens: (v) => (v.filters !== "none" ? "Filter menu" : v.columns === "yes" && "Column menu"),
  start: { search: "yes", filters: "one", columns: "no", buttons: "one" },
  options: () => [
    { id: "search", name: "Search", half: true, values: YES_NO },
    { id: "columns", name: "Columns", half: true, values: YES_NO },
    { id: "filters", name: "Filters", values: [["none", "None"], ["one", "Status"], ["two", "Status, payment"]] },
    { id: "buttons", name: "Buttons", values: [["none", "None"], ["one", "One"], ["two", "Two"]] },
  ],
  make: (v) => {
    const filters = [v.filters !== "none" && `'status' => ${list(STATUSES)}`, v.filters === "two" && `'payment' => ${list(PAYMENTS)}`].filter(Boolean);
    const buttons = [v.buttons === "two" && { label: "Export", icon: "download", href: "/orders/export", ...outline }, v.buttons !== "none" && { label: "New order", icon: "plus", href: "/orders/create" }].filter((b) => !!b);
    const attrs = words('id="orders"', v.search === "yes" ? 'search="Search orders"' : ':search="false"', !!filters.length && `:filters="[${filters.join(", ")}]"`, v.columns === "yes" && columnsBlade(TWO_COLUMNS));
    return {
      html: lines(
        '<form id="orders-find" method="get" action="/orders" role="search" class="ui-dt-toolbar" data-ui-toolbar>',
        v.search === "yes" && indent(searchBox("orders", "Search orders")),
        v.filters !== "none" && indent(filterMenu("Status", STATUSES, START.status)),
        v.filters === "two" && indent(filterMenu("Payment", PAYMENTS, [])),
        v.columns === "yes" && indent(columnPicker(TWO_COLUMNS)),
        !!buttons.length && `  <div class="ui-dt-actions">\n${buttons.map((b) => `    ${btnHtml(b)}`).join("\n")}\n  </div>`,
        "</form>",
      ),
      blade: buttons.length
        ? `<x-ui.table-toolbar ${attrs}>\n${buttons.map((b) => `    <x-ui.button ${"variant" in b ? 'variant="outline" color="secondary" ' : ""}icon="${b.icon}" href="${b.href}">${b.label}</x-ui.button>`).join("\n")}\n</x-ui.table-toolbar>`
        : `<x-ui.table-toolbar ${attrs} />`,
    };
  },
  // Here the rows are in the page, so ui.js searches them. Its chips are a part of their own.
  draw: (html) =>
    inBox("toolbar-try", "<style>.ui-dt-chips{display:none}</style>", html.replace('name="q"', 'name="q" data-ui-search'), table(["number", "customer", "date", "status", "payment", "total"], { rows: ORDERS.slice(0, 6), phone: "columns", fold: ["date", "status", "payment"] })).replace("data-ui-dt ", 'data-ui-dt="client" '),
  note: () => "It works on the table below it, which is only here to show it. On your site, Enter and Apply load the page again with what was found.",
  show: [[2400, { filters: "two" }], [3900, { columns: "yes", buttons: "two" }]],
};

// ---- Filter chips ----
const SHOWN: Record<string, string[]> = { both: ["Paid", "Shipped"], paid: ["Paid"], shipped: ["Shipped"], none: [] };
const chips: Try = {
  tall: 330,
  tallOnPhone: 360,
  room: "40rem",
  start: { status: "both", search: "no" },
  options: () => [
    { id: "status", name: "Status", values: [["both", "Paid, shipped"], ["paid", "Paid"], ["shipped", "Shipped"], ["none", "None"]] },
    { id: "search", name: "Search", values: [["no", "None"], ["yes", "“rah”"]] },
  ],
  make: (v) => ({
    html: chipsHtml({ ...START, q: v.search === "yes" ? "rah" : "", status: SHOWN[v.status] }) || "<!-- With no filter in use, there is nothing here. -->",
    blade: `<x-ui.filter-chips :filters="['status' => ${list(STATUSES)}]" />`,
  }),
  draw: (html, v) => {
    const found = ORDERS.filter((o) => (!SHOWN[v.status].length || SHOWN[v.status].includes(o.status)) && (v.search === "no" || o.name.toLowerCase().includes("rah")));
    return inBox("chips-try", html, table(["number", "customer", "status"], { rows: found.slice(0, 4) }));
  },
  // Its own buttons do what the options do.
  tap: (el, v): Values | undefined => {
    if (el.closest(".ui-dt-clear")) return { status: "none", search: "no" };
    const off = el.closest(".ui-chip a")?.getAttribute("aria-label");
    if (!off) return;
    if (off.startsWith("Remove Search")) return { search: "no" };
    const left = SHOWN[v.status].filter((s) => !off.endsWith(s));
    return { status: left[0]?.toLowerCase() ?? "none" };
  },
  note: (v) => (v.status === "none" && v.search === "no" ? "With no filter in use, the chips are gone." : "Blade reads the filters in use from the page address, so the line stays the same."),
  show: [[1400, { search: "yes" }]],
  clicks: [[2700, '[aria-label="Remove Status: Paid"]']],
};

// ---- Bulk actions ----
const QUIET: Record<string, { variant: "outline" | "soft" | "ghost"; color: string }> = { outline, soft: { variant: "soft", color: "secondary" }, ghost: { variant: "ghost", color: "secondary" } };
const bulk: Try = {
  tall: 365,
  tallOnPhone: 400,
  room: "44rem",
  screens: true,
  start: { buttons: "two", look: "outline" },
  options: () => [
    { id: "buttons", name: "Buttons", values: [["one", "One"], ["two", "Two"]] },
    { id: "look", name: "Style", values: [["outline", "Outline"], ["soft", "Soft"], ["ghost", "Ghost"]] },
  ],
  make: (v) => {
    const two = v.buttons === "two";
    const ask = `name="action" value="delete" onclick="return confirm('Delete the ticked orders?')"`;
    return {
      html: bulkHtml([
        btnHtml({ label: "Mark as shipped", type: "submit", size: "sm", attrs: 'name="action" value="ship"', ...QUIET[v.look] }),
        ...(two ? [btnHtml({ label: "Delete", size: "sm", type: "submit", variant: "soft", color: "danger", attrs: ask })] : []),
      ]),
      blade: lines(
        '<x-ui.bulk-actions id="orders" action="/orders/bulk" noun="orders">',
        `    <x-ui.button variant="${v.look}" color="secondary" size="sm" type="submit" name="action" value="ship">Mark as shipped</x-ui.button>`,
        two && `    <x-ui.button variant="soft" color="danger" size="sm" type="submit" ${ask}>Delete</x-ui.button>`,
        "</x-ui.bulk-actions>",
      ),
    };
  },
  // The bar goes away with the last tick. Its place says how to get it back.
  draw: (html) =>
    inBox(
      "orders",
      `<style>.cx-slot{display:grid;align-items:center;min-height:3.25rem}.cx-slot:has(form[hidden])::before{content:"Tick a row to see the bar.";color:var(--ui-muted)}</style><div class="cx-slot">${html}</div>`,
      table(["number", "customer", "status", "total"], { rows: ORDERS.slice(0, 4), ticked: [1052, 1051], all: true, phone: "columns", fold: ["customer"] }),
    ),
  note: () => "Tick rows to see it count. It shows only while rows are ticked.",
  show: [[2600, { look: "soft" }]],
  clicks: [[1300, '[value="1049"]']],
};

// ---- Row tick box ----
const ALL = (hidden: string) => `<th scope="col" class="ui-cell-check"><label class="ui-check"><input type="checkbox" data-ui-select-all><span class="${hidden}">Select all orders</span></label></th>`;
const rowCheck: Try = {
  tall: 310,
  room: "44rem",
  start: { where: "data", all: "no" },
  options: () => [
    { id: "where", name: "Table", values: [["data", "The data table"], ["own", "Your own"]] },
    { id: "all", name: "Tick all", values: [["no", "None"], ["yes", "Yes"]] },
  ],
  make: (v) => {
    const all = v.all === "yes";
    const head = (hidden: string) => `<thead>\n  <tr>\n    ${ALL(hidden)}\n    <th scope="col">Order</th>\n  </tr>\n</thead>`;
    const row = `<tr>\n    <x-ui.row-check ${words(v.where === "own" && 'id="orders"', ':value="$order->id"')} label="Select order {{ $order->number }}" />\n    <td>#{{ $order->number }}</td>\n</tr>`;
    const own = v.where === "own";
    const box = (code: string, by: string) => `<div class="ui-dt" id="orders" data-ui-dt>\n${code.replace(/^(?=.)/gm, by)}\n</div>`;
    const html = lines(
        '<table class="ui-table">',
        all && indent(head("visually-hidden")),
        `  <tbody>\n    <tr>\n      <td class="ui-cell-check">${check("Select order #1052", 'name="ids[]" value="1052" form="orders-bulk" data-ui-select')}</td>\n      <td>#1052</td>\n    </tr>\n  </tbody>\n</table>`,
    );
    const rows = `<tbody>\n    @foreach ($orders as $order)\n${row.replace(/^/gm, "        ")}\n    @endforeach\n</tbody>`;
    const blade = lines(all && head("ui-sr-only").replace(/^( +)/gm, "$1$1"), all || own ? rows : row);
    // The data table has this box already. In plain HTML, the heading box needs it.
    return { html: all || own ? box(html, "  ") : html, blade: own ? box(`<table class="ui-table">\n${blade.replace(/^(?=.)/gm, "    ")}\n</table>`, "    ") : blade };
  },
  draw: (_, v) => inBox("check-try", table(["number", "customer", "total"], { rows: ORDERS.slice(0, 4), ticked: [], all: v.all === "yes", phone: "columns", fold: ["total"] })),
  note: (v) => (v.where === "own" ? "Put the box with data-ui-dt around your table, and your bulk actions in it too. They have the same id, so the ticked rows go with their form." : v.all === "yes" && "The heading box ticks every row. ui.js does that inside a box with data-ui-dt, which the data table has already."),
  show: [[2900, { all: "yes" }]],
  clicks: [[1200, '[value="1052"]'], [2000, '[value="1049"]']],
};

// ---- Column picker ----
const PICKS: Record<string, [string, string][]> = { one: [["date", "Date"]], two: TWO_COLUMNS, four: [["customer", "Customer"], ["date", "Date"], ["status", "Status"], ["payment", "Payment"]] };
const picker: Try = {
  tall: 370,
  room: "46rem",
  opens: "Menu",
  start: { cols: "two" },
  options: () => [{ id: "cols", name: "Columns", values: [["one", "One"], ["two", "Two"], ["four", "Four"]] }],
  make: (v) => ({ html: columnPicker(PICKS[v.cols]), blade: `<x-ui.column-picker ${columnsBlade(PICKS[v.cols])} />` }),
  draw: (html) => inBox("picker-try", `<div>${html}</div>`, table(["number", "customer", "date", "status", "payment", "total"], { rows: ORDERS.slice(0, 5), phone: "scroll" })),
  note: () => "Untick a column and it leaves the table. On your site, the choice is remembered for the next visit.",
  show: [],
  clicks: [[2100, '[data-ui-column="payment"]'], [3100, '[data-ui-column="date"]'], [4300, '[data-ui-column="payment"]'], [4700, '[data-ui-column="date"]']],
};

// ---- Row menu ----
const linesOf = (v: Values): RowLine[] => ROW_LINES.filter((l) => (l.route === "receipt" ? v.lines === "three" : l.danger ? v.danger === "yes" : true));
const actions: Try = {
  tall: 365,
  room: "44rem",
  opens: "Menu",
  opensHalf: true,
  start: { icons: "yes", lines: "three", danger: "yes" },
  options: () => [
    { id: "icons", name: "Icons", half: true, values: YES_NO },
    { id: "lines", name: "Lines", half: true, values: [["two", "Two"], ["three", "Three"]] },
    { id: "danger", name: "Red line", half: true, values: YES_NO },
  ],
  make: (v) => ({
    html: rowMenu(ORDERS[0], linesOf(v), v.icons === "yes"),
    blade: lines(
      '<x-ui.row-actions label="Actions for order {{ $order->number }}">',
      ...linesOf(v).map((l) => `${l.danger ? "    <hr>\n" : ""}    <a href="{{ route('orders.${l.route}', $order) }}" class="ui-dt-item${l.danger ? " ui-dt-item-danger" : ""}">${v.icons === "yes" ? `<x-ui.icon name="${l.icon}" />` : ""}${l.label}</a>`),
      "</x-ui.row-actions>",
    ),
  }),
  draw: (_, v) => inBox("actions-try", table(["number", "customer", "total"], { rows: ORDERS.slice(0, 5), phone: "columns", fold: ["total"], menu: (o) => rowMenu(o, linesOf(v), v.icons === "yes") })),
  show: [[2300, { icons: "no" }], [3600, { icons: "yes", danger: "no" }]],
};

// ---- Person cell ----
const PERSON = { name: "Aisyah Rahman", email: "aisyah@kedaibatik.my" };
const who: Try = {
  tall: 220,
  tallOnPhone: 150,
  middle: true,
  sizes: "Circle",
  start: { email: "yes", initials: "name", color: "primary" },
  options: () => [
    { id: "email", name: "Email", half: true, values: YES_NO },
    { id: "initials", name: "Initials", half: true, values: [["name", "The name’s"], ["own", "KB"]] },
    { id: "color", name: "Colour", colour: true, values: UI_COLORS.map((c) => [c, c[0].toUpperCase() + c.slice(1)] as const) },
  ],
  make: (v) => {
    const [email, initials, color] = [v.email === "yes" ? PERSON.email : undefined, v.initials === "own" ? "KB" : undefined, v.color === "primary" ? undefined : v.color];
    return {
      html: person({ name: PERSON.name, email, initials, color }),
      blade: `<x-ui.person ${words(`name="${PERSON.name}"`, email && `email="${email}"`, initials && `initials="${initials}"`, color && `color="${color}"`)} />`,
    };
  },
  show: [[1300, { color: "success" }], [2500, { email: "no" }]],
};

// ---- Table footer ----
const PER: Record<string, number[]> = { more: [10, 25, 50], less: [5, 10, 20], none: [] };
const lastOf = (v: Values) => Math.ceil(START.total / Number(v.size));
const foot: Try = {
  tall: 220,
  tallOnPhone: 290,
  room: "none",
  screens: true,
  // `size` is what is chosen in its own menu.
  start: { per: "more", page: "1", size: "10" },
  options: (v) => {
    const last = lastOf(v);
    const between = v.page !== "1" && Number(v.page) !== last ? v.page : String(Math.ceil(last / 2));
    return [
      { id: "per", name: "Rows per page", wide: true, values: [["more", "10, 25, 50"], ["less", "5, 10, 20"], ["none", "None"]] },
      { id: "page", name: "Page", wide: true, values: [["1", "First"], [between, "Between"], [String(last), "Last"]] },
    ];
  },
  fix: (next, patch) => (patch.per ? { ...next, page: "1", size: String(PER[patch.per][0] ?? 10) } : next),
  make: (v) => ({
    html: footer({ ...START, per: Number(v.size), page: Number(v.page) }, PER[v.per]),
    blade: `<x-ui.table-footer id="orders" :rows="$orders" noun="orders" :per-page="[${PER[v.per].join(", ")}]" />`,
  }),
  tap: (el, v): Values | undefined => {
    if (el instanceof (el.ownerDocument.defaultView!.HTMLSelectElement)) return { size: el.value, page: "1" };
    const to = el.closest("a.ui-page");
    const way = to?.getAttribute("rel");
    return to ? { page: way ? String(Number(v.page) + (way === "next" ? 1 : -1)) : to.textContent!.trim() } : undefined;
  },
  note: (v) => v.page !== "1" && "Blade reads the page and the count from your paginator, so the line stays the same.",
  show: [[3400, { page: "12" }]],
  clicks: [[1300, '[rel="next"]'], [2300, '[rel="next"]']],
};

export const PARTS_TRY: Record<string, Try> = { "table-toolbar": toolbar, "filter-chips": chips, "bulk-actions": bulk, "row-check": rowCheck, "column-picker": picker, "row-actions": actions, person: who, "table-footer": foot };
