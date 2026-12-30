import type { ComponentGuides } from "./types";

/** The Utilities pages, by slug. */
export const UTILITIES: ComponentGuides = {
  "hover-and-focus": [
    {
      h: "When to use",
      p: ["Use these on things you build yourself, like a card that is a link or a coloured tag that opens a page. [Buttons](/components/button), menus and [linked cards](/components/card) already change on hover, so they need nothing."],
      table: {
        head: ["Class", "When it applies"],
        rows: [
          ["`hover:`", "The pointer is over the element"],
          ["`focus:`", "It was reached with Tab, or clicked into"],
        ],
      },
    },
    {
      h: "A tag that opens",
      p: ["Give the keyboard the same change as the pointer. Set the text and the background together, so the words stay readable in both states:"],
      code: {
        title: "HTML",
        code: `<a href="/products?tag=batik"
    class="ui-bg-primary-100 ui-text-primary-800 ui-rounded-lg px-3 py-1 text-decoration-none
           hover:ui-bg-primary-600 hover:ui-text-white
           focus:ui-bg-primary-600 focus:ui-text-white">Batik</a>`,
      },
    },
    {
      h: "What there isn't",
      list: [
        "**Not every class.** Colours have both versions. Movement, opacity, rings and blur have `hover:` only. `hover:ui-shadow-lg` and `hover:ui-text-xl` don't exist.",
        "**No screen sizes in front.** `md:hover:ui-bg-primary-600` does nothing. Write that rule in your own CSS.",
        "**No hover on a phone.** Some phones keep the hover colour after a tap, until the next one. Never show a price or a button only on hover.",
        "**A border needs a line.** `focus:ui-border-success-500` changes the colour. Add `ui-border` if the element has no border yet.",
      ],
      after: "Nothing changes at all? The theme may leave them out. Switch hover and focus on in [Theme Builder](/theme-builder), in the Export step.",
    },
  ],
  motion: [
    {
      h: "How much is enough",
      p: ["A change on hover says \"you can click this\". Keep it for things that open or do something, and leave plain boxes still."],
      table: {
        head: ["Where", "Try"],
        rows: [
          ["A card that is a link", "`ui-transition hover:-ui-translate-y-1`"],
          ["A picture inside a card", "`ui-transition ui-duration-300 group-hover:ui-scale-105`"],
          ["An arrow after a link", "`ui-transition group-hover:ui-translate-x-1`"],
          ["A place where data is loading", "`ui-animate-pulse`"],
        ],
      },
    },
    {
      h: "Common mistakes",
      list: [
        "**No `ui-transition`.** The hover still works, but it jumps.",
        "**A picture that grows out of its card.** Put Bootstrap's `overflow-hidden` on the card.",
        "**Waiting for a phone to hover.** Touch screens skip these classes, so everything has to make sense without them.",
        "**Too slow.** Past 300 milliseconds, a hover feels late. Longer times suit large pictures.",
      ],
    },
  ],
  "grid-and-space": [
    {
      h: "This or Bootstrap's grid",
      table: {
        head: ["You want", "Use"],
        rows: [
          ["Equal cards, more of them on a wide screen", "`ui-grid-cols-2 lg:ui-grid-cols-4`"],
          ["A form next to a side column", "Bootstrap's `row` and `col-lg-8`"],
          ["One cell twice as wide as the others", "`ui-col-span-2` on that cell"],
          ["Space of 1rem or less", "Bootstrap's `p-2`, `p-3` and `gap-3`"],
        ],
      },
      after: "Don't put `row` and `ui-grid-cols-3` on one element. Both lay out the children, each in its own way.",
    },
    {
      h: "A page section",
      code: {
        title: "HTML",
        code: `<section class="ui-py-10 lg:ui-py-24">
    <div class="container">
        <h2 class="ui-text-3xl ui-text-balance ui-max-w-2xl">Made by hand in Terengganu</h2>
        <div class="ui-grid-cols-1 md:ui-grid-cols-3 gap-4 ui-mt-10">…</div>
    </div>
</section>`,
      },
      after: "The space above and below more than doubles on a wide screen, where a small gap looks like an accident.",
    },
  ],
  effects: [
    {
      h: "When to use",
      table: {
        head: ["Effect", "Good for"],
        rows: [
          ["Opacity", "Something switched off, or a picture behind words"],
          ["A ring", "The card or picture someone chose"],
          ["`ui-backdrop-blur`", "A bar that stays on top while the page scrolls under it"],
          ["`ui-grayscale`", "A row of company logos in many colours"],
        ],
      },
      after: "Don't fade words to make them quieter. `ui-text-muted` stays readable on every background of your theme.",
    },
    {
      h: "A bar of glass",
      code: {
        title: "HTML",
        code: `<nav class="sticky-top ui-backdrop-blur"
    style="background: color-mix(in srgb, var(--ui-bg) 75%, transparent)">…</nav>`,
      },
      after: "Blur makes the device work hard. One or two such areas on a page are fine; a list of fifty isn't.",
    },
  ],
  "screen-sizes": [
    {
      h: "How to think",
      p: ["Start with the phone and write the class with nothing in front. Then add a size only where a wider screen needs something else. `ui-text-lg lg:ui-text-4xl` reads as \"large, and much larger from lg up\"."],
      table: {
        head: ["You want", "Write"],
        rows: [
          ["A bigger title on wide screens", "`ui-text-xl lg:ui-text-4xl`"],
          ["No card look on a phone", "`ui-shadow-none md:ui-shadow-lg`"],
          ["Bigger buttons on a tablet and up", "`ui-btn ui-btn-sm md:ui-btn-lg`"],
          ["To hide something on a phone", "Bootstrap's `d-none d-md-block`"],
        ],
      },
    },
    {
      h: "Common mistakes",
      list: [
        "**Reading `md:` as \"on tablets only\".** It means from that width up, computers included. To stop it, set the next size as well.",
        "**A colour for one screen size.** Colours have no versions like `md:ui-bg-primary-100`, and neither do single corners like `md:ui-rounded-t-xl`.",
        "**Two sets of widths.** If your Bootstrap build uses its own widths, set the same ones in [Theme Builder](/theme-builder). Text and columns otherwise change at different moments.",
      ],
      after: "Test by dragging the window slowly. Trouble hides between the sizes, not at them.",
    },
  ],
  text: [
    {
      h: "Choosing sizes",
      p: ["Three or four sizes are enough for most pages. More than that, and nothing looks more important than the rest."],
      table: {
        head: ["Text", "Try"],
        rows: [
          ["Page title", "`ui-text-3xl ui-font-bold`"],
          ["Title of a card or a section", "`ui-text-lg ui-font-semibold`"],
          ["What people came to read", "`ui-text-base`"],
          ["A date, a hint, small print", "`ui-text-sm ui-text-muted`"],
          ["A tag or a chart label", "`ui-text-xs ui-font-medium`"],
        ],
      },
      after: "`ui-text-5xl` has a line height of 1, which suits a title on one line. If it wraps, `ui-text-4xl` leaves more air.",
    },
    {
      h: "Size isn't meaning",
      p: ["These classes change the look and nothing else. A big `<p>` isn't a heading to a screen reader or a search engine. Pick the heading level by its place on the page, then the size you like:"],
      code: {
        title: "HTML",
        code: `<h2 class="ui-text-lg ui-font-semibold mb-1">Delivery</h2>
<p class="ui-text-base mb-1">Your order leaves tomorrow.</p>
<p class="ui-text-sm ui-text-muted mb-0">Orders after 3 pm leave the next working day.</p>`,
      },
      after: "On a phone, keep text inside fields at 16px or more. iPhones zoom in on a field with smaller text.",
    },
  ],
};
