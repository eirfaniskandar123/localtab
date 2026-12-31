import type { ComponentGuides } from "./types";

export const NAVIGATION: ComponentGuides = {
  navbar: [
    {
      h: "When to use",
      p: ["Every app needs one bar with its name and main places. Keep it to about five links. The [Page layout](/components/layout) already draws one, so use this by itself only when you write your own layout."],
      table: {
        head: ["You have", "Use"],
        rows: [
          ["Up to five main places", "Links in this bar"],
          ["More than that, or groups of pages", "A [Sidebar](/components/sidebar), with only the name and account here"],
          ["Parts of one page, like Details and History", "[Tabs](/components/tabs)"],
        ],
      },
    },
    {
      h: "With an account menu",
      code: {
        title: "Blade",
        code: `<x-ui.navbar brand="Kedai Batik" expand="lg">
    <x-ui.nav-link href="/orders">Orders</x-ui.nav-link>
    <x-ui.nav-link href="/products">Products</x-ui.nav-link>
    <x-slot:actions>
        @auth
            <x-ui.dropdown :label="auth()->user()->name" variant="ghost" align="end">
                <x-ui.dropdown-item href="/settings">Settings</x-ui.dropdown-item>
                <x-ui.dropdown-item href="/logout" method="POST">Log out</x-ui.dropdown-item>
            </x-ui.dropdown>
        @else
            <x-ui.button size="sm" href="/login">Log in</x-ui.button>
        @endauth
    </x-slot:actions>
</x-ui.navbar>`,
      },
      after: "If the links wrap onto a second line on a tablet, set `expand` one size up. They then stay folded until there's room.",
    },
  ],
  "nav-link": [
    {
      h: "When to use",
      p: ["Use it for links that people see on every page, in the [Top bar](/components/navbar) or the [Sidebar](/components/sidebar). It shows them where they are. Links inside text should stay plain links."],
    },
    {
      h: "Marking a whole section",
      p: ["By itself, a link is marked only on its exact page. Open order 1042, and Orders is no longer marked. Match the whole section by route name:"],
      code: {
        title: "Blade",
        code: `<x-ui.nav-link :href="route('orders.index')" :active="request()->routeIs('orders.*')">
    Orders
</x-ui.nav-link>`,
      },
      after: "The pattern covers `orders.index`, `orders.show` and `orders.edit`. Leave it off the home link, or a pattern like `*` marks Home everywhere.",
    },
  ],
  "nav-group": [
    {
      h: "When to use",
      p: ["Use it in the [Sidebar](/components/sidebar) when one item has a few pages of its own, like Orders with All orders and Returns. Two to six links in each is easy to read. In a [Top bar](/components/navbar), use a [Dropdown](/components/dropdown): there it opens over the page."],
      after: "The main item only opens and closes. If it has a page too, make that the first link, like All orders.",
    },
    {
      h: "Keep a section open",
      p: ["It opens by itself when one of its links is the current page. Order 1042 has no link in the menu, so match the section by route name:"],
      code: {
        title: "Blade",
        code: `<x-ui.nav-group title="Orders" icon="package" :open="request()->routeIs('orders.*')">
    <x-ui.nav-link :href="route('orders.index')">All orders</x-ui.nav-link>
    <x-ui.nav-link :href="route('orders.returns')">Returns</x-ui.nav-link>
</x-ui.nav-group>`,
      },
    },
  ],
  sidebar: [
    {
      h: "When to use",
      p: ["A sidebar suits an admin area with more than five places, where people stay for hours and move around a lot. For a shop or a blog, it takes width away from what visitors came for, and a [Top bar](/components/navbar) is enough."],
    },
    {
      h: "On phones too",
      p: ["Beside the page on a computer, a sidebar has no room on a phone. Show the same links in a [Side panel](/components/offcanvas) there:"],
      code: {
        title: "Blade",
        code: `{{-- partials/menu.blade.php holds the x-ui.nav-link lines --}}
<x-ui.button class="d-lg-none" variant="outline" icon="list"
    data-bs-toggle="offcanvas" data-bs-target="#menu">Menu</x-ui.button>
<x-ui.offcanvas id="menu" title="Menu" placement="start">@include('partials.menu')</x-ui.offcanvas>

<div class="row">
    <div class="col-lg-3 d-none d-lg-block">
        <x-ui.sidebar title="Shop">@include('partials.menu')</x-ui.sidebar>
    </div>
    <div class="col-lg-9">{{ $slot }}</div>
</div>`,
      },
      after: "One file holds the links, so the two menus never drift apart. With two sidebars on a page, give each its own `label`.",
    },
    {
      h: "More than seven links",
      p: ["A long list is slow to read. Put links that belong together below one main item with a [Nav group](/components/nav-group). Keep what people open every day outside of it, so it stays one click away."],
    },
  ],
  breadcrumb: [
    {
      h: "When to use",
      p: ["Add one when pages sit three or more levels deep, like Products, then Shirts, then one shirt. It helps most when people arrive from a search or an email and need the way up. On a page one step from home, a back link is enough."],
      after: "Show where the page belongs, not where the person has been. The browser's back button already does that.",
    },
    {
      h: "From real records",
      code: {
        title: "Blade",
        code: `<x-ui.breadcrumb :items="[
    'Products' => route('products.index'),
    $product->category->name => route('categories.show', $product->category),
    $product->name => null,
]" />`,
      },
      after: "Names are the keys here, so a product called Shirts in a category called Shirts would lose a step. Add a word to one of them, like \"Shirts category\".",
    },
  ],
  tabs: [
    {
      h: "When to use",
      p: ["Use tabs for different sides of one thing, like an order's details, items and history. Each tab opens a page of its own. That means the back button works, a tab can be bookmarked, and only that part has to load."],
      table: {
        head: ["You have", "Use"],
        rows: [
          ["Steps in a fixed order", "[Steps](/components/steps)"],
          ["Different things, like Orders and Customers", "[Top bar](/components/navbar) or [Sidebar](/components/sidebar)"],
          ["Short parts that fit on one page", "Headings, or an [Accordion](/components/accordion)"],
        ],
      },
      after: "People can't compare what's in two tabs. If they need both at once, put them on one page.",
    },
    {
      h: "Filtering with pills",
      p: ["A tab finds itself by the page's path. When only the part after `?` changes, say which one is open:"],
      code: {
        title: "Blade",
        code: `@php
    $tabs = ['All' => '/orders', 'Paid' => '/orders?status=paid', 'Refunded' => '/orders?status=refunded'];
    $open = ['paid' => 'Paid', 'refunded' => 'Refunded'][request('status')] ?? 'All';
@endphp

<x-ui.tabs variant="pills" label="Order status" :items="$tabs" :active="$open" />`,
      },
      after: "On a phone, a long row of tabs scrolls sideways. Put the ones people need most first.",
    },
  ],
  pagination: [
    {
      h: "When to use",
      p: ["Use it under any list that can grow past one screen. Numbered pages let people say \"it was on page 3\", and jump there. An endless list can't do that, and nobody ever reaches its footer."],
      table: {
        head: ["In the controller", "What people get"],
        rows: [
          ["`->paginate(20)`", "Page numbers and a total. It counts all the rows each time."],
          ["`->simplePaginate(20)`", "Previous and Next only. It's lighter on very large tables."],
        ],
      },
    },
    {
      h: "Keeping the filters",
      p: ["Page links start from a clean address, so page 2 forgets the search. One call fixes it:"],
      code: {
        title: "Laravel",
        code: `$products = Product::where('name', 'like', "%{$request->q}%")
    ->latest()
    ->paginate(20)
    ->withQueryString();`,
      },
    },
    {
      h: "Common mistakes",
      list: [
        "**An empty page 9.** When a filter makes the list shorter, an old `?page=9` has nothing on it. Start at page 1 after each new filter.",
        "**Rows that show twice.** If many rows share the same date, sort by a second column too, like `->latest()->orderBy('id')`.",
        "**It's missing.** With one page of results, it leaves itself out. That's on purpose.",
      ],
    },
  ],
  steps: [
    {
      h: "When to use",
      p: ["Split a form into steps when it has more than about ten fields, or when one answer decides the next questions. Three to five steps is right. A short form is faster on one page."],
      after: "Steps show where people are, and aren't links. Give them a Back button, or they'll use the browser's and may lose what they typed.",
    },
    {
      h: "Keeping the answers",
      p: ["Save each step in the session and write to the database at the end. People who leave halfway then don't leave half an order behind:"],
      code: {
        title: "Laravel",
        code: `public function storeCustomer(Request $request)
{
    $data = $request->validate(['name' => ['required'], 'email' => ['required', 'email']]);
    $request->session()->put('order.customer', $data);

    return redirect()->route('orders.new.items');
}

{{-- Blade, on the items page --}}
<x-ui.steps :steps="['Customer', 'Items', 'Payment']" :current="2" />
<x-ui.button variant="ghost" :href="route('orders.new.customer')">Back</x-ui.button>`,
      },
      after: "On the items page, look for `order.customer` first. If it's missing, send the person to step 1, since they may have opened a saved link.",
    },
  ],
};
