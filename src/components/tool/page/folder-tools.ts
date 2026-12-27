/**
 * Tools whose page is a folder (ToolFolder.tsx), with the homepage's bar and footer. The others still have the sidebar.
 * Kept small and apart, because every page loads it (NotHome.tsx).
 */
export const FOLDER_TOOLS =
  "add-border add-page-numbers add-watermark adjust-quality audio-converter batch-rename color-palette compress-image compress-pdf compress-video convert-to-jpg convert-to-png convert-to-webp crop-image encrypt-file extract-audio file-hash gif-maker heic-to-jpg image-splitter image-to-base64 image-to-pdf merge-pdf pdf-to-jpg pdf-to-text photo-filters protect-pdf remove-metadata resize-image rotate-image save-a-frame social-media-sizes split-pdf svg-optimizer svg-to-png trim-video upscale-image video-speed video-to-gif voice-cleanup watermark-pdf what-is-this-file zip-files".split(
    " ",
  );
