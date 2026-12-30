import type { UtilityGroup } from "./settings";

/** One page of the Utilities docs, at /components/utilities/{slug}. */
export interface UtilityPage {
  slug: string;
  title: string;
  /** The section id it had when all the utilities were on one page (/components/utilities#shape). */
  old: string;
  /** The Theme Builder group that can leave these out of a ui.css. */
  group?: UtilityGroup;
  /** The ui.css version it came with. */
  since: number;
  /** One line for the overview and the sidebar search. */
  lede: string;
  /** A few classes to show what it looks like. */
  sample: string;
  metaTitle: string;
  description: string;
}

export const UTILITY_PAGES: UtilityPage[] = [
  {
    slug: "colours",
    title: "Colours",
    old: "colours",
    group: "colors",
    since: 2,
    lede: "Background, text and border colours in every shade from 50 to 950, your own colours included.",
    sample: "ui-bg-indigo-500 · ui-text-rose-700",
    metaTitle: "Colour utilities for Bootstrap: every shade, your own colours too",
    description: "ui-bg-, ui-text- and ui-border- classes for Bootstrap in every shade from 50 to 950. They read your theme, your own colours included.",
  },
  {
    slug: "text",
    title: "Text",
    old: "text",
    group: "text",
    since: 2,
    lede: "A text size scale and font weights, letter spacing, line height and text cut to a number of lines.",
    sample: "ui-text-xl · ui-font-semibold",
    metaTitle: "Text size and weight utilities for Bootstrap",
    description: "ui-text-xs to ui-text-5xl and ui-font-normal to ui-font-bold for Bootstrap, measured from your theme's base size.",
  },
  {
    slug: "corners-and-shadows",
    title: "Corners and shadows",
    old: "shape",
    group: "shape",
    since: 2,
    lede: "Rounded corners, one side at a time too, shadows and borders, with your theme's own values.",
    sample: "ui-rounded-2xl · ui-shadow-lg",
    metaTitle: "Corner, shadow and border utilities for Bootstrap",
    description: "ui-rounded-, ui-shadow- and ui-border classes for Bootstrap, with your theme's own corner and shadow sizes.",
  },
  {
    slug: "screen-sizes",
    title: "Screen sizes",
    old: "screens",
    group: "screens",
    since: 2,
    lede: "Put sm: to xxl: in front and a class only applies from that width up.",
    sample: "md:ui-text-2xl · lg:ui-shadow-lg",
    metaTitle: "Responsive utilities for Bootstrap: md:ui-text-2xl",
    description: "sm: to xxl: versions of the ui.css utilities for Bootstrap: md:ui-text-2xl, lg:ui-shadow-lg, md:ui-btn-lg. They use your theme's screen sizes.",
  },
  {
    slug: "hover-and-focus",
    title: "Hover and focus",
    old: "states",
    group: "states",
    since: 2,
    lede: "Every colour class with hover: and focus: in front.",
    sample: "hover:ui-bg-primary-600",
    metaTitle: "Hover and focus utilities for Bootstrap",
    description: "hover: and focus: versions of every ui.css colour class for Bootstrap: hover:ui-bg-primary-600, focus:ui-border-success-500.",
  },
  {
    slug: "gradients",
    title: "Gradients",
    old: "gradients",
    since: 4,
    lede: "Your theme gradient in one class, and building blocks for any other gradient.",
    sample: "ui-bg-gradient · ui-from-primary",
    metaTitle: "Gradient utilities for Bootstrap: ui-bg-gradient, ui-from-, ui-to-",
    description: "Your theme gradient in one class (ui-bg-gradient, ui-text-gradient), and linear, radial and conic gradients with ui-from-, ui-via- and ui-to- for Bootstrap.",
  },
  {
    slug: "motion",
    title: "Motion",
    old: "motion",
    group: "motion",
    since: 17,
    lede: "Transitions, ready-made animations, and classes that move, turn and size things up on hover.",
    sample: "ui-transition · hover:ui-scale-105",
    metaTitle: "Transition and animation utilities for Bootstrap",
    description: "ui-transition, ui-animate-pulse, hover:ui-scale-105 and group-hover: classes for Bootstrap. They stay still for people who ask for less motion.",
  },
  {
    slug: "grid-and-space",
    title: "Grid, space and size",
    old: "layout",
    group: "layout",
    since: 17,
    lede: "Columns, the space sizes Bootstrap leaves out, widths and heights, each with sm: to xxl: versions.",
    sample: "md:ui-grid-cols-3 · ui-py-20",
    metaTitle: "Grid, spacing and size utilities for Bootstrap",
    description: "ui-grid-cols-3, ui-py-20, ui-size-10 and ui-max-w-2xl for Bootstrap, with md: and lg: versions, picture shapes and swipeable rows.",
  },
  {
    slug: "effects",
    title: "Opacity, rings and blur",
    old: "effects",
    group: "effects",
    since: 17,
    lede: "See-through parts, rings in your theme's colours, blur and grey pictures, with hover versions.",
    sample: "ui-ring-2 · ui-backdrop-blur",
    metaTitle: "Opacity, ring and blur utilities for Bootstrap",
    description: "ui-opacity-50, ui-ring-2, ui-backdrop-blur and ui-grayscale for Bootstrap, with hover: and group-hover: versions.",
  },
];

export const utilityHref = (slug: string) => `/components/utilities/${slug}`;

/** The page an old one-page link (/components/utilities#shape) means. */
export const utilityFromOldId = (id: string) => UTILITY_PAGES.find((p) => p.old === id);
