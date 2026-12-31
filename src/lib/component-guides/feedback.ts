import type { ComponentGuides } from "./types";

export const FEEDBACK: ComponentGuides = {
  alert: [
    {
      h: "When to use",
      p: ["An alert stays on the page until the problem is gone. Use it for something people must know while they work here, like a failed payment or a shop that's closed for the holidays."],
      table: {
        head: ["The message", "Use"],
        rows: [
          ["\"Saved\", after a form", "[Flash messages](/components/flash)"],
          ["\"Copied\", without leaving the page", "[Toast](/components/toast)"],
          ["One field is wrong", "The error under that [field](/components/input)"],
          ["It must be answered before going on", "[Pop-up](/components/modal)"],
        ],
      },
    },
    {
      h: "Say what to do",
      p: ["A good alert names the problem, then the way out. \"Something went wrong\" does neither:"],
      code: {
        title: "Blade",
        code: `<x-ui.alert color="danger" title="Your last payment failed">
    The bank turned down the card ending in 4242. Your shop closes on {{ $closesOn->format('j F') }}.
    <x-ui.button size="sm" color="danger" :href="route('billing.card')" class="mt-2">Change the card</x-ui.button>
</x-ui.alert>`,
      },
    },
    {
      h: "Common mistakes",
      list: [
        "**Closing it doesn't last.** `dismissible` hides the alert until the next page load. To hide it for good, save that choice for the person.",
        "**Four alerts in a stack.** People skip them all. Show the most serious one.",
        "**Red for everything.** A `danger` alert interrupts screen reader users. Keep it for things that are broken.",
      ],
    },
  ],
  flash: [
    {
      h: "When to use",
      p: ["Use it to say what happened after a form is sent and a new page opens. The message lives in the session for one page and is then gone. The [Page layout](/components/layout) and the [Login page layout](/components/auth-layout) already show it, so add it yourself only in your own layout."],
    },
    {
      h: "What to write",
      p: ["Name the thing that changed. People who saved five orders in a row want to know which one this is about:"],
      code: {
        title: "Laravel",
        code: `return redirect()->route('orders.index')
    ->with('success', "Order {$order->number} is marked as shipped.");

// Saved, and there's something to know
return back()
    ->with('success', 'The product is saved.')
    ->with('warning', 'It has no photo, so the shop hides it for now.');`,
      },
      after: "The four names are `success`, `error`, `warning` and `info`. Another one, like `status` from Laravel's own login pages, isn't shown.",
    },
    {
      h: "Common mistakes",
      list: [
        "**The message shows twice.** The layout has one, and the page has another. Take yours out.",
        "**It never shows.** `->with()` on `view()` passes a variable and writes nothing to the session. Use it on a redirect.",
      ],
    },
  ],
  toast: [
    {
      h: "When to use",
      p: ["A toast is for news that people can miss without harm, like Copied or Draft saved. It's gone after 5 seconds. Anything they must act on, like an error, belongs in an [Alert](/components/alert)."],
    },
    {
      h: "In place of flash",
      p: ["If you'd like toasts after saving, put this in your own layout and leave [Flash messages](/components/flash) out for `success`:"],
      code: {
        title: "Blade",
        code: `<x-ui.toast color="success" session="success" />

{{-- Errors stay on the page, where people have time to read them --}}
@if (session('error'))
    <x-ui.alert color="danger">{{ session('error') }}</x-ui.alert>
@endif`,
      },
      after: "The Page layout already shows `success` at the top. With both, the same words appear twice.",
    },
    {
      h: "After a click",
      p: ["The tag shows a toast when the page opens. For Copied, the page is open already. Keep the toast in a `<template>`, and put a copy of it in the page after the click:"],
      code: {
        title: "Blade",
        code: `<x-ui.button icon="copy" onclick="copyLink()">Copy link</x-ui.button>

<template id="copied">
    <x-ui.toast color="success" :autohide="false">Link copied.</x-ui.toast>
</template>

<script>
async function copyLink() {
    await navigator.clipboard.writeText(location.href);
    const toast = document.getElementById('copied').content.firstElementChild.cloneNode(true);
    document.body.append(toast);
    setTimeout(() => toast.remove(), 5000);
}
</script>`,
      },
      after: "Copying works on `https` pages and on `localhost`. On a plain `http` address, the browser refuses it.",
    },
    {
      h: "Two at once",
      p: ["Each toast sits in the same corner, so a second one covers the first. Put both in one box and turn `fixed` off:"],
      code: {
        title: "Blade",
        code: `<div class="ui-toasts">
    <x-ui.toast color="success" :fixed="false">Order saved.</x-ui.toast>
    <x-ui.toast color="info" :fixed="false">A receipt is on its way.</x-ui.toast>
</div>`,
      },
    },
  ],
  spinner: [
    {
      h: "When to use",
      p: ["Show a spinner when a part of the page is loading and you don't know how long it takes. Wait about half a second first. For anything faster, a flash of a spinner makes the page feel slower than it is."],
      table: {
        head: ["What's loading", "Use"],
        rows: [
          ["A list or a card whose shape you know", "[Loading placeholder](/components/skeleton)"],
          ["An upload, where you know how much is done", "[Progress bar](/components/progress)"],
          ["A form being sent", "[Button](/components/button) with `loading`"],
          ["A whole new page", "Nothing. The browser shows that."],
        ],
      },
    },
    {
      h: "While fetching",
      code: {
        title: "Blade",
        code: `<div id="rates"><x-ui.spinner label="Loading delivery prices" /></div>

<script>
fetch('/delivery/rates')
    .then((response) => (response.ok ? response.text() : Promise.reject()))
    .then((html) => { document.getElementById('rates').innerHTML = html; })
    .catch(() => { document.getElementById('rates').textContent = 'The prices didn\\'t load. Refresh the page.'; });
</script>`,
      },
      after: "The last line is the one people forget. Without it, a lost connection leaves a spinner turning for ever.",
    },
  ],
  skeleton: [
    {
      h: "When to use",
      p: ["Use it when you know the shape of what's coming, like a list of comments. The page then keeps its height, and nobody clicks the wrong thing because a button moved. For a shape you can't guess, use a [Spinner](/components/spinner)."],
      after: "A normal Laravel page arrives whole and never needs one. It's for parts that load later, with `fetch`, Livewire or htmx.",
    },
    {
      h: "Matching the content",
      p: ["Copy the layout of the real thing. Three comments get three placeholders, each with a circle and two lines. Screen readers hear only the first:"],
      code: {
        title: "Blade",
        code: `<div id="comments" aria-busy="true">
    @for ($i = 0; $i < 3; $i++)
        <x-ui.card class="mb-3"><x-ui.skeleton :lines="2" avatar label="Loading comments" :aria-hidden="$i > 0 ? 'true' : null" /></x-ui.card>
    @endfor
</div>`,
      },
      after: "When the comments arrive, replace what's inside and set `aria-busy` to `false`. If they don't arrive within about ten seconds, say so.",
    },
  ],
  tooltip: [
    {
      h: "When to use",
      p: ["Use a tooltip for a few extra words that most people can do without, like the full date behind \"2 hours ago\". Phones have no hover, so write the page as if the tooltip weren't there."],
      table: {
        head: ["What you want to say", "Where it goes"],
        rows: [
          ["The name of an icon button", "The [Button](/components/button)'s `label`, which makes the tooltip"],
          ["How to fill in a field", "The field's `help` line, always in view"],
          ["More than one sentence, or a link", "[Pop-up](/components/modal) or [Side panel](/components/offcanvas)"],
        ],
      },
    },
    {
      h: "The full date",
      code: {
        title: "Blade",
        code: `<x-ui.tooltip :text="$order->created_at->format('j F Y, g:i a')">
    <span tabindex="0">{{ $order->created_at->diffForHumans() }}</span>
</x-ui.tooltip>`,
      },
      after: "In a table that scrolls sideways, a tooltip on the first row can be cut off at the top. Use `placement=\"right\"` or `\"left\"` there.",
    },
  ],
};
