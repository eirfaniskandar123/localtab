/** The pages the playgrounds stand on. Each has an empty place, where the component goes. */
const SPOT = "<div data-spot></div>";
const details = (rows: [string, string][]) => `<dl class="ui-details">${rows.map(([dt, dd]) => `<div class="ui-details-row"><dt>${dt}</dt><dd>${dd}</dd></div>`).join("")}</dl>`;

/** An order, with the component beside its name or below its address. */
export const orderPage = (at: "top" | "address") => `<div class="p-4">
  <div class="d-flex flex-wrap align-items-center gap-3 mb-4"><h1 class="h4 mb-0">Order #1042</h1>${at === "top" ? SPOT : ""}</div>
  <div class="ui-card">
    ${details([["Customer", "Aisyah Rahman"], ["Address", "12 Jalan Bunga"], ["Items", "3"], ["Total", "RM 184.00"]])}
    ${at === "address" ? `<div class="mt-3">${SPOT}</div>` : ""}
  </div>
</div>`;

const ROWS = [["#1042", "Aisyah Rahman", "RM 184.00"], ["#1041", "Daniel Lee", "RM 62.50"], ["#1040", "Siti Aminah", "RM 240.00"]];

/** A list of orders, with the component beside its name. */
export const listPage = `<div class="p-4">
  <div class="d-flex align-items-center justify-content-between gap-3 mb-3"><h1 class="h4 mb-0">Orders</h1>${SPOT}</div>
  <table class="ui-table">
    <thead><tr><th>Order</th><th>Customer</th><th class="text-end">Total</th></tr></thead>
    <tbody>${ROWS.map(([n, who, total]) => `<tr><td>${n}</td><td>${who}</td><td class="text-end">${total}</td></tr>`).join("")}</tbody>
  </table>
</div>`;

/** A list of orders. The first one's Delete works. */
export const ordersPage = `<div class="p-4">
  <h1 class="h4 mb-3">Orders</h1>
  <table class="ui-table">
    <thead><tr><th>Order</th><th>Customer</th><th class="text-end">Total</th><th></th></tr></thead>
    <tbody>${ROWS
      .map(([n, who, total], i) => `<tr><td>${n}</td><td>${who}</td><td class="text-end">${total}</td><td class="text-end">${i ? "" : SPOT}</td></tr>`)
      .join("")}</tbody>
  </table>
</div>`;
