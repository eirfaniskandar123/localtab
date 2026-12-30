# Theme Builder

`/theme-builder` makes a personalised `ui.css`: the one theme file behind the [component library](UI_CSS.md). It replaced Theme Studio (`/theme-studio` redirects here permanently). The default `ui.css` at `/ui.css` works without it.

## The page

The seven steps are a row under the title (`Stepper.tsx`), with a mark that slides to the open one. The open step is one sheet (`Step` in `parts.tsx`). Its settings are cells with a hairline between them.

- **A cell** (`Cell`) has a name, its choices and, below them, a small live example of what the setting does. The names, choices and examples of cells beside each other share their lines (CSS subgrid).
- **An example** (`Example.tsx`) is drawn in the page itself, in a shadow root with one shared stylesheet (`useSheet`, `exampleCss`). It is much lighter than a frame, so every setting can have one. Examples are `inert` and hidden from screen readers, unless you can press what is in them.
- **On a page** (`OnAPage.tsx`) is a second sheet below the settings: a whole screen (`themeScreen`) in one `BootstrapFrame`, at the width you pick. It outlines the parts a setting changes for a moment (`points.ts`). Start shows it once there is a theme, and Export goes without it.
- Light or dark is one choice for every example (`useMode`).
- Movement is off under `prefers-reduced-motion`.

## Steps

1. **Start** (`StartCard`): three ways to start, each opening below its button. **Use my Bootstrap template** reads a CSS file with `kit/template.ts`. **Pick a theme** has the default and the five ready-made themes, and Surprise me (`randomTheme`). **Update my ui.css** opens a `ui.css` (`readSettings`, `checkUiFile`) or a Theme Studio `purpletab-theme.json` (`fromStudioTheme`), says what is new since the file's version (`RELEASES`), downloads the updated file, or goes on to adjust it.
2. **Colour** (`ColourCard`): a row for every colour with its code and all eleven shades. Opening a row (`#colour-<id>`) shows the code of every shade, the classes to copy, and readability checks with "Use a darker shade". A check that fails also shows while the row is closed. "Add new colour" adds your own (see below). Then Greys, Dark mode and the theme gradient (`settings.gradient`).
3. **Buttons** (`ButtonsCard`): pick a colour and a state (normal, hover, pressed, selected, soft and outline), then its background and words (`settings.buttons`). Every state is on a board below (`statesScreen` with `stateCss`). On a small screen, a strip at the bottom keeps the state you change in view. "Make them automatic" removes your choices. Under "Every colour": hover strength, press, disabled, the focus ring, and a switch that puts your colours on Bootstrap's own `btn-…` classes too (`settings.bootstrap`).
4. **Text** (`TextCard`): the body font (every font is hosted in `public/vendor/fonts`; the list shows each in its own face), **Your own font** (see below), base size and heading weight.
5. **Shape** (`ShapeCard`): Style (Classic, Modern, Soft, Bold), Corners, Borders, Shadows, Spacing and Screen sizes for `sm:`–`xxl:` (match Bootstrap, or custom; an old file's "match Tailwind" opens as custom).
6. **Motion** (`MotionCard`): how much things move (off, subtle, lively).
7. **Export** (`ExportCard`): three numbered parts.
   1. **Choose what goes in**: Everything, Only what my page uses, or Let me pick. The size of the file is always below them. **Only what my page uses** (`CheckPage`, `lib/ui-theme/check-page.ts`) takes a pasted or dropped Blade or HTML page and reports, in the browser:
      - the `ui-` classes it uses that the theme's file does not style, and which part would bring them back
      - classes that no ui.css has
      - whether ui.js is needed and linked
      - problems in the page's head (Bootstrap or ui.css missing, ui.css before Bootstrap, both ui.css and ui.min.css, Bootstrap's script missing). A part of a page skips these.

      "Keep only what this page uses" leaves out the other components, and "Add what this page needs" turns on what is missing. Both go on to Let me pick. What each component, utility set and extra provides is found by running `uiCss` once per set of extra colours, and cached. **Let me pick** (`ComponentPicks`) has the eight groups of the library, each with one tick, its KB and a button to choose one by one, then the class groups and the DataTables look.
   2. **Download**: one ZIP with every file in its place (`css/ui.css`, `css/fonts/…`, `js/ui.js`), or ui.css alone when nothing else is needed. Each file can also be downloaded by itself, and **Minified** changes them all.
   3. **Add it to your project**: the lines to copy, "Open the components" (`showInLibrary`) and the starting layout.

   See [Smaller files](#smaller-files).

The page shows every colour, including your own. `DeviceFrame` scales it to the column, so `md:` and `lg:` switch exactly as on a device. You can pick the width (phone, tablet, desktop) and light or dark.

## Saving

Theme Builder is the only place that saves and lists themes: `localStorage` `purpletab:ui-themes`, as `{ id, settings, updatedAt }`. Theme Studio's old themes (`purpletab:themes`) are never changed: the builder lists them under "From Theme Studio" and opening one makes a copy. The theme picker shows when each theme last changed, so themes with the same name can be told apart.

The component library and the icon maker don't list saved themes. They show the default look, or one `ui.css` for the current tab (`sessionStorage` `purpletab:ui-shown-theme`, `{ settings, themeId?, on }`): a file opened with "Use my ui.css…", or the theme sent by Export's "Open the components" (`showInLibrary`, which keeps the theme id so its uploaded font files load).

Every setting is also saved in the downloaded file's header (`@settings {…}`), so opening the file later brings the theme back. Opening a file made with an older ui.css version says so in the Update my ui.css tab: downloading it again gives the newest version with the same settings. The Components page's "Change it in Theme Builder first" opens a file here on the Colour step (`takeThemeToOpen`).

## Code

- `src/lib/ui-theme/builder.ts`: reading start files, readability, `darkerShade`, `toThemeInput`, the preview pages. Tested in `builder.test.ts`.
- `src/components/theme-builder/`: `useBuilder` (state, saving, Theme Studio import, the Color palette hand-off), `ThemeBuilder.tsx` (the title, the steps and the open step), `view.tsx` (what every step shares: the mode, the examples' stylesheet, the setting you touched last), `parts.tsx` (`Step`, `Cells`, `Cell`, `Choose`, `Strip`, `Rows`), `Example.tsx`, `OnAPage.tsx`, `points.ts` (which parts of the page a setting changes, for the outline that shows them) and the seven cards (`StartCard`, `ColourCard`, `ButtonsCard`, `TextCard`, `ShapeCard`, `MotionCard`, `ExportCard`, with `ComponentPicks` and `CheckPage` for the Export step). The look is in `theme-builder.css`.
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

"Your own font" in the Text step takes .woff2, .woff, .ttf or .otf files (up to 8, 5 MB each). `readFontFiles` (`src/lib/ui-theme/font-files.ts`) checks each file's first bytes, so a renamed file that isn't a font is refused, makes the file name safe for CSS, and reads the weight, italic and "variable" from the name (Satoshi-BoldItalic.woff2); the family comes from the first file and can be renamed. Weights can be corrected per file.

- **Settings** keep only names: `font: "custom"` and `customFont: { family, faces: [{ file, weight, style, variable }] }`, checked by `cleanCustomFont` (plain characters only; anything off falls back to the default font).
- **ui.css** gets one `@font-face` per file at the top level, loading `url("fonts/<file>")` relative to ui.css (`public/css/fonts`). The CSS name is `ui-<family>`, so an uploaded "Inter" never replaces a page's own Inter.
- **The files** stay in this browser (IndexedDB, keyed by theme id, removed with the theme). The builder's preview, the text sizes sample and the component library's previews load them from there; the preview CSS leaves the `@font-face` rules out.
- **Export** puts the files in the ZIP, in `css/fonts`, and lists them.
- **Opened elsewhere**: a ui.css that names an uploaded font, opened where its files aren't, keeps the settings; the Text step's own-font details say so and offers to add the same files again (names and weights are kept).
- Checked in a real Laravel app: `/css/fonts/…` loads, and the page's own font is unchanged.

## Smaller files

The Export step has two ways to make the file smaller. Both keep what a theme looks like.

- **Components.** `settings.leaveOut` is a list of component ids (the library's ids, listed in `src/lib/ui-theme/parts.ts`). Leaving one out takes its section out of ui.css and its colour variants (`ui-btn-success`, `ui-alert-warning` …). What a component is built from stays (`COMPONENT_USES`, plus `COMPONENT_STYLES` for classes it writes itself, like the table toolbar's buttons), so a left-out part that another one needs shows as ticked and "needed". The stat card's sparkline is optional, so it doesn't bring the charts back. With no chart left, the chart colours go too. ui.js follows the ticks: `scriptFor(leaveOut)` says whether any ui.js is needed and which modules (charts, tables on phones, data tables). Nothing needing it means no script step.
- **Minified.** One switch for both files: `ui.min.css` and `ui.min.js` instead of `ui.css` and `ui.js`. It is a preference, kept in this browser (`purpletab:export-minified`) and not in the theme, so the readable and the minified file hold the same settings. A minified ui.css keeps its first comment, so Theme Builder opens it again, with its component picks.

**Starting layout.** "Download app.blade.php" in the last part gives a layout file (`starterLayout` in `export-files.ts`): an anonymous Laravel component, used as `<x-layouts.app>`, with Bootstrap, the exported file name (`ui.css` or `ui.min.css`), `ui.js` only when something kept needs it, and the light and dark script only when dark mode uses `data-bs-theme`. It does not need any `x-ui` component.

The preview frames and the library always get every component (`previewCss` ignores `leaveOut`). The list is saved with the theme, and written into the file only when it isn't empty, so a theme with every component makes the same file as before. The sizes next to each tick are what that tick adds to the file you would download (minified or not).

See [UI_CSS.md](UI_CSS.md#smaller-files) for how the parts are found and tested.
