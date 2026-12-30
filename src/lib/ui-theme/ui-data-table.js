// Data tables (data-ui-dt): what plain HTML can't do by itself.
// - Menus (<details data-ui-menu>): one open at a time, closed with Escape or a click elsewhere, and
//   kept on screen: over a table that scrolls, the menu is placed as position: fixed.
// - Ticking rows (input[data-ui-select]; the same attribute on a <select> is a select menu): select all ([data-ui-select-all], half-ticked for some), the
//   ticked rows get aria-selected, and the bulk bar ([data-ui-bulk]) shows the count instead of the toolbar.
// - The column picker ([data-ui-columns]): hides columns (th[data-column]) and remembers it per table.
// - select[data-ui-autosubmit] sends its form when it changes (rows per page).
// - data-ui-dt="client": all the rows are in the page. Search ([data-ui-search]), filters (tick boxes in the
//   toolbar, named after a column), sorting (button[data-ui-sort]), rows per page (select[data-ui-per]) and
//   pages work here, with nothing to send. data-ui-noun names the rows in the count.
// - data-ui-dt="server": the page holds one page of rows. Searching, filtering, sorting and changing pages
//   fetch the same address the form and links have, and only the table changes. If that fails, the page
//   opens the address as it would without this script.
export function uiDataTables(root) {
  const doc = root.ownerDocument || root;
  const win = doc.defaultView || window;
  const scope = root.querySelectorAll ? root : doc;
  const NS = "http://www.w3.org/2000/svg";
  const ICONS = { both: ["m7 15 5 5 5-5", "m7 9 5-5 5 5"], asc: ["m5 12 7-7 7 7", "M12 19V5"], desc: ["M12 5v14", "m19 12-7 7-7-7"], x: ["M18 6 6 18", "m6 6 12 12"], prev: ["m15 18-6-6 6-6"], next: ["m9 18 6-6-6-6"] };
  const draw = (name) => {
    const s = doc.createElementNS(NS, "svg");
    const look = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", class: "ui-icon" };
    for (const k of Object.keys(look)) s.setAttribute(k, look[k]);
    for (const d of ICONS[name]) {
      const p = doc.createElementNS(NS, "path");
      p.setAttribute("d", d);
      s.appendChild(p);
    }
    return s;
  };
  const el = (tag, cls, ...inside) => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (tag === "button") e.type = "button";
    e.append(...inside);
    return e;
  };
  const text = (e) => e.textContent.replace(/\s+/g, " ").trim();

  // A cell's words, without its buttons, menus and what screen readers skip (the initials beside a name).
  function plain(td) {
    const EXTRA = "button, details, [aria-hidden=true]";
    if (!td.querySelector(EXTRA)) return text(td);
    const c = td.cloneNode(true);
    for (const b of c.querySelectorAll(EXTRA)) b.remove();
    return text(c);
  }
  // What a cell sorts and filters by: its data-sort-value, or its words.
  function valueOf(td) {
    if (!td) return "";
    if (td.hasAttribute("data-sort-value")) return td.getAttribute("data-sort-value").trim();
    return plain(td);
  }
  // RM 1,289.00, #1052, -4.5%, (20.00)
  const numberOf = (s) => {
    if (!/^[(+\-\u2212]?\s*(#|[a-z]{0,3}\s?[$\u00a3\u20ac\u00a5]?)\s*[+\-\u2212]?[\d,]*\.?\d+\s*(%|[a-z]{1,2})?\)?$/i.test(s)) return NaN;
    return parseFloat(s.replace(/[^\d.]/g, "")) * (/^\(|[-\u2212]/.test(s) ? -1 : 1);
  };
  // 3 Dec 2026, December 3, 2026, 2026-12-03 and 3/12/2026 (day first, unless a number over 12 says otherwise), with a time or without.
  const MONTHS = { jan: 1, feb: 2, mar: 3, mac: 3, apr: 4, may: 5, mei: 5, jun: 6, jul: 7, aug: 8, ogo: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, dis: 12 };
  const dateOf = (s, monthFirst) => {
    let m;
    let day;
    if ((m = /^(\d{4})-(\d\d?)-(\d\d?)/.exec(s))) day = [m[1], m[2], m[3]];
    else if ((m = /^(?:[a-z]+,? )?(\d{1,2})[ -]([a-z]{3})[a-z]*[.,]*[ -](\d{4})/i.exec(s))) day = [m[3], MONTHS[m[2].toLowerCase()], m[1]];
    else if ((m = /^(?:[a-z]+, )?([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})/i.exec(s))) day = [m[3], MONTHS[m[1].toLowerCase()], m[2]];
    else if ((m = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4}|\d\d)(?!\d)/.exec(s))) day = [m[3].length === 2 ? `20${m[3]}` : m[3], monthFirst ? m[1] : m[2], monthFirst ? m[2] : m[1]];
    if (!day || !day[1]) return NaN;
    const time = /(\d{1,2}):(\d\d)(?::(\d\d))?\s*([ap])?/i.exec(s.slice(m[0].length));
    const hour = time ? (time[4] ? (time[1] % 12) + (/p/i.test(time[4]) ? 12 : 0) : Number(time[1])) : 0;
    return Date.UTC(day[0], day[1] - 1, day[2], hour, time ? time[2] : 0, (time && time[3]) || 0);
  };
  // How a column sorts: as it says (data-ui-sort="number", "date" or "text"), or as all its values look.
  function sorter(kind, values) {
    const some = values.filter(Boolean);
    const all = (read) => some.length > 0 && some.every((v) => Number.isFinite(read(v)));
    const monthFirst = some.some((v) => /^\d{1,2}[/.](1[3-9]|2\d|3[01])[/.]/.test(v));
    const date = (v) => dateOf(v, monthFirst);
    if (kind === "number") return (v) => (Number.isFinite(numberOf(v)) ? numberOf(v) : parseFloat(v.replace(/[^\d.-]/g, "")));
    if (kind === "date" || (kind !== "text" && all(date))) return date;
    if (kind !== "text" && all(numberOf)) return numberOf;
    return null;
  }
  const store = {
    get: (k) => {
      try {
        return win.localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    set: (k, v) => {
      try {
        win.localStorage.setItem(k, v);
      } catch {
        /* storage blocked: the choice lasts for this page */
      }
    },
  };

  // Menus. Once per document: close on Escape and on a click outside.
  const openMenus = () => [...doc.querySelectorAll("details[data-ui-menu][open]")];
  if (!doc.__uiMenus) {
    doc.__uiMenus = true;
    doc.addEventListener("click", (e) => {
      for (const d of openMenus()) if (!d.contains(e.target)) d.open = false;
    });
    doc.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      for (const d of openMenus()) {
        const inside = d.contains(doc.activeElement);
        d.open = false;
        if (inside) d.querySelector("summary").focus();
      }
    });
  }
  // Returns true when the menu is placed as fixed (over a table that scrolls).
  function place(d) {
    const pop = d.querySelector(".ui-dt-pop, :scope > div");
    const summary = d.querySelector("summary");
    if (!pop || !summary) return false;
    pop.style.position = pop.style.top = pop.style.left = pop.style.right = pop.style.bottom = "";
    // Only when something around it would cut it off (a table that scrolls).
    let clipped = false;
    for (let p = d.parentElement; p && p !== doc.body; p = p.parentElement) {
      const o = win.getComputedStyle(p);
      if (/(auto|scroll|hidden|clip)/.test(o.overflowX + o.overflowY)) clipped = true;
    }
    if (!clipped) return false;
    const s = summary.getBoundingClientRect();
    const w = pop.offsetWidth;
    const h = pop.offsetHeight;
    const end = d.classList.contains("ui-dt-menu-end") || win.getComputedStyle(pop).right === "0px";
    let left = end ? s.right - w : s.left;
    left = Math.max(8, Math.min(left, win.innerWidth - w - 8));
    const below = s.bottom + 4 + h <= win.innerHeight - 8 || s.top - 4 - h < 8;
    const top = below ? s.bottom + 4 : s.top - 4 - h;
    Object.assign(pop.style, { position: "fixed", top: `${top}px`, left: `${left}px`, right: "auto", bottom: "auto" });
    // Something around it (a container query box) can be what "fixed" is measured from: correct for it.
    const r = pop.getBoundingClientRect();
    if (Math.abs(r.left - left) > 0.5 || Math.abs(r.top - top) > 0.5) Object.assign(pop.style, { left: `${2 * left - r.left}px`, top: `${2 * top - r.top}px` });
    return true;
  }
  function menu(d) {
    d.setAttribute("data-ui-ready", "");
    const close = () => (d.open = false);
    d.addEventListener("toggle", () => {
      if (!d.open) {
        win.removeEventListener("scroll", close, true);
        win.removeEventListener("resize", close);
        return;
      }
      for (const other of openMenus()) if (other !== d && !other.contains(d)) other.open = false;
      if (!place(d)) return;
      // A fixed menu would drift away from its button: close it when the page moves instead.
      win.addEventListener("scroll", close, { capture: true, passive: true, once: true });
      win.addEventListener("resize", close, { once: true });
    });
  }

  function table(dt) {
    dt.setAttribute("data-ui-ready", "");
    const tbl = dt.querySelector("table");
    const toolbar = dt.querySelector("[data-ui-toolbar]");
    const bulk = dt.querySelector("[data-ui-bulk]");
    const count = bulk && bulk.querySelector("[data-ui-bulk-count]");
    const clear = bulk && bulk.querySelector("[data-ui-bulk-clear]");
    const all = () => dt.querySelector("[data-ui-select-all]");
    const mode = dt.getAttribute("data-ui-dt");
    // The rows of data: not a folded row's details, and not the line that says there are none.
    const rows = () => (tbl ? [...tbl.tBodies].flatMap((b) => [...b.rows]).filter((r) => !r.classList.contains("ui-table-details") && !r.querySelector(":scope > .ui-table-empty")) : []);
    const boxes = () => rows().map((r) => r.querySelector("input[data-ui-select]")).filter(Boolean);
    let observer = null;
    let refresh = null;

    function ticks() {
      const list = boxes();
      for (const b of list) b.closest("tr").setAttribute("aria-selected", String(b.checked));
      const shown = list.filter((b) => !b.closest("tr").hidden);
      const n = list.filter((b) => b.checked).length;
      const away = n - shown.filter((b) => b.checked).length;
      const every = all();
      if (every) {
        every.checked = shown.length > 0 && shown.every((b) => b.checked);
        every.indeterminate = !every.checked && shown.some((b) => b.checked);
      }
      if (bulk) {
        bulk.hidden = n === 0;
        if (toolbar) toolbar.hidden = n > 0;
        // The bar's buttons work on every ticked row, so it says when some are out of sight.
        if (count) count.textContent = away ? `${n} selected, ${away} not on this page` : `${n} selected`;
        if (clear) clear.hidden = false;
      }
    }
    dt.addEventListener("change", (e) => {
      const t = e.target;
      if (t.matches("[data-ui-select-all]")) {
        // Only the rows in view: this page, after the search and filters.
        for (const b of boxes()) if (!b.closest("tr").hidden) b.checked = t.checked;
        ticks();
      } else if (t.matches("input[data-ui-select]")) ticks();
      else if (t.matches("select[data-ui-autosubmit]") && t.form) {
        if (t.form.requestSubmit) t.form.requestSubmit();
        else t.form.submit();
      }
    });
    if (clear)
      clear.addEventListener("click", () => {
        for (const b of boxes()) b.checked = false;
        ticks();
        const every = all();
        if (every) every.focus();
      });

    // The column picker.
    const picker = dt.querySelector("[data-ui-columns]");
    const key = `ui-columns:${dt.id || "table"}:${win.location.pathname}`;
    function columns() {
      if (!picker || !tbl) return;
      const hidden = new Set([...picker.querySelectorAll("[data-ui-column]")].filter((c) => !c.checked).map((c) => c.getAttribute("data-ui-column")));
      const heads = tbl.tHead ? [...tbl.tHead.rows[tbl.tHead.rows.length - 1].cells] : [];
      const index = [];
      let col = 0;
      for (const th of heads) {
        if (hidden.has(th.getAttribute("data-column"))) index.push(col);
        th.hidden = hidden.has(th.getAttribute("data-column"));
        col += th.colSpan || 1;
      }
      for (const tr of rows()) {
        let c = 0;
        for (const td of tr.cells) {
          if ((td.colSpan || 1) === 1) td.hidden = index.includes(c);
          c += td.colSpan || 1;
        }
      }
    }
    if (picker) {
      picker.hidden = false;
      let saved = [];
      try {
        saved = JSON.parse(store.get(key) || "[]");
      } catch {
        saved = [];
      }
      for (const c of picker.querySelectorAll("[data-ui-column]")) if (saved.includes(c.getAttribute("data-ui-column"))) c.checked = false;
      picker.addEventListener("change", () => {
        store.set(key, JSON.stringify([...picker.querySelectorAll("[data-ui-column]")].filter((c) => !c.checked).map((c) => c.getAttribute("data-ui-column"))));
        columns();
        if (observer) observer.takeRecords();
      });
    }

    // The filter menus: the toolbar's tick boxes by name. status[] filters the column "status".
    const filters = () => {
      const out = new Map();
      for (const b of toolbar ? toolbar.querySelectorAll('input[type="checkbox"][name]') : []) {
        const name = b.name.replace(/\[\]$/, "");
        if (!out.has(name)) out.set(name, []);
        out.get(name).push(b);
      }
      return out;
    };
    const optionText = (b) => text(b.closest("label") || b) || b.value;
    function counts() {
      for (const list of filters().values()) {
        const summary = list[0].closest("details") && list[0].closest("details").querySelector("summary");
        if (!summary) continue;
        const old = summary.querySelector(".ui-dt-count");
        if (old) old.remove();
        const n = list.filter((b) => b.checked).length;
        if (n) summary.append(" ", el("span", "ui-dt-count", String(n)));
      }
    }
    // A list that was longer: the new page starts at its top, not where the last one ended.
    const toTop = () => {
      if (dt.getBoundingClientRect().top < 0) dt.scrollIntoView({ block: "start" });
    };
    // Something with the keyboard's place was drawn again: go to the same thing in the new one.
    const keep = (box, fn) => {
      const had = box && box.contains(doc.activeElement) ? doc.activeElement : null;
      const name = had && (had.getAttribute("aria-label") || text(had));
      fn();
      if (!had || had.isConnected) return;
      const list = [...dt.querySelectorAll(".ui-dt-foot nav a, .ui-dt-foot nav button, .ui-dt-chips a, .ui-dt-chips button, thead .ui-table-sort")];
      const same = list.find((e) => (e.getAttribute("aria-label") || text(e)) === name) || list.find((e) => e.closest("nav")) || dt.querySelector("[data-ui-search], input[type=search]");
      if (same) same.focus({ preventScroll: true });
    };

    // Every row is here: search, filter, sort and page through them.
    function browser() {
      const noun = dt.getAttribute("data-ui-noun") || "rows";
      const input = dt.querySelector("[data-ui-search]");
      const foot = dt.querySelector(".ui-dt-foot");
      const info = foot && foot.querySelector(".ui-dt-info");
      const per = dt.querySelector("select[data-ui-per]");
      const heads = tbl.tHead ? [...tbl.tHead.rows[tbl.tHead.rows.length - 1].cells] : [];
      let page = 1;
      let empty = null;
      let chips = null;
      let nav = null;
      if (info) info.setAttribute("role", "status");

      // The words people see in a row: not its tick box or menu.
      const words = (tr) => [...tr.cells].filter((td) => !td.matches(".ui-cell-check, .ui-cell-actions")).map(plain).join(" ").toLowerCase();
      // Each filter as a test for a row: its cell in that column (or data-status on the row) is one of the ticked options.
      function tests() {
        const out = [];
        for (const [name, list] of filters()) {
          const on = list.filter((b) => b.checked);
          if (!on.length) continue;
          const wanted = new Set(on.flatMap((b) => [b.value.toLowerCase(), optionText(b).toLowerCase()]));
          const col = heads.findIndex((th) => th.getAttribute("data-column") === name);
          if (col < 0 && !tbl.querySelector(`tr[data-${name}]`)) {
            win.console.warn(`ui.js: the filter "${name}" has no column. Name a column ${name}, or put data-${name} on each row.`);
            continue;
          }
          out.push((tr) => {
            const own = tr.getAttribute(`data-${name}`);
            return wanted.has((own === null ? valueOf(tr.cells[col]) : own).toLowerCase());
          });
        }
        return out;
      }
      const reset = () => {
        if (input) input.value = "";
        for (const list of filters().values()) for (const b of list) b.checked = false;
        page = 1;
        show();
        if (input) input.focus();
      };
      const link = (label, fn) => {
        const b = el("button", "ui-dt-clear", label);
        b.addEventListener("click", fn);
        return b;
      };
      function drawChips() {
        const list = [];
        const chip = (name, value, off) => {
          const x = el("button", "", draw("x"));
          x.setAttribute("aria-label", `Remove ${name}: ${value}`);
          x.addEventListener("click", () => {
            off();
            page = 1;
            show();
          });
          list.push(el("span", "ui-chip", `${name}: `, el("b", "", value), x));
        };
        for (const [name, boxes] of filters()) {
          const legend = boxes[0].closest("fieldset") && boxes[0].closest("fieldset").querySelector("legend");
          for (const b of boxes) if (b.checked) chip(legend ? text(legend) : name, optionText(b), () => (b.checked = false));
        }
        keep(chips, () => {
          if (chips) chips.remove();
          chips = list.length ? el("div", "ui-dt-chips", ...list, link("Clear filters", reset)) : null;
          if (chips && toolbar) toolbar.after(chips);
        });
      }
      function drawPages(last) {
        const go = (n, label, ...inside) => {
          const off = n < 1 || n > last;
          const b = el(off ? "span" : "button", "ui-page", ...inside);
          if (label) b.setAttribute("aria-label", label);
          if (off) b.setAttribute("aria-disabled", "true");
          else
            b.addEventListener("click", () => {
              page = n;
              show();
              toTop();
            });
          return el("li", "", b);
        };
        const near = page <= 2 ? [1, 2, 3] : page >= last - 1 ? [last - 2, last - 1, last] : [page - 1, page, page + 1];
        const list = [...new Set([1, ...near, last])].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b);
        const items = [go(page - 1, "Previous page", draw("prev"))];
        list.forEach((n, i) => {
          if (i && n - list[i - 1] > 1) items.push(el("li", "ui-page-n", el("span", "ui-page ui-page-gap", "\u2026")));
          const li = n === page ? el("li", "", el("span", "ui-page", String(n))) : go(n, "", String(n));
          if (n === page) li.firstChild.setAttribute("aria-current", "page");
          li.className = "ui-page-n";
          items.push(li);
        });
        const small = el("li", "ui-page-count", `Page ${page} of ${last}`);
        small.style.display = "none";
        items.push(small, go(page + 1, "Next page", draw("next")));
        keep(nav, () => {
          if (nav) nav.remove();
          nav = null;
          if (last < 2 || !foot) return;
          nav = el("nav", "", el("ul", "ui-pagination", ...items));
          nav.setAttribute("aria-label", "Pages");
          foot.append(nav);
        });
      }
      function show() {
        const list = rows();
        const asked = input ? input.value.trim().toLowerCase().split(/\s+/).filter(Boolean) : [];
        const on = tests();
        const found = list.filter((tr) => {
          if (!on.every((test) => test(tr))) return false;
          if (!asked.length) return true;
          const w = words(tr);
          return asked.every((q) => w.includes(q));
        });
        const size = per ? Number(per.value) || list.length : list.length;
        const last = Math.max(1, Math.ceil(found.length / Math.max(1, size)));
        page = Math.min(page, last);
        const here = new Set(found.slice((page - 1) * size, page * size));
        for (const tr of list) {
          tr.hidden = !here.has(tr);
          const more = tr.nextElementSibling;
          if (more && more.classList.contains("ui-table-details")) more.hidden = tr.hidden;
        }
        if (empty) empty.remove();
        if (list.length && !found.length) {
          const td = el("td", "ui-table-empty", `No ${noun} match your search or filters. `, link("Clear search and filters", reset));
          td.colSpan = heads.length || 1;
          empty = el("tr", "", td);
          tbl.tBodies[0].append(empty);
        }
        if (info) {
          const from = (page - 1) * size;
          info.textContent = found.length ? `Showing ${from + 1}\u2013${Math.min(found.length, from + size)} of ${found.length} ${noun}` : `0 ${noun}`;
        }
        // Nothing to choose when the shortest page holds every row.
        const choice = per && per.closest(".ui-dt-per");
        if (choice) choice.hidden = list.length <= Math.min(...[...per.options].map((o) => Number(o.value) || Infinity));
        counts();
        drawChips();
        drawPages(last);
        ticks();
        if (observer) observer.takeRecords();
      }
      function sort(th) {
        const asc = th.getAttribute("aria-sort") !== "ascending";
        const list = rows();
        const col = heads.indexOf(th);
        const values = new Map(list.map((tr) => [tr, valueOf(tr.cells[col])]));
        const read = sorter(th.querySelector("[data-ui-sort]").getAttribute("data-ui-sort"), [...values.values()]);
        const words = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
        const key = new Map(list.map((tr) => [tr, read ? read(values.get(tr)) : values.get(tr)]));
        const none = (v) => v === "" || Number.isNaN(v);
        list.sort((a, b) => {
          const [x, y] = [key.get(a), key.get(b)];
          // An empty cell goes last, both ways.
          if (none(x) || none(y)) return none(x) - none(y);
          return (read ? x - y : words.compare(x, y)) * (asc ? 1 : -1);
        });
        for (const tr of list) {
          const more = tr.nextElementSibling;
          tbl.tBodies[0].append(tr);
          if (more && more.classList.contains("ui-table-details")) tr.after(more);
        }
        for (const h of heads) {
          const btn = h.querySelector("[data-ui-sort]");
          if (!btn) continue;
          if (h === th) h.setAttribute("aria-sort", asc ? "ascending" : "descending");
          else h.removeAttribute("aria-sort");
          const old = btn.querySelector("svg");
          const now = draw(h !== th ? "both" : asc ? "asc" : "desc");
          if (old) old.replaceWith(now);
          else btn.append(now);
        }
        page = 1;
        show();
      }

      if (toolbar) toolbar.addEventListener("submit", (e) => e.preventDefault());
      if (input)
        input.addEventListener("input", () => {
          page = 1;
          show();
        });
      dt.addEventListener("change", (e) => {
        const filter = toolbar && toolbar.contains(e.target) && e.target.matches('input[type="checkbox"][name]');
        if (!filter && e.target !== per) return;
        page = 1;
        show();
      });
      dt.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-ui-sort]");
        if (btn && dt.contains(btn)) sort(btn.closest("th"));
      });
      refresh = show;
    }

    // One page of rows is here: get the next view from its address, and change only the table.
    function server() {
      const LINKS = "thead a, .ui-dt-chips a, .ui-pagination a, .ui-table-empty a";
      let latest = 0;
      let wait = 0;
      const address = () => {
        const q = new win.URLSearchParams();
        for (const [k, v] of new win.FormData(toolbar)) if (v !== "") q.append(k, v);
        const u = new win.URL(toolbar.action, win.location.href);
        u.search = q.toString();
        return u.href;
      };
      const swap = (now, was) => {
        if (now && was) now.replaceWith(was);
        else if (now) now.remove();
        return was;
      };
      function put(next, typing) {
        const [a, b] = [tbl.tHead, next.querySelector("thead")];
        if (a && b)
          keep(a, () =>
            [...a.querySelectorAll("th")].forEach((th, i) => {
              const to = b.querySelectorAll("th")[i];
              if (!to || !th.querySelector(".ui-table-sort")) return;
              if (to.hasAttribute("aria-sort")) th.setAttribute("aria-sort", to.getAttribute("aria-sort"));
              else th.removeAttribute("aria-sort");
              th.replaceChildren(...to.childNodes);
            }),
          );
        const body = next.querySelector("tbody");
        tbl.tBodies[0].replaceChildren(...(body ? body.childNodes : []));
        const chips = dt.querySelector(".ui-dt-chips");
        const nextChips = next.querySelector(".ui-dt-chips");
        keep(chips, () => {
          if (chips) swap(chips, nextChips);
          else if (nextChips && toolbar) toolbar.after(nextChips);
        });
        const [foot, nextFoot] = [dt.querySelector(".ui-dt-foot"), next.querySelector(".ui-dt-foot")];
        if (foot && nextFoot) {
          const [i, j] = [foot.querySelector(".ui-dt-info"), nextFoot.querySelector(".ui-dt-info")];
          if (i && j) i.textContent = j.textContent;
          const [n, m] = [foot.querySelector("nav"), nextFoot.querySelector("nav")];
          keep(n, () => (n ? swap(n, m) : m && foot.append(m)));
        } else if (foot) foot.remove();
        else if (nextFoot) dt.append(nextFoot);
        if (toolbar) {
          // The form keeps what's in use, so the next search or filter starts from it.
          for (const h of toolbar.querySelectorAll('input[type="hidden"]')) h.remove();
          for (const h of next.querySelectorAll('[data-ui-toolbar] input[type="hidden"]')) toolbar.prepend(h);
          for (const c of toolbar.querySelectorAll('input[type="checkbox"][name]')) {
            const to = [...next.querySelectorAll('[data-ui-toolbar] input[type="checkbox"][name]')].find((x) => x.name === c.name && x.value === c.value);
            if (to) c.checked = to.hasAttribute("checked");
          }
          const [s, to] = [toolbar.querySelector('input[type="search"]'), next.querySelector('[data-ui-toolbar] input[type="search"]')];
          if (s && to && !typing) s.value = to.getAttribute("value") || "";
          counts();
        }
        ticks();
        columns();
        // New rows can have menus and other parts of their own.
        (win.uiEnhance || uiDataTables)(dt);
      }
      async function open(url, typing) {
        const mine = ++latest;
        win.clearTimeout(wait);
        dt.setAttribute("aria-busy", "true");
        try {
          const res = await win.fetch(url, { headers: { Accept: "text/html" }, credentials: "same-origin" });
          const page = new win.DOMParser().parseFromString(await res.text(), "text/html");
          if (mine !== latest) return;
          const next = dt.id && page.getElementById(dt.id);
          if (!res.ok || !next || !next.querySelector("table")) throw new Error("no table");
          put(next, typing);
          win.history.replaceState(win.history.state, "", res.redirected ? res.url : url);
          dt.removeAttribute("aria-busy");
        } catch {
          // Signed out, an error page or no connection: open the address as a normal link would.
          if (mine === latest) win.location.assign(url);
        }
      }
      if (toolbar) {
        // Ticking a filter is enough, so its button isn't needed.
        for (const b of toolbar.querySelectorAll(".ui-dt-pop button[type=submit]")) b.remove();
        toolbar.addEventListener("submit", (e) => {
          e.preventDefault();
          open(address(), true);
        });
        toolbar.addEventListener("input", (e) => {
          if (e.target.type !== "search") return;
          win.clearTimeout(wait);
          wait = win.setTimeout(() => open(address(), true), 300);
        });
        toolbar.addEventListener("change", (e) => {
          if (e.target.matches('input[type="checkbox"][name]')) open(address(), true);
        });
      }
      dt.addEventListener("click", (e) => {
        const a = e.target.closest(LINKS);
        if (!a || !a.href || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return;
        const to = new win.URL(a.href);
        if (to.origin !== win.location.origin || to.pathname !== win.location.pathname) return;
        e.preventDefault();
        const page = !!a.closest(".ui-pagination");
        open(to.href).then(() => page && toTop());
      });
      const info = dt.querySelector(".ui-dt-info");
      if (info) info.setAttribute("role", "status");
    }

    if (tbl && tbl.tBodies[0]) {
      if (mode === "client") browser();
      if (mode === "server" && dt.id && win.fetch) server();
    }

    if (refresh) refresh();
    ticks();
    columns();
    // Rows added later (your own code) get the same.
    if (tbl && win.MutationObserver) {
      observer = new win.MutationObserver(() => {
        if (refresh) refresh();
        else ticks();
        columns();
        observer.takeRecords();
      });
      for (const b of tbl.tBodies) observer.observe(b, { childList: true });
    }
  }

  for (const d of scope.querySelectorAll("details[data-ui-menu]:not([data-ui-ready])")) menu(d);
  for (const dt of scope.querySelectorAll("[data-ui-dt]:not([data-ui-ready])")) table(dt);
}
