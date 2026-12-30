# Theme Builder

`/theme-builder` makes a personalised `ui.css`: the one theme file behind the [component library](UI_CSS.md). It replaced Theme Studio (`/theme-studio` redirects here permanently). The default `ui.css` at `/ui.css` works without it.

## The page

The seven steps are a row under the title, with a mark that slides to the open one. The open step is one sheet (`card/ThemeCard.tsx`): a large stage on top that stays in view, then its settings as a row of chips. Start and Export show their own work first and the stage after it.

- **The stage** (`Preview.tsx`) has three views. **Shades** (`ShadeBoard.tsx`) lists every colour with its eleven shades; opening a colour shows the codes and copies the hex, `ui-btn-…`, `ui-bg-…` and `ui-text-…` of a shade. **All states** shows one colour's buttons in every state (`statesScreen(colour)` with `stateCss`). **On a page** shows the "Your order" screen (`themeScreen`). The page's frame stays mounted, and is `inert` while another view is open.
- A setting is a chip (`card/Chip.tsx`). A click opens its details below the row, one setting at a time. `useHold` in `view.tsx` keeps the chip you clicked under the pointer, and the first opened details scroll into view.
- Chips use `aria-expanded` and `aria-controls="details-<id>"`. Escape closes the details and gives focus back to the chip (`#chip-<id>`). A list or dialog inside the details keeps its own Escape.
- The stage outlines the parts a setting changes for a moment (`points.ts`). The outline and the folding are off under `prefers-reduced-motion`.
- **Check my page** uses the stage's place for its results.

## Steps

1. **Start** (`StartCard`): four ways to start, each opening below its button. **Use my Bootstrap template** reads a CSS file with `kit/template.ts`. **Pick a theme** has the default and the five ready-made themes, and Surprise me (`randomTheme`). **Update my ui.css** opens a `ui.css` (`readSettings`, `checkUiFile`) or a Theme Studio `purpletab-theme.json` (`fromStudioTheme`), says what is new since the file's version (`RELEASES`), downloads the updated file, or goes on to adjust it. **Check my page** (`CheckPage`, `lib/ui-theme/check-page.ts`) takes a pasted or dropped Blade or HTML page and reports, in the browser, the `ui-` classes it uses that the theme's file does not style (and which part would bring them back), classes that no ui.css has, whether ui.js is needed and linked, and problems in the page's head (Bootstrap or ui.css missing, ui.css before Bootstrap, both ui.css and ui.min.css, Bootstrap's script missing). It then goes to Export with "Add what this page needs" (keeps everything, turns on what is missing) or "Keep only what this page uses" (leaves out the other components). Pages that are only a part of a page skip the head checks. What each component, utility set and extra provides is found by running `uiCss` once per set of extra colours, and cached.
2. **Colour** (`ColourCard`): Primary and Secondary, the status colours, Greys (gray, cool, warm, tinted), the theme gradient (`settings.gradient`), your own colours (see below) and Dark mode. Each colour has a 50–950 scale, an exact-colour field and readability checks with "Use a darker shade".
3. **Buttons** (`ButtonsCard`): pick a colour, then set its shade and words for normal, hover, press, selected and quiet, the focus ring and disabled (`settings.buttons`). "Make them automatic" removes your choices. A switch puts your colours on Bootstrap's own `btn-…` classes too (`settings.bootstrap`).
4. **Text** (`TextCard`): the body font (every font is hosted in `public/vendor/fonts`; the list shows each in its own face), **Add your own font** (see below), base size and heading weight.
5. **Shape** (`ShapeCard`): Style (Classic, Modern, Soft, Bold), Corners, Borders, Shadows, Spacing and Screen sizes for `sm:`–`xxl:` (match Bootstrap, or custom; an old file's "match Tailwind" opens as custom).
6. **Motion** (`MotionCard`): how much things move (off, subtle, lively).
7. **Export** (`ExportCard`): the download and the lines to paste, then what goes in the file: **Components** (`ComponentPicks`: the eight groups of the library, each one tick with its KB, and a disclosure to choose one by one), then the utility groups and the DataTables look. The things to do are numbered: a **Minified** switch, the download and copy of `ui.css` or `ui.min.css`, the `<link>` line, the `ui.js` line (`ExportScript`, only when something you kept needs it) and "Open the components" (`showInLibrary`). "Show the whole file" shows the readable CSS. See [Smaller files](#smaller-files).

The page view shows every colour, including your own. It is one sandboxed `BootstrapFrame` (`DeviceFrame` scales it to the column), so `md:` and `lg:` switch exactly as on a device. You can pick the width (phone, tablet, desktop) and light or dark.

## Saving

Theme Builder is the only place that saves and lists themes: `localStorage` `purpletab:ui-themes`, as `{ id, settings, updatedAt }`. Theme Studio's old themes (`purpletab:themes`) are never changed: the builder lists them under "From Theme Studio" and opening one makes a copy. The theme picker shows when each theme last changed, so themes with the same name can be told apart.

The component library and the icon maker don't list saved themes. They show the default look, or one `ui.css` for the current tab (`sessionStorage` `purpletab:ui-shown-theme`, `{ settings, themeId?, on }`): a file opened with "Use my ui.css…", or the theme sent by Export's "Open the components" (`showInLibrary`, which keeps the theme id so its uploaded font files load).

Every setting is also saved in the downloaded file's header (`@settings {…}`), so opening the file later brings the theme back. Opening a file made with an older ui.css version says so in the Update my ui.css tab: downloading it again gives the newest version with the same settings. The Components page's "Change it in Theme Builder first" opens a file here on the Colour step (`takeThemeToOpen`).

## Code

- `src/lib/ui-theme/builder.ts`: reading start files, readability, `darkerShade`, `toThemeInput`, the preview pages. Tested in `builder.test.ts`.
- `src/components/theme-builder/`: `useBuilder` (state, saving, Theme Studio import, the Color palette hand-off), `ThemeBuilder.tsx` (the title, the steps and the open step), `Preview.tsx` (the stage and its three views), `ShadeBoard.tsx` (every shade of every colour), `points.ts` (which parts of the preview a setting changes, for the outline that shows them), the seven cards (`StartCard`, `ColourCard`, `ButtonsCard`, `TextCard`, `ShapeCard`, `MotionCard`, `ExportCard`, with `ComponentPicks` and `ExportScript` for the Export step) and `card/` (`ThemeCard`: one step, with one setting open at a time; `Chip`: a setting as a row with its details below it; `ChipGroup`, `Parts`). The look is in `theme-builder.css`.
- `src/lib/ui-theme/from-palette.ts`: a theme's colours from a palette (see below). Tested in `from-palette.test.ts`.
- Browser tests: `e2e/theme-builder.spec.ts`, `e2e/pickers.spec.ts`.
- The site's dropdown and colour picker (used here, in the library, Icon maker and the image tools): `src/components/ui/select-menu.tsx` (`SelectMenu`: search, groups, colour dots, notes, tags, actions; `role=combobox` with a listbox, portalled to `<body>`) and `src/components/ui/colour-picker.tsx` (`ColourField`, `ColourButton`: shade square, hue bar, HEX/RGB/HSL, pick from screen where the browser has `EyeDropper`, theme / recently used (`purpletab:recent-colours`) / Tailwind swatches). Colour maths: `src/lib/colour-convert.ts`.

## Your own colours

"Add new colour" in the Colour step adds up to 11 named colours (`extraColors: [{ name, hex }]` in the settings). Each gets everything a built-in colour gets: the 50–950 scale, `-on` and `-text`, `ui-btn-{name}`, `ui-badge-…`, `ui-alert-…`, `ui-text-…` and every shade class, `color="{name}"` in Blade, a readability check, and a place in the Playground's colour list while that theme is showing.

- Names are lower-case letters, numbers and dashes (`accent`, `brand-2`). `colorNameProblem` refuses names that would clash: the built-in colours and every word ui.css already uses after `--ui-`, `--color-ui-` or a colour class (`RESERVED_COLOR_WORDS`; a test keeps the list complete), and endings every colour already gets (`-on`, `-text`, `-soft` …, or a shade number).
- `colorNames(s)` and `colorHex(s, name)` list and read every colour; the generator and the readability checks use them.
- **Make this the main colour** in a colour's details swaps it with the primary colour. A name made from the colour's hue (`blue`, `blue-2`) follows the colour; a name you chose stays.

## From Color palette

Color palette's **Open all in Theme Builder** sends every colour it found (`setThemeSeed`, in memory). `themeFromPalette` makes the brand colour the biggest clearly coloured one (`mainIndex`: not a white, grey or near-black background; the palette marks it **Main**) and every other colour one of your own colours, named after its hue with Tailwind's hue names (`hueName`: `violet`, `teal` …, or `paper`, `gray`, `ink` for neutrals; repeats get `-2`). Status colours keep their defaults. The new theme, "From my palette", opens on the Colour step.

## Your own font

"Add your own font" in the Text step takes .woff2, .woff, .ttf or .otf files (up to 8, 5 MB each). `readFontFiles` (`src/lib/ui-theme/font-files.ts`) checks each file's first bytes, so a renamed file that isn't a font is refused, makes the file name safe for CSS, and reads the weight, italic and "variable" from the name (Satoshi-BoldItalic.woff2); the family comes from the first file and can be renamed. Weights can be corrected per file.

- **Settings** keep only names: `font: "custom"` and `customFont: { family, faces: [{ file, weight, style, variable }] }`, checked by `cleanCustomFont` (plain characters only; anything off falls back to the default font).
- **ui.css** gets one `@font-face` per file at the top level, loading `url("fonts/<file>")` relative to ui.css (`public/css/fonts`). The CSS name is `ui-<family>`, so an uploaded "Inter" never replaces a page's own Inter.
- **The files** stay in this browser (IndexedDB, keyed by theme id, removed with the theme). The builder's preview, the text sizes sample and the component library's previews load them from there; the preview CSS leaves the `@font-face` rules out.
- **Export** adds a step: where the files go, and "Download ui.css with the fonts (ZIP)".
- **Opened elsewhere**: a ui.css that names an uploaded font, opened where its files aren't, keeps the settings; the Text step's own-font details say so and offers to add the same files again (names and weights are kept).
- Checked in a real Laravel app: `/css/fonts/…` loads, and the page's own font is unchanged.

## Smaller files

The Export step has two ways to make the file smaller. Both keep what a theme looks like.

- **Components.** `settings.leaveOut` is a list of component ids (the library's ids, listed in `src/lib/ui-theme/parts.ts`). Leaving one out takes its section out of ui.css and its colour variants (`ui-btn-success`, `ui-alert-warning` …). What a component is built from stays (`COMPONENT_USES`, plus `COMPONENT_STYLES` for classes it writes itself, like the table toolbar's buttons), so a left-out part that another one needs shows as ticked and "needed". The stat card's sparkline is optional, so it doesn't bring the charts back. With no chart left, the chart colours go too. ui.js follows the ticks: `scriptFor(leaveOut)` says whether any ui.js is needed and which modules (charts, tables on phones, data tables). Nothing needing it means no script step.
- **Minified.** One switch for both files: `ui.min.css` and `ui.min.js` instead of `ui.css` and `ui.js`. It is a preference, kept in this browser (`purpletab:export-minified`) and not in the theme, so the readable and the minified file hold the same settings. A minified ui.css keeps its first comment, so Theme Builder opens it again, with its component picks.

**Starting layout.** Under the link line, "Or start from a layout file" gives `app.blade.php` (`starterLayout` in `export-files.ts`): an anonymous Laravel component, used as `<x-layouts.app>`, with Bootstrap, the exported file name (`ui.css` or `ui.min.css`), `ui.js` only when something kept needs it, and the light and dark script only when dark mode uses `data-bs-theme`. It does not need any `x-ui` component.

The preview frames and the library always get every component (`previewCss` ignores `leaveOut`). The list is saved with the theme, and written into the file only when it isn't empty, so a theme with every component makes the same file as before. The sizes next to each tick are what that tick adds to the file you would download (minified or not).

See [UI_CSS.md](UI_CSS.md#smaller-files) for how the parts are found and tested.
