/**
 * Tools with the folder page (ToolFolder.tsx), with the homepage's bar and footer: all but Bootstrap+, which has its own pages.
 * Kept small and apart, because every page loads it (NotHome.tsx).
 */

/** They start with a file: the folder takes it. */
export const FILE_TOOLS =
  "add-border add-page-numbers add-watermark adjust-quality audio-converter batch-rename color-palette compress-image compress-pdf compress-video convert-to-jpg convert-to-png convert-to-webp crop-image csv-to-json csv-to-sql encrypt-file extract-audio file-hash gif-maker heic-to-jpg image-splitter image-to-base64 image-to-pdf merge-pdf pdf-to-jpg pdf-to-text photo-filters pictures-from-word protect-pdf remove-metadata resize-image rotate-image save-a-frame social-media-sizes split-pdf svg-optimizer svg-to-png trim-video upscale-image video-speed video-to-gif voice-cleanup watermark-pdf what-is-this-file word-to-text zip-files".split(
    " ",
  );

/** You type or pick, and the answer is in the folder: the part of the tool with data-answer (tool-answer.css). */
export const TYPING_TOOLS =
  "bibtex-ris-converter calendar-event caption-helper case-converter citation-generator color-blindness-check contrast-checker css-effects csv-to-table email-sms-link encode-decode fancy-text gradient-generator json-formatter json-to-typescript jwt-decoder link-cleaner link-extractor lorem-ipsum password-generator pattern-generator qr-code-generator random-groups regex-tester sample-size-calculator shadow-generator statistics-calculator text-cleaner text-compare time-converter token-generator type-scale utm-builder uuid-hash-generator whatsapp-link word-counter".split(
    " ",
  );

/** You work on one picture, page or table, with the settings beside it. The title is on top (tool-work.css). Most start with a file. */
export const WORK_TOOLS =
  "annotate-screenshot blur-image carousel-maker charts-from-csv clean-up-sheet clean-word collage combine-excel compare-sheets compare-word crop-pdf csv-studio docs-builder duplicate-finder equation-editor excel-to-pdf feed-planner flowchart-maker image-compare journal-figure json-studio link-preview-image logo-on-video markdown-editor merge-word mock-data organize-pdf pdf-to-excel pdf-to-word pixel-profile-maker redact-pdf remove-background remove-personal-details safe-zones screen-recorder screenshot-mockups sign-pdf split-sheet subtitles text-from-picture text-on-image thumbnail-maker vertical-video word-to-pdf".split(
    " ",
  );

/** Several steps, one after another. The title is on top and the steps are at the left (tool-steps.css). */
export const STEP_TOOLS = ["match-data", "icon-refactor"];

export const FOLDER_TOOLS = [...FILE_TOOLS, ...TYPING_TOOLS, ...WORK_TOOLS, ...STEP_TOOLS];
