import { UI_COLORS, SHADES as STEPS } from "../settings";
import type { UiComponent } from "./types";

export interface Shades {
  /** All six when not given. */
  colors?: string[];
  numbers?: boolean;
  /** The field name, for shades to pick from. */
  name?: string;
  value?: string;
  label?: string;
}

/** One use of it as Blade. */
export function shadesBlade({ colors, numbers = true, name, value, label }: Shades): string {
  const attrs = [
    name && `name="${name}"`,
    label && `label="${label}"`,
    colors && (colors.length === 1 ? `colors="${colors[0]}"` : `:colors="[${colors.map((c) => `'${c}'`).join(", ")}]"`),
    value && `value="${value}"`,
    !numbers && ':numbers="false"',
  ].filter(Boolean);
  return `<x-ui.shades${attrs.map((a) => ` ${a}`).join("")} />`;
}

/** The same as HTML, the way the Blade file writes it. */
export function shadesHtml({ colors = [...UI_COLORS], numbers = true, name, value, label }: Shades): string {
  const cell = (c: string, s: number) => {
    const open = `class="ui-shades-cell" style="--c: var(--ui-${c}-${s})" title="${c}-${s}"`;
    return name ? `<label ${open}><input type="radio" name="${name}" value="${c}-${s}" aria-label="${c} ${s}"${value === `${c}-${s}` ? " checked" : ""}></label>` : `<span ${open}></span>`;
  };
  const rows = colors.map(
    (c) => `  <div class="ui-shades-row"${name ? "" : ` role="img" aria-label="${c}, 11 shades from 50 to 950"`}>\n    <span class="ui-shades-name">${c}</span>\n${STEPS.map((s) => `    ${cell(c, s)}`).join("\n")}\n  </div>`,
  );
  return [
    `<div class="ui-shades"${name ? ` role="radiogroup" aria-label="${label ?? "Colour"}"` : ""}>`,
    ...(label ? [`  <p class="ui-shades-label">${label}</p>`] : []),
    ...(numbers ? [`  <div class="ui-shades-row ui-shades-numbers" aria-hidden="true">\n${STEPS.map((s) => `    <span>${s}</span>`).join("\n")}\n  </div>`] : []),
    ...rows,
    "</div>",
  ].join("\n");
}

export const SHADES: UiComponent = {
  id: "shades",
  name: "Colour shades",
  group: "display",
  tag: "x-ui.shades",
  since: 17,
  lede: "The eleven shades of your theme's colours, from 50 to 950. Show them, or let people pick one.",
  examples: [
    {
      id: "every-colour",
      title: "Every colour",
      text: "With no options it shows the six theme colours. Each cell reads its colour from your ui.css, so a new theme changes them all.",
      column: true,
      minHeight: 300,
      blade: shadesBlade({}),
      html: shadesHtml({}),
    },
    {
      id: "one-colour",
      title: "One colour",
      text: "Give <code>colors</code> a name, or a list of names. Colours you added in Theme Builder work too.",
      column: true,
      blade: shadesBlade({ colors: ["primary"] }),
      html: shadesHtml({ colors: ["primary"] }),
    },
    {
      id: "pick",
      title: "Pick a shade",
      text: "With a <code>name</code>, each cell becomes a choice in your form. It sends a value like <code>success-600</code>, which badges and buttons take as their <code>color</code>.",
      column: true,
      blade: shadesBlade({ name: "color", label: "Label colour", colors: ["primary", "success", "danger"], value: "success-600" }),
      html: shadesHtml({ name: "color", label: "Label colour", colors: ["primary", "success", "danger"], value: "success-600" }),
    },
    {
      id: "no-numbers",
      title: "Without numbers",
      text: '<code>:numbers="false"</code> leaves out the row of numbers. Point at a cell to read its name.',
      column: true,
      blade: shadesBlade({ colors: ["primary", "info"], numbers: false }),
      html: shadesHtml({ colors: ["primary", "info"], numbers: false }),
    },
  ],
  options: [
    ["colors", "all six", "One colour name, or a list. Your own theme colours work too."],
    ["numbers", "true", "Shows 50 to 950 above the cells."],
    ["name", "none", "Turns the cells into choices, with this field name."],
    ["value", "none", "The chosen shade to start with, like <code>primary-600</code>."],
    ["label", "none", "A label above the choices. It names them for screen readers."],
    ["help", "none", "A hint under the cells."],
    ["error", "none", "An error to show. Without it, Laravel's own error for this field shows."],
  ],
  a11y: [
    "<b>As a picture.</b> Each row is read as one thing, like \"primary, 11 shades from 50 to 950\".",
    "<b>As a choice.</b> The cells are radio buttons. Tab goes to the chosen one, the arrow keys move, and each is read by its name.",
  ],
  basic: { text: "Give it a colour from your theme:", code: `<x-ui.shades colors="primary" />` },
  source: `{{-- Colour shades: <x-ui.shades colors="primary" />. Docs: /components/shades --}}
@props(['colors' => ['primary', 'secondary', 'success', 'danger', 'warning', 'info'], 'numbers' => true, 'name' => null, 'value' => null, 'label' => null, 'help' => null, 'error' => null])

@php
    $steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
    $key = $name ? rtrim(str_replace(['[]', '[', ']'], ['', '.', ''], $name), '.') : null;
    $id = $attributes->get('id', $key ? str_replace('.', '_', $key) : null);
    $message = $key ? ($error ?? $errors->first($key)) : null;
    $chosen = $key ? (string) old($key, $value) : null;
@endphp

<div {{ $attributes->class(['ui-shades']) }} @if ($name) role="radiogroup" aria-label="{{ $label ?? 'Colour' }}" @endif @if ($message) aria-describedby="{{ $id }}-error" @endif>
    @if ($label)
        <p class="ui-shades-label">{{ $label }}</p>
    @endif
    @if ($numbers)
        <div class="ui-shades-row ui-shades-numbers" aria-hidden="true">
            @foreach ($steps as $step)
                <span>{{ $step }}</span>
            @endforeach
        </div>
    @endif
    @foreach ((array) $colors as $color)
        <div class="ui-shades-row" @if (! $name) role="img" aria-label="{{ $color }}, 11 shades from 50 to 950" @endif>
            <span class="ui-shades-name">{{ $color }}</span>
            @foreach ($steps as $step)
                @if ($name)
                    <label class="ui-shades-cell" style="--c: var(--ui-{{ $color }}-{{ $step }})" title="{{ $color }}-{{ $step }}">
                        <input type="radio" name="{{ $name }}" value="{{ $color }}-{{ $step }}" aria-label="{{ $color }} {{ $step }}" @checked("$color-$step" === $chosen)>
                    </label>
                @else
                    <span class="ui-shades-cell" style="--c: var(--ui-{{ $color }}-{{ $step }})" title="{{ $color }}-{{ $step }}"></span>
                @endif
            @endforeach
        </div>
    @endforeach
    @if ($help)
        <p class="ui-help">{{ $help }}</p>
    @endif
    @if ($message)
        <p id="{{ $id }}-error" class="ui-error">{{ $message }}</p>
    @endif
</div>
`,
};
