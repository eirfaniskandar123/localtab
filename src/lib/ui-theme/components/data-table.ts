/**
 * The data table: a toolbar with search and filter menus, filter chips, a bulk bar for ticked rows,
 * the table (cards on phones) and a footer with the count, rows per page and pages.
 *
 * It works in one of two ways, by what it gets (since ui.js 2.14):
 * - a list (Order::latest()->get()): every row is in the page and ui.js does the rest (data-ui-dt="client");
 * - a paginator (Order::paginate(25)): search, filters, sorting and pages are a GET form and links, so each
 *   view has an address, and ui.js fetches it and changes only the table (data-ui-dt="server").
 *
 * Each part is its own Blade file, so it also works around a table you already have.
 */
import { btnClasses, btnHtml } from "./button";
import { svg } from "./icons";
import { esc, type UiComponent } from "./types";

export type Order = { n: number; name: string; email: string; date: string; status: string; colour: string; pay: string; total: string };
export const ORDERS: Order[] = [
  { n: 1052, name: "Aisyah Rahman", email: "aisyah@kedaibatik.my", date: "3 Dec 2026", status: "Paid", colour: "success", pay: "FPX", total: "RM 248.00" },
  { n: 1051, name: "Daniel Tan", email: "daniel.tan@gmail.com", date: "3 Dec 2026", status: "Shipped", colour: "info", pay: "Card", total: "RM 96.50" },
  { n: 1049, name: "Muhammad Hafiz", email: "hafiz@tokohafiz.com", date: "2 Dec 2026", status: "Shipped", colour: "info", pay: "FPX", total: "RM 412.90" },
  { n: 1048, name: "Siti Nurhaliza Omar", email: "siti.omar@yahoo.com", date: "1 Dec 2026", status: "Paid", colour: "success", pay: "DuitNow QR", total: "RM 158.00" },
  { n: 1045, name: "Farah Izzati", email: "farah@izzati.studio", date: "30 Nov 2026", status: "Paid", colour: "success", pay: "Card", total: "RM 1,289.00" },
  { n: 1044, name: "Priya Nair", email: "priya.nair@outlook.com", date: "29 Nov 2026", status: "Pending", colour: "warning", pay: "FPX", total: "RM 74.00" },
  { n: 1042, name: "Lim Wei Jie", email: "weijie@limtrading.my", date: "28 Nov 2026", status: "Refunded", colour: "secondary", pay: "Card", total: "RM 320.00" },
  { n: 1041, name: "Amir Hakim", email: "amir.hakim@gmail.com", date: "27 Nov 2026", status: "Shipped", colour: "info", pay: "Card", total: "RM 128.00" },
  { n: 1039, name: "Grace Wong", email: "grace@wongbakes.com", date: "26 Nov 2026", status: "Pending", colour: "warning", pay: "DuitNow QR", total: "RM 87.50" },
  { n: 1038, name: "Hana Yusof", email: "hana.yusof@yahoo.com", date: "25 Nov 2026", status: "Shipped", colour: "info", pay: "FPX", total: "RM 949.00" },
  { n: 1037, name: "Jason Lee", email: "jason.lee@gmail.com", date: "24 Nov 2026", status: "Cancelled", colour: "danger", pay: "Card", total: "RM 36.00" },
  { n: 1035, name: "Zulaikha Idris", email: "zulaikha@idrisdesign.my", date: "23 Nov 2026", status: "Paid", colour: "success", pay: "DuitNow QR", total: "RM 118.80" },
];
export const STATUSES = ["Paid", "Pending", "Shipped", "Refunded", "Cancelled"];
const initials = (name: string) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
export const indent = (s: string, n = 1) => s.replace(/^(?=.)/gm, "  ".repeat(n));

/** What a paginated table is showing: what a real page keeps in its address. For the examples of the parts. */
export interface TableView {
  q: string;
  status: string[];
  page: number;
  per: number;
  /** How many orders match, on all pages. */
  total: number;
}
export const START: TableView = { q: "", status: ["Paid", "Shipped"], page: 1, per: 5, total: 118 };

/** The example's links, with the search and filters in use. */
const href = (v: Pick<TableView, "q" | "status">, extra: string[] = [], path = "/orders") =>
  `${path}?${[...(v.q ? [`q=${encodeURIComponent(v.q)}`] : []), ...v.status.map((s) => `status[]=${s}`), ...extra].join("&amp;")}`;

export const outline = { variant: "outline" as const, color: "secondary" };
const summary = (label: string, icon: string, count = "") => `<summary class="${btnClasses({ label, ...outline })}">${svg(icon)}${label}${count}</summary>`;

export const searchBox = (id: string, placeholder: string, client = false) =>
  `<div class="ui-dt-search">\n  <label for="${id}-q" class="visually-hidden">${placeholder}</label>\n  ${svg("magnifying-glass")}\n  <input type="search" id="${id}-q" name="q" value="" placeholder="${placeholder}" class="ui-input"${client ? " data-ui-search" : ""}>\n</div>`;

const countHtml = (n: number) => ` <span class="ui-dt-count">${n}</span>`;

/** A filter menu. `chosen` is what a paginated table has in use, with a button to send it. In the browser, ticking a box is enough. */
export const filterMenu = (label: string, options: string[], chosen: string[] | null) =>
  `<details class="ui-dt-menu" data-ui-menu>\n  ${summary(label, "funnel", chosen?.length ? countHtml(chosen.length) : "")}\n  <div class="ui-dt-pop">\n    <fieldset class="ui-dt-options">\n      <legend>${label}</legend>\n${options.map((s) => `      <label class="ui-check"><input type="checkbox" name="${label.toLowerCase()}[]" value="${s}"${chosen?.includes(s) ? " checked" : ""}> ${s}</label>`).join("\n")}\n    </fieldset>${chosen ? `\n    ${btnHtml({ label: "Apply", size: "sm", block: true, type: "submit" })}` : ""}\n  </div>\n</details>`;

const statusMenu = (v: TableView | null = START) => filterMenu("Status", STATUSES, v && v.status);

export const columnPicker = (cols: [string, string][]) =>
  `<details class="ui-dt-menu" data-ui-menu data-ui-columns hidden>\n  ${summary("Columns", "columns")}\n  <div class="ui-dt-pop">\n    <fieldset class="ui-dt-options">\n      <legend>Show columns</legend>\n${cols.map(([k, l]) => `      <label class="ui-check"><input type="checkbox" data-ui-column="${k}" checked> ${l}</label>`).join("\n")}\n    </fieldset>\n  </div>\n</details>`;

const actions = () =>
  `<div class="ui-dt-actions">\n  ${btnHtml({ label: "Export", icon: "download", href: "/orders/export", ...outline })}\n  ${btnHtml({ label: "New order", icon: "plus", href: "/orders/create" })}\n</div>`;

const toolbar = () =>
  `<form id="orders-find" role="search" class="ui-dt-toolbar" data-ui-toolbar>\n${indent(searchBox("orders", "Search orders", true))}\n${indent(statusMenu(null))}\n${indent(columnPicker([["date", "Date"], ["payment", "Payment"]]))}\n${indent(actions())}\n</form>`;

/** The search and filters in use. Nothing when there are none. */
export function chipsHtml(v: TableView = START): string {
  const sorted = ["sort=date", "direction=desc"];
  const chip = (name: string, value: string, without: Pick<TableView, "q" | "status">) =>
    `  <span class="ui-chip">${name}: <b>${esc(value)}</b><a href="${href(without, sorted)}" aria-label="Remove ${name}: ${esc(value)}">${svg("x")}</a></span>`;
  const list = [...(v.q ? [chip("Search", v.q, { q: "", status: v.status })] : []), ...v.status.map((s) => chip("Status", s, { q: v.q, status: v.status.filter((x) => x !== s) }))];
  if (!list.length) return "";
  return `<div class="ui-dt-chips">\n${list.join("\n")}\n  <a href="${href({ q: "", status: [] }, sorted)}" class="ui-dt-clear">Clear filters</a>\n</div>`;
}

/** The bar for the ticked rows, with your own buttons in it. */
export const bulkHtml = (buttons: string[]) =>
  `<form id="orders-bulk" method="post" action="/orders/bulk" class="ui-dt-bulk" data-ui-bulk>\n  <!-- Blade adds @csrf here -->\n  <span class="ui-dt-selected" data-ui-bulk-count>With the ticked orders:</span>\n${buttons.map((b) => `  ${b}\n`).join("")}  ${btnHtml({ label: "Clear", size: "sm", variant: "ghost", color: "secondary", attrs: "data-ui-bulk-clear hidden" })}\n</form>`;
const bulk = () =>
  bulkHtml([
    btnHtml({ label: "Mark as shipped", type: "submit", size: "sm", attrs: 'name="action" value="ship"', ...outline }),
    btnHtml({ label: "Delete", size: "sm", type: "submit", variant: "soft", color: "danger", attrs: `name="action" value="delete" onclick="return confirm('Delete the ticked orders?')"` }),
  ]);

export const check = (label: string, attrs: string) => `<label class="ui-check"><input type="checkbox" ${attrs}><span class="visually-hidden">${label}</span></label>`;
export const person = (o: { name: string; email?: string; initials?: string; color?: string }) =>
  `<div class="ui-person"><span class="ui-avatar ui-avatar-sm${o.color ? ` ui-avatar-${o.color}` : ""}" aria-hidden="true">${o.initials ?? initials(o.name)}</span><span class="ui-person-text"><b>${o.name}</b>${o.email ? `<small>${o.email}</small>` : ""}</span></div>`;
/** The lines of a row's menu. The last one stands apart. */
export const ROW_LINES = [
  { label: "View", icon: "eye", path: "", route: "show" },
  { label: "Edit", icon: "pencil", path: "/edit", route: "edit" },
  { label: "Send receipt", icon: "paper-plane-tilt", path: "/receipt", route: "receipt" },
  { label: "Cancel order", icon: "trash", path: "/cancel", route: "cancel", danger: true },
];
export type RowLine = (typeof ROW_LINES)[number];
export const rowMenu = (o: Order, list: RowLine[] = ROW_LINES, icons = true) =>
  `<details class="ui-dt-menu ui-dt-menu-end" data-ui-menu>\n  <summary class="${btnClasses({ label: "", variant: "ghost", color: "secondary", size: "sm", iconOnly: true, tip: "left" })}" aria-label="Actions for order #${o.n}" data-tooltip="Actions for order #${o.n}">${svg("dots-three")}</summary>\n  <div class="ui-dt-pop">\n${list.map((l) => `${l.danger ? "    <hr>\n" : ""}    <a href="/orders/${o.n}${l.path}" class="ui-dt-item${l.danger ? " ui-dt-item-danger" : ""}">${icons ? svg(l.icon) : ""}${l.label}</a>\n`).join("")}  </div>\n</details>`;

type Sortable = "number" | "date" | "total";
const SORTS: Record<Sortable, string> = { number: "Order", date: "Date", total: "Total" };
const sortButton = (label: string) => `<button type="button" class="ui-table-sort" data-ui-sort>${label} ${svg("caret-up-down")}</button>`;

export function rowHtml(o: Order): string {
  return [
    "<tr>",
    `  <td class="ui-cell-check">${check(`Select order #${o.n}`, `name="ids[]" value="${o.n}" form="orders-bulk" data-ui-select`)}</td>`,
    `  <td class="ui-cell-id">#${o.n}</td>`,
    `  <td data-label="Customer">${person(o)}</td>`,
    `  <td data-label="Date">${o.date}</td>`,
    `  <td data-label="Status"><span class="ui-badge ui-badge-${o.colour} ui-badge-dot">${o.status}</span></td>`,
    `  <td data-label="Payment" class="ui-cell-muted">${o.pay}</td>`,
    `  <td data-label="Total" class="ui-num">${o.total}</td>`,
    `  <td class="ui-cell-actions">\n${indent(rowMenu(o), 2)}\n  </td>`,
    "</tr>",
  ].join("\n");
}

/** How the table is laid out: the two options the example's controls change. */
export interface TableLook {
  mobile: "cards" | "scroll" | "columns";
  compact: boolean;
}
export const LOOK: TableLook = { mobile: "cards", compact: false };

const ordersTable = (rows: string[], look: TableLook) => {
  const th = (key: Sortable, attrs: string) => `<th scope="col" data-column="${key}"${attrs}>${sortButton(SORTS[key])}</th>`;
  const head = [
    `<th scope="col" class="ui-cell-check">${check("Select all orders on this page", "data-ui-select-all")}</th>`,
    th("number", ""),
    `<th scope="col" data-column="customer">Customer</th>`,
    th("date", ' data-priority="2"'),
    `<th scope="col" data-column="status" data-priority="2">Status</th>`,
    `<th scope="col" data-column="payment" data-priority="3">Payment</th>`,
    th("total", ' class="ui-num"'),
    `<th scope="col" class="ui-cell-actions"><span class="visually-hidden">Actions</span></th>`,
  ];
  return `<div data-ui-mobile="${look.mobile}">\n  <div class="ui-table-wrap">\n    <table class="ui-table ui-table-hover${look.compact ? " ui-table-compact" : ""}">\n      <thead>\n        <tr>\n${head.map((h) => `          ${h}`).join("\n")}\n        </tr>\n      </thead>\n      <tbody>\n${rows.map((r) => indent(r, 4)).join("\n")}\n      </tbody>\n    </table>\n  </div>\n</div>`;
};

/** The page numbers to show, like Laravel's: the ends, the pages around this one and "…" between. ui.js draws the same. */
export function pageNumbers(page: number, last: number): (number | "…")[] {
  const near = page <= 2 ? [1, 2, 3] : page >= last - 1 ? [last - 2, last - 1, last] : [page - 1, page, page + 1];
  const list = [...new Set([1, ...near, last])].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b);
  return list.flatMap((n, i) => (i && n - list[i - 1] > 1 ? ["…" as const, n] : [n]));
}

/** The page numbers, like x-ui.pagination draws them (without its own "Showing" line). */
export function pagesHtml(v: TableView = START): string {
  const last = Math.max(1, Math.ceil(v.total / v.per));
  const to = (n: number) => href(v, [`page=${n}`]);
  const step = (n: number, rel: "prev" | "next") => {
    const [label, icon] = rel === "prev" ? ["Previous", "caret-left"] : ["Next", "caret-right"];
    const inner = rel === "prev" ? `${svg(icon)}<span class="ui-page-label">${label}</span>` : `<span class="ui-page-label">${label}</span>${svg(icon)}`;
    return n < 1 || n > last ? `<li><span class="ui-page" aria-disabled="true">${inner}</span></li>` : `<li><a class="ui-page" href="${to(n)}" rel="${rel}" aria-label="${label} page">${inner}</a></li>`;
  };
  const numbers = pageNumbers(v.page, last).map((n) =>
    n === "…"
      ? `<span class="ui-page ui-page-gap">…</span>`
      : n === v.page
        ? `<span class="ui-page" aria-current="page">${n}</span>`
        : `<a class="ui-page" href="${to(n)}">${n}</a>`,
  );
  const items = [step(v.page - 1, "prev"), ...numbers.map((n) => `<li class="ui-page-n">${n}</li>`), `<li class="ui-page-count" style="display: none">Page ${v.page} of ${last}</li>`, step(v.page + 1, "next")];
  return `<nav aria-label="Pages">\n  <ul class="ui-pagination">\n${items.map((i) => `    ${i}`).join("\n")}\n  </ul>\n</nav>`;
}

const infoText = (v: TableView = START) => (v.total ? `Showing ${(v.page - 1) * v.per + 1}–${Math.min(v.total, v.page * v.per)} of ${v.total} orders` : "0 orders");

const PER = [10, 25, 50];
/** `per` are the rows-per-page choices. None hides the menu. */
export const footer = (v: TableView = { ...START, per: PER[0] }, per: number[] = PER) =>
  `<div class="ui-dt-foot">\n  <p class="ui-dt-info">${infoText(v)}</p>${per.length ? `\n  <div class="ui-dt-per">\n    <label for="orders-per-page">Rows per page</label>\n    <select id="orders-per-page" name="per_page" form="orders-find" class="ui-input ui-input-sm" data-ui-select data-ui-autosubmit>\n${per.map((n) => `      <option${n === v.per ? " selected" : ""}>${n}</option>`).join("\n")}\n    </select>\n  </div>` : ""}${v.total > v.per ? `\n${indent(pagesHtml(v))}` : ""}\n</div>`;

const browserFooter = () =>
  `<div class="ui-dt-foot">\n  <p class="ui-dt-info">${ORDERS.length} orders</p>\n  <div class="ui-dt-per">\n    <label for="orders-per-page">Rows per page</label>\n    <select id="orders-per-page" class="ui-input ui-input-sm" data-ui-select data-ui-per>\n${[5, 10, 25].map((n) => `      <option>${n}</option>`).join("\n")}\n    </select>\n  </div>\n</div>`;

/** The whole data table, as HTML. ui.js adds the filter chips and the pages. */
export const ordersHtml = (rows: string[] = ORDERS.map(rowHtml), look: TableLook = LOOK) =>
  `<div class="ui-dt" id="orders" data-ui-dt="client" data-ui-noun="orders">\n${[toolbar(), bulk(), ordersTable(rows, look), browserFooter()].map((p) => indent(p)).join("\n")}\n</div>`;

const FULL = ordersHtml();

/** A short list, with only a search box around it. */
const TEAM: [string, string, string, number][] = [
  ["Aisyah Rahman", "aisyah@kedaibatik.my", "Owner", 128],
  ["Daniel Tan", "daniel.tan@gmail.com", "Packing", 342],
  ["Priya Nair", "priya.nair@outlook.com", "Customer service", 87],
  ["Muhammad Hafiz", "hafiz@tokohafiz.com", "Packing", 296],
];
const CLIENT = `<div class="ui-dt" id="team" data-ui-dt="client" data-ui-noun="people">\n  <form id="team-find" class="ui-dt-toolbar" role="search" data-ui-toolbar>\n${indent(searchBox("team", "Search the team", true), 2)}\n  </form>\n  <div data-ui-mobile="cards">\n    <div class="ui-table-wrap">\n      <table class="ui-table ui-table-hover">\n        <thead>\n          <tr>\n            <th scope="col">${sortButton("Name")}</th>\n            <th scope="col">${sortButton("Role")}</th>\n            <th scope="col" class="ui-num">${sortButton("Orders packed")}</th>\n          </tr>\n        </thead>\n        <tbody>\n${TEAM.map(([name, email, role, n]) => `          <tr>\n            <td>${person({ name, email })}</td>\n            <td data-label="Role">${role}</td>\n            <td data-label="Orders packed" class="ui-num">${n}</td>\n          </tr>`).join("\n")}\n        </tbody>\n      </table>\n    </div>\n  </div>\n</div>`;

/** The shortest table that is still useful: the one people start with. */
export const START_HTML = `<div class="ui-dt" id="orders" data-ui-dt="client" data-ui-noun="orders">\n  <form class="ui-dt-toolbar" role="search" data-ui-toolbar>\n${indent(searchBox("orders", "Search", true), 2)}\n  </form>\n  <div data-ui-mobile="cards">\n    <div class="ui-table-wrap">\n      <table class="ui-table ui-table-hover">\n        <thead>\n          <tr>\n            <th scope="col">${sortButton("Order")}</th>\n            <th scope="col">Customer</th>\n            <th scope="col" class="ui-num">${sortButton("Total")}</th>\n          </tr>\n        </thead>\n        <tbody>\n${ORDERS.map((o) => `          <tr>\n            <td>#${o.n}</td>\n            <td>${o.name}</td>\n            <td class="ui-num">${o.total}</td>\n          </tr>`).join("\n")}\n        </tbody>\n      </table>\n    </div>\n  </div>\n${indent(browserFooter())}\n</div>`;

const COLUMNS_BLADE = `:columns="[
        'number' => ['Order', 'sort' => true],
        'customer' => 'Customer',
        'date' => ['Date', 'sort' => true, 'priority' => 2, 'hideable' => true],
        'status' => ['Status', 'priority' => 2],
        'payment' => ['Payment', 'priority' => 3, 'hideable' => true],
        'total' => ['Total', 'sort' => true, 'align' => 'end'],
        'actions' => '',
    ]"`;

const ROW_BLADE = `    @foreach ($orders as $order)
        <tr>
            <x-ui.row-check :value="$order->id" label="Select order {{ $order->number }}" />
            <td class="ui-cell-id">#{{ $order->number }}</td>
            <td><x-ui.person :name="$order->customer_name" :email="$order->customer_email" /></td>
            <td>{{ $order->created_at->format('j M Y') }}</td>
            <td><x-ui.badge :color="$order->statusColor" dot>{{ $order->status }}</x-ui.badge></td>
            <td class="ui-cell-muted">{{ $order->payment }}</td>
            <td class="ui-num">RM {{ $order->total }}</td>
            <td class="ui-cell-actions">
                <x-ui.row-actions label="Actions for order {{ $order->number }}">
                    <a href="/orders/{{ $order->id }}" class="ui-dt-item"><x-ui.icon name="eye" />View</a>
                    <a href="/orders/{{ $order->id }}/edit" class="ui-dt-item"><x-ui.icon name="pencil" />Edit</a>
                </x-ui.row-actions>
            </td>
        </tr>
    @endforeach`;

const FULL_BLADE = `<x-ui.data-table id="orders" :rows="$orders" search="Search orders" noun="orders" selectable bulk-action="/orders/bulk"
    ${COLUMNS_BLADE}
    :filters="['status' => ['Paid', 'Pending', 'Shipped', 'Refunded', 'Cancelled']]">
    <x-slot:actions>
        <x-ui.button variant="outline" color="secondary" icon="download" href="/orders/export">Export</x-ui.button>
        <x-ui.button icon="plus" href="/orders/create">New order</x-ui.button>
    </x-slot:actions>
    <x-slot:bulk>
        <x-ui.button variant="outline" color="secondary" size="sm" type="submit" name="action" value="ship">Mark as shipped</x-ui.button>
        <x-ui.button variant="soft" color="danger" size="sm" type="submit" name="action" value="delete" onclick="return confirm('Delete the ticked orders?')">Delete</x-ui.button>
    </x-slot:bulk>

${ROW_BLADE}
</x-ui.data-table>`;

/** For thousands of orders: the same tag, with a paginator. */
export const PAGED_CONTROLLER = `// routes/web.php
Route::get('/orders', [OrderController::class, 'index'])->name('orders.index');

// app/Http/Controllers/OrderController.php
public function index(Request $request)
{
    // Odd addresses (?sort[]=x) get turned away instead of breaking the page.
    $request->validate([
        'q' => ['nullable', 'string', 'max:100'],
        'sort' => ['nullable', 'string'],
        'direction' => ['nullable', 'in:asc,desc'],
        'status' => ['nullable', 'array'],
        'status.*' => ['string'],
        'per_page' => ['nullable', 'integer'],
    ]);

    // Only sort by the columns the table offers, in a direction that exists.
    $sorts = ['number' => 'number', 'date' => 'created_at', 'total' => 'total'];
    $sort = $sorts[$request->query('sort')] ?? 'created_at';
    $direction = $request->query('direction') === 'asc' ? 'asc' : 'desc';
    $perPage = in_array((int) $request->query('per_page'), [10, 25, 50], true) ? (int) $request->query('per_page') : 10;

    $orders = Order::query()
        ->when($request->query('q'), fn ($query, $q) => $query->where(fn ($w) => $w
            ->where('number', 'like', "%{$q}%")
            ->orWhere('customer_name', 'like', "%{$q}%")))
        ->when($request->query('status'), fn ($query, $status) => $query->whereIn('status', (array) $status))
        ->orderBy($sort, $direction)
        ->paginate($perPage)
        ->withQueryString();

    return view('orders.index', compact('orders'));
}`;

/** What the buttons above the ticked rows call. */
export const BULK_CONTROLLER = `// routes/web.php
Route::post('/orders/bulk', [OrderController::class, 'bulk'])->name('orders.bulk');

// app/Http/Controllers/OrderController.php
public function bulk(Request $request)
{
    $data = $request->validate([
        'ids' => ['required', 'array'],
        'ids.*' => ['integer'],
        'action' => ['required', 'in:ship,delete'],
    ]);
    // Check the user may change these orders (a policy) before you do.
    $orders = Order::whereIn('id', $data['ids']);
    $data['action'] === 'ship' ? $orders->update(['status' => 'Shipped']) : $orders->delete();

    return back()->with('success', count($data['ids']).' orders updated.');
}`;

const ICON_PROPS = ["magnifying-glass", "funnel", "columns", "x", "caret-up-down", "arrow-up", "arrow-down"];

/** The Orders example's code for the layout its controls ask for. */
export function ordersCode(look: TableLook): { html: string; blade: string } {
  const extra = `${look.mobile === "cards" ? "" : ` mobile="${look.mobile}"`}${look.compact ? " compact" : ""}`;
  return { html: ordersHtml(undefined, look), blade: FULL_BLADE.replace('bulk-action="/orders/bulk"', (m) => m + extra) };
}

export const DATA_TABLE: UiComponent = {
  id: "data-table",
  name: "Data table",
  group: "display",
  tag: "x-ui.data-table",
  since: 6,
  script: true,
  lede: "An admin table with search, filters, sorting and bulk actions.",
  basic: {
    text: "Give it your list and the columns. Each row is a normal <code>&lt;tr&gt;</code>, so you decide what goes in the cells. Search, sorting and pages work by themselves, with no page load.",
    code: "<x-ui.data-table id=\"orders\" :rows=\"$orders\" noun=\"orders\"\n    :columns=\"['number' => ['Order', 'sort' => true], 'customer' => 'Customer', 'total' => ['Total', 'sort' => true, 'align' => 'end']]\">\n    @foreach ($orders as $order)\n        <tr>\n            <td>#{{ $order->number }}</td>\n            <td>{{ $order->customer_name }}</td>\n            <td class=\"ui-num\">RM {{ $order->total }}</td>\n        </tr>\n    @endforeach\n</x-ui.data-table>",
  },
  uses: ["table-toolbar", "column-picker", "filter-chips", "bulk-actions", "row-check", "table-footer", "person", "row-actions", "pagination", "icon"],
  icons: ICON_PROPS,
  examples: [
    {
      id: "orders",
      title: "Orders",
      text: "Search, filter, sort and change pages. It all happens in the browser, so there is nothing to submit. Tick a few rows to see the bulk bar.",
      blade: FULL_BLADE,
      html: FULL,
      demo: "table",
      column: true,
      minHeight: 640,
    },
    {
      id: "client",
      title: "A short list",
      text: "Leave out what you don't need. With only a few rows, the pages and rows per page stay away by themselves.",
      blade: `<x-ui.data-table id="team" :rows="$members" search="Search the team" noun="people"
    :columns="['name' => ['Name', 'sort' => true], 'role' => ['Role', 'sort' => true], 'orders' => ['Orders packed', 'sort' => true, 'align' => 'end']]">
    @foreach ($members as $member)
        <tr>
            <td><x-ui.person :name="$member->name" :email="$member->email" /></td>
            <td>{{ $member->role }}</td>
            <td class="ui-num">{{ $member->orders_packed }}</td>
        </tr>
    @endforeach
</x-ui.data-table>`,
      html: CLIENT,
      column: true,
    },
  ],
  options: [
    ["id", "table", "Names the table's forms, and where the column picker remembers its choice. Give each table on a page its own."],
    ["rows", "required", "Your list, from <code>->get()</code>. For thousands of rows, the paginator from <code>->paginate()</code>: the server then does the search and pages."],
    ["columns", "[]", "The columns to show: <code>'total' => 'Total'</code>. Add <code>'sort' => true</code> to make one sortable (numbers, money and dates are recognised), <code>'align' => 'end'</code> for numbers, or <code>'hideable' => true</code> for the column picker. A column named <code>''</code> holds the row menu."],
    ["filters", "[]", "A filter menu for each key: <code>'status' => ['Paid', 'Pending']</code>. The key is the column to look in, or a <code>data-status</code> on each row."],
    ["search", "Search", "The search box's placeholder. <code>false</code> hides the box."],
    ["selectable", "false", "Adds a tick box to each row, and the bulk bar."],
    ["bulk-action", "this page", "Where the bulk bar sends the ticked rows, as <code>ids[]</code> and the button's <code>action</code>."],
    ["mobile", "cards", "How it looks on phones: <code>cards</code>, <code>scroll</code> or <code>columns</code>."],
    ["compact", "false", "Tighter rows, to fit more on a screen."],
    ["noun", "rows", "Names the rows in the footer: \"Showing 1–10 of 248 orders\"."],
    ["per-page", "[10, 25, 50]", "The rows-per-page choices. It starts with the first. <code>[]</code> shows every row."],
    ["empty", "Nothing here yet.", "The message when there are no rows. A search that finds nothing gets its own, with a way back."],
    ["client", "by the rows", "<code>false</code> leaves search, sorting and pages to your server, <code>true</code> to the browser. You rarely need it: a list works in the browser, a paginator on the server."],
    ["actions slot", "none", "Buttons beside the search. Use links or <code>type=\"button\"</code>, since the toolbar is a form."],
    ["bulk slot", "none", "Buttons for the ticked rows: <code>type=\"submit\"</code> with a <code>name</code> and <code>value</code>."],
  ],
  a11y: [
    "<b>Search form.</b> The toolbar is marked as a search (<code>role=\"search\"</code>), and every field has a label, the tick boxes too.",
    "<b>Sorting.</b> A sorted heading tells screen readers its direction, with <code>aria-sort</code>.",
    "<b>Menus.</b> Filter menus open with Enter or Space, and close with Escape.",
    "<b>Bulk bar.</b> It says how many rows are ticked. Select all shows a dash when only some are.",
  ],
  usage: PAGED_CONTROLLER,
  usageLabel: "Controller for thousands of rows",
  source: `{{-- A table for admin pages: search, filters, sorting, ticking rows and pages. Needs ui.js 2.14 or later. Docs: /components/data-table
     Give it a list (->get()) and it all works in the browser. Give it a paginator (->paginate()) and your controller does it. --}}
@props([
    'id' => 'table',
    'rows' => [],
    'columns' => [],
    'filters' => [],
    'search' => 'Search',
    'selectable' => false,
    'bulkAction' => null,
    'mobile' => 'cards',
    'compact' => false,
    'noun' => 'rows',
    'perPage' => [10, 25, 50],
    'empty' => 'Nothing here yet.',
    'client' => null,  // by itself: a list works in the browser, a paginator on the server
])

@php
    $paged = $rows instanceof \\Illuminate\\Contracts\\Pagination\\Paginator || $rows instanceof \\Illuminate\\Contracts\\Pagination\\CursorPaginator;
    $client ??= ! $paged;
    $hideable = [];
    foreach ($columns as $key => $column) {
        if (is_array($column) && ($column['hideable'] ?? false)) $hideable[$key] = $column[0];
    }
    $q = is_string(request('q')) ? request('q') : null;
    $searching = filled($q) || collect(array_keys($filters))->contains(fn ($name) => filled(request($name)));
    $span = count($columns) + ($selectable ? 1 : 0);
@endphp

<div {{ $attributes->class(['ui-dt'])->merge(['id' => $id]) }} data-ui-dt="{{ $client ? 'client' : 'server' }}" data-ui-noun="{{ $noun }}">
    <x-ui.table-toolbar :id="$id" :search="$search" :filters="$filters" :columns="$hideable" :client="$client">{{ $actions ?? '' }}</x-ui.table-toolbar>
    @unless ($client)
        <x-ui.filter-chips :filters="$filters" />
    @endunless
    @if ($selectable && isset($bulk))
        <x-ui.bulk-actions :id="$id" :action="$bulkAction" :noun="$noun">{{ $bulk }}</x-ui.bulk-actions>
    @endif
    <div data-ui-mobile="{{ $mobile }}">
        <div class="ui-table-wrap">
            <table @class(['ui-table', 'ui-table-hover', 'ui-table-compact' => $compact])>
                <thead>
                    <tr>
                        @if ($selectable)
                            <th scope="col" class="ui-cell-check"><label class="ui-check"><input type="checkbox" data-ui-select-all><span class="ui-sr-only">Select all {{ $noun }} on this page</span></label></th>
                        @endif
                        @foreach ($columns as $key => $column)
                            @php
                                $c = is_array($column) ? $column : [$column];
                                $end = ($c['align'] ?? null) === 'end';
                                $sorted = ! $client && request('sort') === $key;
                                $asc = request('direction') === 'asc';
                            @endphp
                            @if ($c[0] === '')
                                <th scope="col" class="ui-cell-actions"><span class="ui-sr-only">Actions</span></th>
                            @else
                                <th scope="col" data-column="{{ $key }}" @class(['ui-num' => $end]) @isset($c['priority']) data-priority="{{ $c['priority'] }}" @endisset @if ($sorted) aria-sort="{{ $asc ? 'ascending' : 'descending' }}" @endif>
                                    @if (($c['sort'] ?? false) && $client)
                                        <button type="button" class="ui-table-sort" data-ui-sort="{{ is_string($c['sort']) ? $c['sort'] : '' }}">{{ $c[0] }} <x-ui.icon name="caret-up-down" /></button>
                                    @elseif ($c['sort'] ?? false)
                                        <a href="{{ request()->fullUrlWithQuery(['sort' => $key, 'direction' => $sorted && $asc ? 'desc' : 'asc', 'page' => null]) }}" class="ui-table-sort">{{ $c[0] }} <x-ui.icon :name="$sorted ? ($asc ? 'arrow-up' : 'arrow-down') : 'caret-up-down'" /></a>
                                    @else
                                        {{ $c[0] }}
                                    @endif
                                </th>
                            @endif
                        @endforeach
                    </tr>
                </thead>
                <tbody>
                    @if (trim($slot) === '')
                        <tr>
                            <td colspan="{{ max(1, $span) }}" class="ui-table-empty">
                                @if ($searching && ! $client)
                                    No {{ $noun }} match {{ filled($q) ? '“'.$q.'”' : 'these filters' }}.
                                    <a href="{{ url()->current() }}">Clear search and filters</a>
                                @else
                                    {{ $empty }}
                                @endif
                            </td>
                        </tr>
                    @else
                        {{ $slot }}
                    @endif
                </tbody>
            </table>
        </div>
    </div>
    @if ($paged || ($client && $perPage))
        <x-ui.table-footer :id="$id" :rows="$rows" :per-page="$perPage" :noun="$noun" :client="$client" />
    @endif
</div>
`,
};

export const TABLE_TOOLBAR: UiComponent = {
  id: "table-toolbar",
  name: "Table toolbar",
  group: "tables",
  tag: "x-ui.table-toolbar",
  since: 6,
  lede: "Search, filter menus and buttons above a table, as one GET form.",
  uses: ["column-picker", "icon"],
  icons: ["magnifying-glass", "funnel"],
  examples: [
    {
      id: "basic",
      title: "Search, a filter menu and buttons",
      text: 'Use it around your own table, or inside <code>x-ui.data-table</code>. Searching keeps the sort and goes back to page 1. The filter menu is a <code>&lt;details&gt;</code>, so it opens without a script, and Apply sends <code>?status[]=Paid&amp;status[]=Shipped</code>. Buttons in the slot are links or <code>type="button"</code>, since the toolbar is a form.',
      blade: `<x-ui.table-toolbar id="orders" search="Search orders" :filters="['status' => ['Paid', 'Pending', 'Shipped', 'Refunded', 'Cancelled']]">
    <x-ui.button icon="plus" href="/orders/create">New order</x-ui.button>
</x-ui.table-toolbar>`,
      html: `<form id="orders-find" method="get" action="/orders" role="search" class="ui-dt-toolbar" data-ui-toolbar>\n${indent(searchBox("orders", "Search orders"))}\n${indent(statusMenu())}\n  <div class="ui-dt-actions">\n    ${btnHtml({ label: "New order", icon: "plus", href: "/orders/create" })}\n  </div>\n</form>`,
      preview: `<div style="min-height: 19rem">\n<form id="orders-find" method="get" action="/orders" role="search" class="ui-dt-toolbar">\n${indent(searchBox("orders", "Search orders"))}\n${indent(statusMenu().replace("<details ", "<details open "))}\n  <div class="ui-dt-actions">\n    ${btnHtml({ label: "New order", icon: "plus", href: "/orders/create" })}\n  </div>\n</form>\n</div>`,
      column: true,
    },
  ],
  options: [
    ["id", "table", "Names the form <code>{id}-find</code>. A footer's rows per page joins it."],
    ["search", "Search", "The placeholder for <code>?q=</code>. <code>false</code> hides the box."],
    ["filters", "[]", "<code>'status' => ['Paid', 'Pending']</code>, or <code>value => label</code>."],
    ["columns", "[]", "<code>key => 'Name'</code>, for the column picker."],
    ["client", "false", "For a list that is searched in the browser. <code>x-ui.data-table</code> sets it."],
    ["slot", "none", "Buttons on the right."],
  ],
  a11y: ['<b>Search form.</b> It has <code>role="search"</code>, and the box has a label that\'s hidden visually.', "<b>Filter menus.</b> Each is a fieldset with a legend."],
  source: `{{-- Search, filter menus and buttons above a table, as one GET form ({id}-find). Docs: /components/table-toolbar --}}
@props(['id' => 'table', 'search' => 'Search', 'filters' => [], 'columns' => [], 'client' => false])

<form id="{{ $id }}-find" method="get" action="{{ url()->current() }}" role="search" {{ $attributes->class(['ui-dt-toolbar']) }} data-ui-toolbar>
    @unless ($client)
        {{-- Searching or filtering keeps the sort, and starts again at page 1. --}}
        @foreach (['sort', 'direction'] as $keep)
            @if (is_string(request($keep)) && filled(request($keep)))
                <input type="hidden" name="{{ $keep }}" value="{{ request($keep) }}">
            @endif
        @endforeach
    @endunless
    @if ($search !== false)
        <div class="ui-dt-search">
            <label for="{{ $id }}-q" class="ui-sr-only">{{ $search }}</label>
            <x-ui.icon name="magnifying-glass" />
            <input type="search" id="{{ $id }}-q" name="q" value="{{ is_string(request('q')) ? request('q') : '' }}" placeholder="{{ $search }}" class="ui-input" @if ($client) data-ui-search @endif>
        </div>
    @endif
    @foreach ($filters as $name => $options)
        @php
            $chosen = array_values(array_filter((array) request($name, []), 'is_string'));
            $label = \\Illuminate\\Support\\Str::headline($name);
        @endphp
        <details class="ui-dt-menu" data-ui-menu>
            <summary class="ui-btn ui-btn-outline ui-btn-secondary"><x-ui.icon name="funnel" />{{ $label }}@if (count($chosen)) <span class="ui-dt-count">{{ count($chosen) }}</span>@endif</summary>
            <div class="ui-dt-pop">
                <fieldset class="ui-dt-options">
                    <legend>{{ $label }}</legend>
                    @foreach ($options as $value => $text)
                        @php $value = is_int($value) ? $text : $value; @endphp
                        <label class="ui-check"><input type="checkbox" name="{{ $name }}[]" value="{{ $value }}" @checked(in_array((string) $value, $chosen, true))> {{ $text }}</label>
                    @endforeach
                </fieldset>
                @unless ($client)
                    <button type="submit" class="ui-btn ui-btn-sm ui-btn-block">Apply</button>
                @endunless
            </div>
        </details>
    @endforeach
    @if ($columns)
        <x-ui.column-picker :columns="$columns" />
    @endif
    @if (trim($slot) !== '')
        <div class="ui-dt-actions">{{ $slot }}</div>
    @endif
</form>
`,
};

export const COLUMN_PICKER: UiComponent = {
  id: "column-picker",
  name: "Column picker",
  group: "tables",
  tag: "x-ui.column-picker",
  since: 6,
  script: true,
  lede: "Lets people hide the columns they don't need.",
  uses: ["icon"],
  icons: ["columns"],
  examples: [
    {
      id: "basic",
      title: "Show or hide columns",
      text: "Each box names a column by the <code>data-column</code> on its heading. ui.js hides the columns and remembers the choice per table, by its <code>id</code>, so the page opens the same way next time. Without ui.js the picker stays out of sight.",
      blade: `<x-ui.column-picker :columns="['date' => 'Date', 'payment' => 'Payment']" />`,
      html: columnPicker([["date", "Date"], ["payment", "Payment"]]),
      preview: `<div style="min-height: 9.5rem">${columnPicker([["date", "Date"], ["payment", "Payment"]]).replace(" hidden>", " open>")}</div>`,
    },
  ],
  options: [["columns", "[]", "<code>key => 'Name'</code> for the columns people may hide. The key matches <code>data-column</code> on the heading."]],
  a11y: ["<b>Fieldset.</b> The tick boxes sit in a fieldset with a legend. Hidden columns are hidden from screen readers too."],
  source: `{{-- Show or hide a table's columns; ui.js does it and remembers. Docs: /components/column-picker --}}
@props(['columns' => []])

<details {{ $attributes->class(['ui-dt-menu']) }} data-ui-menu data-ui-columns hidden>
    <summary class="ui-btn ui-btn-outline ui-btn-secondary"><x-ui.icon name="columns" />Columns</summary>
    <div class="ui-dt-pop">
        <fieldset class="ui-dt-options">
            <legend>Show columns</legend>
            @foreach ($columns as $key => $label)
                <label class="ui-check"><input type="checkbox" data-ui-column="{{ $key }}" checked> {{ $label }}</label>
            @endforeach
        </fieldset>
    </div>
</details>
`,
};

export const FILTER_CHIPS: UiComponent = {
  id: "filter-chips",
  name: "Filter chips",
  group: "tables",
  tag: "x-ui.filter-chips",
  since: 6,
  lede: "The search and filters in use, each with a button to remove it.",
  uses: ["icon"],
  icons: ["x"],
  examples: [
    {
      id: "basic",
      title: "Filters in use",
      text: "It reads them from the page address, so you only pass the filter names. Removing one keeps the others, the sort and rows per page, and goes back to page 1. Nothing shows when no filter is in use.",
      blade: `<x-ui.filter-chips :filters="['status' => ['Paid', 'Pending', 'Shipped', 'Refunded', 'Cancelled']]" />`,
      html: chipsHtml(),
    },
  ],
  options: [["filters", "[]", "The same filters as the toolbar: <code>'status' => [...]</code>. The search gets a chip too."]],
  a11y: ["<b>Remove buttons.</b> Each says what it removes, like Remove Status: Paid."],
  source: `{{-- The search and filters in use, each removable, and Clear filters. Docs: /components/filter-chips --}}
@props(['filters' => []])

@php
    $chips = [];
    if (is_string(request('q')) && filled(request('q'))) $chips[] = ['Search', request('q'), request()->fullUrlWithQuery(['q' => null, 'page' => null])];
    foreach (array_keys($filters) as $name) {
        $chosen = array_values(array_filter((array) request($name, []), 'is_string'));
        foreach ($chosen as $value) {
            $rest = array_values(array_diff($chosen, [$value]));
            $chips[] = [\\Illuminate\\Support\\Str::headline($name), $filters[$name][$value] ?? $value, request()->fullUrlWithQuery([$name => $rest ?: null, 'page' => null])];
        }
    }
@endphp

@if ($chips)
    <div {{ $attributes->class(['ui-dt-chips']) }}>
        @foreach ($chips as [$label, $value, $url])
            <span class="ui-chip">{{ $label }}: <b>{{ $value }}</b><a href="{{ $url }}" aria-label="Remove {{ $label }}: {{ $value }}"><x-ui.icon name="x" /></a></span>
        @endforeach
        <a href="{{ request()->fullUrlWithQuery(['q' => null, 'page' => null] + array_fill_keys(array_keys($filters), null)) }}" class="ui-dt-clear">Clear filters</a>
    </div>
@endif
`,
};

export const BULK_ACTIONS: UiComponent = {
  id: "bulk-actions",
  name: "Bulk actions",
  group: "tables",
  tag: "x-ui.bulk-actions",
  since: 6,
  script: true,
  lede: "Buttons for the ticked rows, in a form the tick boxes belong to.",
  uses: [],
  examples: [
    {
      id: "basic",
      title: "With the ticked orders",
      text: 'Put <code>type="submit"</code> buttons with a <code>name</code> and <code>value</code> in it. Your controller gets <code>ids[]</code> and <code>action</code>, so check the user may change those rows. With ui.js the bar shows only while rows are ticked, and says how many. Ask before anything that can\'t be undone, like Delete here.',
      blade: `<x-ui.bulk-actions id="orders" action="/orders/bulk" noun="orders">
    <x-ui.button variant="outline" color="secondary" size="sm" type="submit" name="action" value="ship">Mark as shipped</x-ui.button>
    <x-ui.button variant="soft" color="danger" size="sm" type="submit" name="action" value="delete" onclick="return confirm('Delete the ticked orders?')">Delete</x-ui.button>
</x-ui.bulk-actions>`,
      html: bulk(),
    },
  ],
  options: [
    ["id", "table", "Names the form <code>{id}-bulk</code>. The <code>x-ui.row-check</code> boxes belong to it."],
    ["action", "this page", "Where the form is sent."],
    ["noun", "rows", "Names the rows, as in With the ticked orders, until ui.js counts them."],
  ],
  a11y: ["<b>Count first.</b> The bar starts with the count, so it's read before the buttons."],
  source: `{{-- What to do with the ticked rows: a POST form the row tick boxes belong to. ui.js shows it while rows are ticked. Docs: /components/bulk-actions --}}
@props(['id' => 'table', 'action' => null, 'noun' => 'rows'])

<form id="{{ $id }}-bulk" method="post" action="{{ $action ?? url()->current() }}" {{ $attributes->class(['ui-dt-bulk']) }} data-ui-bulk>
    @csrf
    <span class="ui-dt-selected" data-ui-bulk-count>With the ticked {{ $noun }}:</span>
    {{ $slot }}
    <button type="button" class="ui-btn ui-btn-ghost ui-btn-secondary ui-btn-sm" data-ui-bulk-clear hidden>Clear</button>
</form>
`,
};

export const ROW_CHECK: UiComponent = {
  id: "row-check",
  name: "Row tick box",
  group: "tables",
  tag: "x-ui.row-check",
  since: 6,
  lede: "The tick box at the start of a row, for bulk actions.",
  uses: [],
  examples: [
    {
      id: "basic",
      title: "In a row",
      text: "Give it the row's id and a label for screen readers. Inside <code>x-ui.data-table</code> it finds the bulk form by itself; elsewhere, give it the table's <code>id</code> too. A heading box with <code>data-ui-select-all</code> ticks every row, with ui.js.",
      blade: `<tr>
    <x-ui.row-check :value="$order->id" label="Select order {{ $order->number }}" />
    <td>#{{ $order->number }}</td>
</tr>`,
      html: `<table class="ui-table">\n  <tbody>\n    <tr>\n      <td class="ui-cell-check">${check("Select order #1052", 'name="ids[]" value="1052" form="orders-bulk" data-ui-select')}</td>\n      <td>#1052</td>\n    </tr>\n  </tbody>\n</table>`,
    },
  ],
  options: [
    ["value", "required", "The row's id, sent as <code>ids[]</code>."],
    ["label", "Select", "What screen readers say, like Select order #1052."],
    ["id", "the table's", "The table's id, when it's not inside <code>x-ui.data-table</code>."],
  ],
  a11y: ["<b>Label.</b> It's hidden visually, but read out."],
  source: `{{-- A row's tick box for bulk actions. Inside x-ui.data-table it uses the table's id. Docs: /components/row-check --}}
@aware(['id' => 'table'])
@props(['value', 'label' => 'Select', 'id' => 'table'])

<td class="ui-cell-check"><label class="ui-check"><input type="checkbox" name="ids[]" value="{{ $value }}" form="{{ $id }}-bulk" data-ui-select><span class="ui-sr-only">{{ $label }}</span></label></td>
`,
};

export const PERSON: UiComponent = {
  id: "person",
  name: "Person cell",
  group: "tables",
  tag: "x-ui.person",
  since: 6,
  lede: "A person's initials, name and email, for a table cell or anywhere else.",
  uses: [],
  examples: [
    {
      id: "basic",
      title: "Name and email",
      text: "The initials come from the name. Pass <code>initials</code> or a <code>color</code> to change them. A long name or email ends with … instead of widening the column.",
      blade: `<x-ui.person name="Aisyah Rahman" email="aisyah@kedaibatik.my" />`,
      html: person(ORDERS[0]),
    },
  ],
  options: [
    ["name", "required", "Their name."],
    ["email", "none", "A second line, in muted text."],
    ["initials", "from the name", "What the circle shows."],
    ["color", "primary", "The circle's colour, like <code>success</code>."],
  ],
  a11y: ["<b>Read once.</b> The initials are hidden from screen readers, so the name is read only once."],
  source: `{{-- A person: initials, name and email. Docs: /components/person --}}
@props(['name', 'email' => null, 'initials' => null, 'color' => null])

@php
    $initials ??= collect(preg_split('/\\s+/', trim($name)))->filter()->take(2)->map(fn ($w) => mb_substr($w, 0, 1))->join('');
@endphp

<div {{ $attributes->class(['ui-person']) }}>
    <span @class(['ui-avatar', 'ui-avatar-sm', 'ui-avatar-'.$color => $color]) aria-hidden="true">{{ $initials }}</span>
    <span class="ui-person-text"><b>{{ $name }}</b>@if ($email)<small>{{ $email }}</small>@endif</span>
</div>
`,
};

export const ROW_ACTIONS: UiComponent = {
  id: "row-actions",
  name: "Row menu",
  group: "tables",
  tag: "x-ui.row-actions",
  since: 6,
  lede: "The ⋯ menu at the end of a table row.",
  uses: ["icon"],
  icons: ["dots-three"],
  examples: [
    {
      id: "basic",
      title: "View, edit and more",
      text: 'Items are <code>&lt;a class="ui-dt-item"&gt;</code>, or buttons in a form. Put the risky one last, after an <code>&lt;hr&gt;</code>, with <code>ui-dt-item-danger</code>. It\'s a <code>&lt;details&gt;</code>, so it opens without a script. ui.js keeps it on screen, closes it with Escape or a click elsewhere, and keeps only one open.',
      blade: `<x-ui.row-actions label="Actions for order {{ $order->number }}">
    <a href="{{ route('orders.show', $order) }}" class="ui-dt-item"><x-ui.icon name="eye" />View</a>
    <a href="{{ route('orders.edit', $order) }}" class="ui-dt-item"><x-ui.icon name="pencil" />Edit</a>
    <a href="{{ route('orders.receipt', $order) }}" class="ui-dt-item"><x-ui.icon name="paper-plane-tilt" />Send receipt</a>
    <hr>
    <a href="{{ route('orders.cancel', $order) }}" class="ui-dt-item ui-dt-item-danger"><x-ui.icon name="trash" />Cancel order</a>
</x-ui.row-actions>`,
      html: rowMenu(ORDERS[0]),
      preview: `<div style="display: flex; justify-content: flex-end; min-height: 12rem">${rowMenu(ORDERS[0]).replace("<details ", "<details open ")}</div>`,
    },
  ],
  options: [
    ["label", "Actions", "The button's name, like Actions for order #1052. It shows as a tooltip, and screen readers read it."],
    ["slot", "required", "The items."],
  ],
  a11y: ["<b>Keyboard.</b> The ⋯ button has a label, which shows as a tooltip. The menu opens with Enter or Space, and ui.js closes it with Escape."],
  source: `{{-- The ⋯ menu at the end of a row. ui.js keeps it on screen and closes it. Docs: /components/row-actions --}}
@props(['label' => 'Actions'])

<details {{ $attributes->class(['ui-dt-menu', 'ui-dt-menu-end']) }} data-ui-menu>
    <summary class="ui-btn ui-btn-ghost ui-btn-secondary ui-btn-sm ui-btn-icon ui-tooltip ui-tooltip-left" aria-label="{{ $label }}" data-tooltip="{{ $label }}"><x-ui.icon name="dots-three" /></summary>
    <div class="ui-dt-pop">
        {{ $slot }}
    </div>
</details>
`,
};

export const TABLE_FOOTER: UiComponent = {
  id: "table-footer",
  name: "Table footer",
  group: "tables",
  tag: "x-ui.table-footer",
  since: 6,
  lede: "The row count, rows per page and pages, under a table.",
  uses: ["pagination", "icon"],
  examples: [
    {
      id: "basic",
      title: "Count, rows per page, pages",
      text: "Rows per page joins the toolbar's form, so it keeps the search, filters and sort. ui.js 2.7.1 or later draws it as a select menu and applies it straight away. Without ui.js, it's sent with the next search. Read it as <code>per_page</code> in your controller, and allow only the numbers you offer.",
      blade: `<x-ui.table-footer id="orders" :rows="$orders" noun="orders" :per-page="[10, 25, 50]" />`,
      html: footer(),
    },
  ],
  options: [
    ["rows", "required", "The paginator from <code>->paginate()</code>."],
    ["client", "false", "For a list that is paged in the browser. <code>x-ui.data-table</code> sets it."],
    ["id", "table", "The toolbar's form, <code>{id}-find</code>, that rows per page joins."],
    ["per-page", "[10, 25, 50]", "The rows-per-page choices. <code>[]</code> hides the menu."],
    ["noun", "rows", "Names the rows: Showing 1–10 of 248 orders."],
  ],
  a11y: ["<b>Labels.</b> Rows per page is a labelled select, and the pages are a nav with <code>aria-current</code> on this page."],
  source: `{{-- Under a table: the count, rows per page and the pages. Docs: /components/table-footer --}}
@props(['id' => 'table', 'rows', 'perPage' => [10, 25, 50], 'noun' => 'rows', 'client' => false])

<div {{ $attributes->class(['ui-dt-foot']) }}>
    @if ($rows instanceof \\Illuminate\\Contracts\\Pagination\\LengthAwarePaginator)
        <p class="ui-dt-info">Showing {{ $rows->firstItem() ?? 0 }}–{{ $rows->lastItem() ?? 0 }} of {{ $rows->total() }} {{ $noun }}</p>
    @elseif ($client)
        <p class="ui-dt-info">{{ count($rows) }} {{ $noun }}</p>
    @endif
    @if ($perPage)
        <div class="ui-dt-per">
            <label for="{{ $id }}-per-page">Rows per page</label>
            <select id="{{ $id }}-per-page" class="ui-input ui-input-sm" data-ui-select @if ($client) data-ui-per @else name="per_page" form="{{ $id }}-find" data-ui-autosubmit @endif>
                @foreach ($perPage as $n)
                    <option value="{{ $n }}" @selected(! $client && (int) $rows->perPage() === (int) $n)>{{ $n }}</option>
                @endforeach
            </select>
        </div>
    @endif
    @unless ($client)
        <x-ui.pagination :paginator="$rows" :info="false" />
    @endunless
</div>
`,
};

export const TABLE_PARTS = [TABLE_TOOLBAR, FILTER_CHIPS, BULK_ACTIONS, ROW_CHECK, COLUMN_PICKER, ROW_ACTIONS, PERSON, TABLE_FOOTER];
