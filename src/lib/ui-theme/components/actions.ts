import { type Btn, btnHtml, roomForTooltips } from "./button";
import { svg } from "./icons";
import type { UiComponent } from "./types";

/** A modal drawn open in the page flow, for previews (the real one is fixed and hidden until opened). */
const openModal = (inner: string) =>
  `<div class="modal ui-modal position-static d-block" style="height: auto" tabindex="-1">\n  <div class="modal-dialog m-0" style="max-width: 28rem">\n${inner}\n  </div>\n</div>`;

const modalContent = (id: string, title: string, body: string, footer?: string) =>
  `    <div class="modal-content">
      <div class="modal-header">
        <h2 class="ui-modal-title" id="${id}-title">${title}</h2>
        ${btnHtml({ label: "Close", icon: "x", iconOnly: true, variant: "ghost", size: "sm", attrs: 'data-bs-dismiss="modal"' }).replace('class="ui-btn', 'class="ms-auto ui-btn')}
      </div>
      <div class="modal-body">${body}</div>${footer ? `
      <div class="modal-footer">
        ${footer}
      </div>` : ""}
    </div>`;
/** The real one: hidden until its button opens it. In a table cell it would take over the cell's alignment, so it has its own. */
const closedModal = (id: string, inner: string, size?: string) =>
  `<div class="modal fade ui-modal text-start" id="${id}" tabindex="-1" aria-labelledby="${id}-title" aria-hidden="true">\n  <div class="modal-dialog modal-dialog-centered${size ? ` modal-${size}` : ""}">\n${inner}\n  </div>\n</div>`;

export const BUTTON_GROUP: UiComponent = {
  id: "button-group",
  name: "Button group",
  group: "actions",
  tag: "x-ui.button-group",
  lede: "Buttons joined into one bar, for choices that belong together.",
  uses: ["button"],
  examples: [
    {
      id: "basic",
      title: "Choose one",
      text: 'Mark the chosen button with <code>aria-pressed="true"</code>, so screen readers say it\'s pressed.',
      blade: `<x-ui.button-group label="Period">\n    <x-ui.button variant="outline" color="secondary" aria-pressed="true">Day</x-ui.button>\n    <x-ui.button variant="outline" color="secondary" aria-pressed="false">Week</x-ui.button>\n    <x-ui.button variant="outline" color="secondary" aria-pressed="false">Month</x-ui.button>\n</x-ui.button-group>`,
      html: `<div class="ui-btn-group" role="group" aria-label="Period">\n  ${btnHtml({ label: "Day", variant: "outline", color: "secondary", attrs: 'aria-pressed="true"' })}\n  ${btnHtml({ label: "Week", variant: "outline", color: "secondary", attrs: 'aria-pressed="false"' })}\n  ${btnHtml({ label: "Month", variant: "outline", color: "secondary", attrs: 'aria-pressed="false"' })}\n</div>`,
    },
    roomForTooltips({
      id: "toolbar",
      title: "Icon toolbar",
      text: "Icon-only buttons in a group, each with its own label.",
      blade: `<x-ui.button-group label="Order actions">\n    <x-ui.button variant="outline" color="secondary" size="sm" icon="pencil" label="Edit" />\n    <x-ui.button variant="outline" color="secondary" size="sm" icon="copy" label="Duplicate" />\n    <x-ui.button variant="outline" color="secondary" size="sm" icon="printer" label="Print" />\n</x-ui.button-group>`,
      html: `<div class="ui-btn-group" role="group" aria-label="Order actions">\n${[
        ["Edit", "pencil"],
        ["Duplicate", "copy"],
        ["Print", "printer"],
      ]
        .map(([l, i]) => `  ${btnHtml({ label: l, icon: i, iconOnly: true, variant: "outline", color: "secondary", size: "sm" })}`)
        .join("\n")}\n</div>`,
    }),
  ],
  options: [["label", "required", "What the group is for. Screen readers read it."]],
  a11y: ['<b>Group.</b> It has <code>role="group"</code> and a label.', "<b>Chosen button.</b> Use <code>aria-pressed</code> on buttons that stay chosen, so screen readers know which one is on."],
  source: `{{-- Buttons joined into one bar: <x-ui.button-group label="Period">…</x-ui.button-group>. Docs: /components/button-group --}}
@props(['label'])

<div role="group" aria-label="{{ $label }}" {{ $attributes->class(['ui-btn-group']) }}>
    {{ $slot }}
</div>
`,
};

/** A menu with its button, described once and written as both HTML and Blade. */
export interface Menu {
  label: string;
  variant?: Btn["variant"];
  color?: string;
  size?: Btn["size"];
  iconOnly?: boolean;
  align?: "end";
  /** Each line's words and icon. "-" is the line between two parts. */
  lines: ("-" | { text: string; icon?: string; danger?: boolean })[];
}
export const ORDER_MENU: Menu["lines"] = [{ text: "Edit", icon: "pencil" }, { text: "Duplicate", icon: "copy" }, "-", { text: "Delete", icon: "trash", danger: true }];

export function menuHtml(m: Menu, open = false): string {
  const look = { label: m.label, variant: m.variant ?? "outline", color: m.color ?? "secondary", size: m.size, attrs: `data-bs-toggle="dropdown" aria-expanded="${open}"` };
  // The arrow turns while the menu is open (ui-btn-caret).
  const button = m.iconOnly ? btnHtml({ ...look, icon: "dots-three", iconOnly: true }) : btnHtml({ ...look, icon: "caret-down", iconEnd: true }).replace('class="ui-btn', 'class="ui-btn-caret ui-btn');
  const lines = m.lines.map((l) => (l === "-" ? `    <li><hr class="dropdown-divider"></li>` : `    <li><a class="dropdown-item${l.danger ? " ui-menu-danger" : ""}" href="#">${l.icon ? svg(l.icon) : ""}${l.text}</a></li>`));
  // Bootstrap's JavaScript puts the menu in its place. Where it doesn't run, this attribute has the CSS do it.
  return `<div class="dropdown d-inline-block">\n  ${button}\n  <ul class="dropdown-menu${m.align ? " dropdown-menu-end" : ""} ui-menu${open ? " show" : ""}"${open ? ' data-bs-popper="static"' : ""}>\n${lines.join("\n")}\n  </ul>\n</div>`;
}

export function menuBlade(m: Menu): string {
  const at = [`label="${m.label}"`];
  if (m.variant && m.variant !== "outline") at.push(`variant="${m.variant}"`);
  if (m.color && m.color !== "secondary") at.push(`color="${m.color}"`);
  if (m.size && m.size !== "md") at.push(`size="${m.size}"`);
  if (m.iconOnly) at.push("icon-only");
  if (m.align) at.push(`align="${m.align}"`);
  const lines = m.lines.map((l) => (l === "-" ? `    <li><hr class="dropdown-divider"></li>` : `    <x-ui.dropdown-item href="#"${l.icon ? ` icon="${l.icon}"` : ""}${l.danger ? ' method="DELETE" danger' : ""}>${l.text}</x-ui.dropdown-item>`));
  return `<x-ui.dropdown ${at.join(" ")}>\n${lines.join("\n")}\n</x-ui.dropdown>`;
}

const ROW_MENU: Menu = { label: "Actions", size: "sm", lines: ORDER_MENU };
const MORE_MENU: Menu = { label: "More actions", variant: "ghost", iconOnly: true, align: "end", lines: [{ text: "Print" }, { text: "Export as CSV" }] };

export const DROPDOWN: UiComponent = {
  id: "dropdown",
  name: "Dropdown menu",
  group: "actions",
  tag: "x-ui.dropdown",
  lede: "A button that opens a small menu of actions, using Bootstrap's JavaScript.",
  uses: ["button", "dropdown-item"],
  icons: ["caret-down"],
  examples: [
    {
      id: "basic",
      title: "Row actions",
      text: "The menu opens on click and the button's arrow turns. The arrow keys move through the menu, and Escape closes it.",
      blade: menuBlade(ROW_MENU),
      html: menuHtml(ROW_MENU),
      preview: `<div style="padding-bottom: 11rem">${menuHtml(ROW_MENU, true)}</div>`,
    },
    {
      id: "icon",
      title: "Icon button, menu on the right",
      text: '<code>icon-only</code> makes a small ⋯ button, and <code>align="end"</code> lines the menu up with its right edge.',
      blade: menuBlade(MORE_MENU),
      html: menuHtml(MORE_MENU),
      // The room above is for the tooltip.
      preview: `<div class="pt-3 text-end" style="width: 16rem; padding-bottom: 6.5rem">${menuHtml(MORE_MENU, true)}</div>`,
    },
  ],
  options: [
    ["label", "required", "The button's text, or what screen readers say with <code>icon-only</code>."],
    ["variant", "outline", "Any button style."],
    ["color", "secondary", "Any button colour."],
    ["size", "normal", "<code>sm</code> or <code>lg</code>."],
    ["icon", "caret-down", "The button's icon. The arrow turns while the menu is open; any other icon stays still."],
    ["icon-only", "false", "Shows only the icon. The label shows as a tooltip, and screen readers read it."],
    ["align", "start", "<code>end</code> lines the menu up with the button's right edge."],
  ],
  a11y: ["<b>Keyboard.</b> Bootstrap's JavaScript sets <code>aria-expanded</code>, moves through the menu with the arrow keys and closes it with Escape.", "<b>Items.</b> Each one is a real link or button."],
  source: `{{-- Button with a menu (Bootstrap's JavaScript). Fill it with x-ui.dropdown-item. Docs: /components/dropdown --}}
@props(['label', 'variant' => 'outline', 'color' => 'secondary', 'size' => null, 'icon' => null, 'iconOnly' => false, 'align' => 'start'])

<div {{ $attributes->class(['dropdown', 'd-inline-block']) }}>
    @if ($iconOnly)
        <x-ui.button :variant="$variant" :color="$color" :size="$size" :icon="$icon ?? 'dots-three'" :label="$label"
            data-bs-toggle="dropdown" aria-expanded="false" />
    @else
        <x-ui.button :variant="$variant" :color="$color" :size="$size" :icon="$icon ?? 'caret-down'" icon-position="end"
            :class="($icon ?? 'caret-down') === 'caret-down' ? 'ui-btn-caret' : ''"
            data-bs-toggle="dropdown" aria-expanded="false">{{ $label }}</x-ui.button>
    @endif
    <ul @class(['dropdown-menu ui-menu', 'dropdown-menu-end' => $align === 'end'])>
        {{ $slot }}
    </ul>
</div>
`,
};

export const DROPDOWN_ITEM: UiComponent = {
  id: "dropdown-item",
  // Its example sits in a dropdown, which draws this arrow.
  icons: ["caret-down"],
  name: "Dropdown item",
  group: "actions",
  tag: "x-ui.dropdown-item",
  lede: "One line in a dropdown menu, as a link or a small form.",
  uses: ["icon"],
  examples: [
    {
      id: "basic",
      title: "Links and forms",
      text: "It's a link by default. Any other <code>method</code> sends a form, with <code>@csrf</code> and <code>@method</code> already in it, so Log out and Delete work from the menu.",
      blade: `<x-ui.dropdown label="Account">\n    <x-ui.dropdown-item href="/profile" icon="user" active>Profile</x-ui.dropdown-item>\n    <x-ui.dropdown-item href="/settings" icon="gear">Settings</x-ui.dropdown-item>\n    <x-ui.dropdown-item href="/logout" method="POST" icon="sign-out">Log out</x-ui.dropdown-item>\n</x-ui.dropdown>`,
      html: `<ul class="dropdown-menu ui-menu">\n  <li><a class="dropdown-item active" href="/profile" aria-current="true">${svg("user")}Profile</a></li>\n  <li><a class="dropdown-item" href="/settings">${svg("gear")}Settings</a></li>\n  <li>\n    <form method="POST" action="/logout" class="m-0">\n      <input type="hidden" name="_token" value="…">\n      <button type="submit" class="dropdown-item">${svg("sign-out")}Log out</button>\n    </form>\n  </li>\n</ul>`,
      preview: `<ul class="dropdown-menu ui-menu show position-static">\n  <li><a class="dropdown-item active" href="#" aria-current="true">${svg("user")}Profile</a></li>\n  <li><a class="dropdown-item" href="#">${svg("gear")}Settings</a></li>\n  <li><button type="button" class="dropdown-item">${svg("sign-out")}Log out</button></li>\n</ul>`,
    },
  ],
  options: [
    ["href", "required", "Where it goes, or where the form is sent."],
    ["method", "GET", "<code>POST</code>, <code>PUT</code>, <code>PATCH</code> or <code>DELETE</code> sends a form instead."],
    ["icon", "none", "An icon before the text."],
    ["danger", "false", "Red text, for actions like Delete."],
    ["active", "false", "Marks the current choice."],
  ],
  a11y: ["<b>Keyboard.</b> Link items are links and form items are submit buttons, so both work with the keyboard."],
  source: `{{-- One line in x-ui.dropdown. A method other than GET sends a form. Docs: /components/dropdown-item --}}
@props(['href', 'method' => 'GET', 'icon' => null, 'danger' => false, 'active' => false])

@php
    $method = strtoupper($method);
    $classes = ['dropdown-item', 'ui-menu-danger' => $danger, 'active' => $active];
@endphp

<li>
    @if ($method === 'GET')
        <a href="{{ $href }}" @if ($active) aria-current="true" @endif {{ $attributes->class($classes) }}>
            @if ($icon) <x-ui.icon :name="$icon" /> @endif
            {{ $slot }}
        </a>
    @else
        <form method="POST" action="{{ $href }}" class="m-0">
            @csrf
            @if ($method !== 'POST')
                @method($method)
            @endif
            <button type="submit" {{ $attributes->class($classes) }}>
                @if ($icon) <x-ui.icon :name="$icon" /> @endif
                {{ $slot }}
            </button>
        </form>
    @endif
</li>
`,
};

/** A pop-up and the button that opens it, described once and written as both HTML and Blade. */
export interface PopUp {
  size?: "sm" | "lg" | "xl";
  /** A form with its buttons, or only words. */
  inside: "form" | "message";
}
const MESSAGE = "Orders placed before 2 pm leave the same day. Later ones leave the next morning.";
const popUp = (p: PopUp) => (p.inside === "form" ? { id: "edit-address", title: "Delivery address", button: "Change address" } : { id: "delivery-times", title: "Delivery times", button: "Delivery times" });

export function popUpHtml(p: PopUp): string {
  const { id, title, button } = popUp(p);
  const field = `\n        <div class="ui-field">\n          <label for="address" class="ui-label">Address</label>\n          <input type="text" id="address" name="address" value="12 Jalan Bunga" class="ui-input">\n        </div>\n      `;
  const buttons = `${btnHtml({ label: "Cancel", variant: "ghost", attrs: 'data-bs-dismiss="modal"' })}\n        ${btnHtml({ label: "Save address", type: "submit" })}`;
  return `${btnHtml({ label: button, attrs: `data-bs-toggle="modal" data-bs-target="#${id}"` })}\n\n${closedModal(id, p.inside === "form" ? modalContent(id, title, field, buttons) : modalContent(id, title, MESSAGE), p.size)}`;
}

export function popUpBlade(p: PopUp): string {
  const { id, title, button } = popUp(p);
  const size = p.size ? ` size="${p.size}"` : "";
  const inside =
    p.inside === "form"
      ? `    <x-ui.input name="address" label="Address" value="12 Jalan Bunga" />\n    <x-slot:footer>\n        <x-ui.button variant="ghost" data-bs-dismiss="modal">Cancel</x-ui.button>\n        <x-ui.button type="submit">Save address</x-ui.button>\n    </x-slot:footer>`
      : `    ${MESSAGE}`;
  return `<x-ui.button data-bs-toggle="modal" data-bs-target="#${id}">${button}</x-ui.button>\n\n<x-ui.modal id="${id}" title="${title}"${size}>\n${inside}\n</x-ui.modal>`;
}

/** A Delete button and its question, as both HTML and Blade. */
export interface Ask {
  size?: "sm";
  iconOnly?: boolean;
}
export function askHtml(a: Ask): string {
  const id = "confirm-delete-1042";
  const buttons = `${btnHtml({ label: "Keep it", variant: "ghost", attrs: 'data-bs-dismiss="modal"' })}\n        <form method="POST" action="/orders/1042" class="m-0">\n          <input type="hidden" name="_token" value="…">\n          <input type="hidden" name="_method" value="DELETE">\n          ${btnHtml({ label: "Delete", color: "danger", type: "submit" })}\n        </form>`;
  return `${btnHtml({ label: "Delete", variant: "soft", color: "danger", size: a.size, icon: "trash", iconOnly: a.iconOnly, attrs: `data-bs-toggle="modal" data-bs-target="#${id}"` })}\n\n${closedModal(id, modalContent(id, "Delete order #1042?", DELETE_BODY, buttons))}`;
}
export const askBlade = (a: Ask): string =>
  `<x-ui.confirm-delete action="/orders/1042" title="Delete order #1042?"${a.size ? ` size="${a.size}"` : ""}${a.iconOnly ? " icon-only" : ""}>\n    ${DELETE_BODY}\n</x-ui.confirm-delete>`;

const DELETE_BODY = "Order #1042 and its 3 items will be deleted. You can't undo this.";

export const MODAL: UiComponent = {
  id: "modal",
  name: "Pop-up (modal)",
  group: "actions",
  tag: "x-ui.modal",
  lede: "A pop-up window over the page, using Bootstrap's JavaScript.",
  uses: ["button"],
  examples: [
    {
      id: "basic",
      title: "With buttons at the bottom",
      text: 'Give it an <code>id</code>, and point a button at it with <code>data-bs-toggle="modal" data-bs-target="#id"</code>.',
      blade: popUpBlade({ inside: "form" }),
      html: popUpHtml({ inside: "form" }),
      preview: openModal(
        modalContent("edit-address", "Delivery address", `\n        <div class="ui-field">\n          <label for="address" class="ui-label">Address</label>\n          <input type="text" id="address" value="12 Jalan Bunga" class="ui-input">\n        </div>\n      `, `${btnHtml({ label: "Cancel", variant: "ghost" })}\n        ${btnHtml({ label: "Save address" })}`),
      ),
    },
  ],
  options: [
    ["id", "required", 'A unique name. The button that opens it uses it: <code>data-bs-target="#edit-address"</code>.'],
    ["title", "required", "The heading at the top."],
    ["size", "normal", "<code>sm</code>, <code>lg</code> or <code>xl</code> for a narrower or wider pop-up."],
    ["footer (slot)", "none", "Buttons at the bottom."],
  ],
  a11y: ["<b>Focus.</b> Bootstrap's JavaScript keeps focus inside while it's open, closes it with Escape and gives focus back to the button.", "<b>Name.</b> The title names the pop-up for screen readers, with <code>aria-labelledby</code>."],
  source: `{{-- Pop-up (Bootstrap's JavaScript): <x-ui.modal id="…" title="…">…</x-ui.modal>. Docs: /components/modal --}}
@props(['id', 'title', 'size' => null, 'footer' => null])

<div id="{{ $id }}" tabindex="-1" aria-labelledby="{{ $id }}-title" aria-hidden="true" {{ $attributes->class(['modal fade ui-modal text-start']) }}>
    <div @class(['modal-dialog modal-dialog-centered', 'modal-' . $size => $size])>
        <div class="modal-content">
            <div class="modal-header">
                <h2 class="ui-modal-title" id="{{ $id }}-title">{{ $title }}</h2>
                <x-ui.button variant="ghost" size="sm" icon="x" label="Close" class="ms-auto" data-bs-dismiss="modal" />
            </div>
            <div class="modal-body">
                {{ $slot }}
            </div>
            @if ($footer)
                <div class="modal-footer">{{ $footer }}</div>
            @endif
        </div>
    </div>
</div>
`,
  icons: ["x"],
};

export const CONFIRM_DELETE: UiComponent = {
  id: "confirm-delete",
  name: "Confirm delete",
  group: "actions",
  tag: "x-ui.confirm-delete",
  lede: "A Delete button that asks first, in a pop-up.",
  uses: ["button", "modal"],
  icons: ["trash", "x"],
  examples: [
    {
      id: "basic",
      title: "In a table row",
      text: "Give it the <code>action</code> to send the delete to, and say what will be deleted in the slot. Only the button in the pop-up sends the form, with <code>@csrf</code> and <code>@method('DELETE')</code> already in it.",
      blade: askBlade({ size: "sm" }),
      html: askHtml({ size: "sm" }),
      preview: openModal(modalContent("confirm-delete-1042", "Delete order #1042?", DELETE_BODY, `${btnHtml({ label: "Keep it", variant: "ghost" })}\n        ${btnHtml({ label: "Delete", color: "danger" })}`)),
    },
  ],
  options: [
    ["action", "required", "Where to send the delete, like <code>route('orders.destroy', $order)</code>."],
    ["title", "Delete this?", "The pop-up's heading."],
    ["label", "Delete", "Text on both buttons."],
    ["size", "normal", "<code>sm</code> for a table row."],
    ["icon-only", "false", "Shows only the bin icon. The label shows as a tooltip, and screen readers read it."],
  ],
  a11y: ["<b>Safe default.</b> Focus moves to the pop-up, and Keep it comes first, so pressing Enter by accident doesn't delete."],
  usage: `@foreach ($orders as $order)
    <tr>
        <td>#{{ $order->number }}</td>
        <td class="text-end">
            <x-ui.confirm-delete :action="route('orders.destroy', $order)" :title="'Delete order #' . $order->number . '?'" size="sm" icon-only>
                The order and its items will be deleted. You can't undo this.
            </x-ui.confirm-delete>
        </td>
    </tr>
@endforeach`,
  source: `{{-- Delete button that asks first, with the DELETE form ready. Docs: /components/confirm-delete --}}
@props(['action', 'title' => 'Delete this?', 'label' => 'Delete', 'size' => null, 'iconOnly' => false])

@php $id = $attributes->get('id', 'confirm-delete-' . substr(md5($action), 0, 8)); @endphp

@if ($iconOnly)
    <x-ui.button variant="soft" color="danger" :size="$size" icon="trash" :label="$label"
        data-bs-toggle="modal" data-bs-target="#{{ $id }}" />
@else
    <x-ui.button variant="soft" color="danger" :size="$size" icon="trash"
        data-bs-toggle="modal" data-bs-target="#{{ $id }}">{{ $label }}</x-ui.button>
@endif

<x-ui.modal :id="$id" :title="$title">
    {{ $slot }}
    <x-slot:footer>
        <x-ui.button variant="ghost" data-bs-dismiss="modal">Keep it</x-ui.button>
        <form method="POST" action="{{ $action }}" class="m-0">
            @csrf
            @method('DELETE')
            <x-ui.button type="submit" color="danger">{{ $label }}</x-ui.button>
        </form>
    </x-slot:footer>
</x-ui.modal>
`,
};
