/**
 * The data table's preview runs ui.js, like a page of your own. Only the buttons for ticked rows need a
 * server, and the preview has none, so this changes the rows the way the server would.
 */
const listening = new WeakSet<Document>();

export function wireDataTable(d: Document) {
  if (listening.has(d)) return;
  listening.add(d);
  d.addEventListener("click", (e) => {
    const button = (e.target as Element).closest?.<HTMLButtonElement>('#orders-bulk button[type="submit"]');
    if (!button) return;
    for (const box of d.querySelectorAll<HTMLInputElement>("#orders input[data-ui-select]:checked")) {
      const row = box.closest("tr")!;
      if (button.value === "delete") {
        if (row.nextElementSibling?.classList.contains("ui-table-details")) row.nextElementSibling.remove();
        row.remove();
        continue;
      }
      box.checked = false;
      const badge = row.querySelector(".ui-badge");
      if (badge) Object.assign(badge, { className: "ui-badge ui-badge-info ui-badge-dot", textContent: "Shipped" });
      // ui.js looks again when rows come or go.
      row.parentNode!.insertBefore(row, row.nextSibling);
    }
  });
}
