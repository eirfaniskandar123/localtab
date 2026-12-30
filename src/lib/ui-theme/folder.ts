/**
 * The folder people keep the Blade components in, under resources/views/components. Laravel makes it part of
 * the tag: ui/button.blade.php is <x-ui.button>. The library is written with "ui"; everything that is shown,
 * copied or zipped goes through `inFolder`, so it fits the folder people have.
 */
export const DEFAULT_FOLDER = "ui";
export const FOLDER_KEY = "localtab:component-folder";

/** A folder name Laravel can use in a tag, like "ui", "shop" or "admin/ui". Nothing means straight in components. */
export function cleanFolder(v: string): string {
  return v
    .toLowerCase()
    .replace(/\\/g, "/")
    .replace(/^.*resources\/views\/components(\/|$)/, "")
    .replace(/[\s.]+/g, "-")
    .replace(/[^a-z0-9/_-]/g, "")
    .replace(/\/{2,}/g, "/")
    .replace(/^[/-]+|[/-]+$/g, "")
    .slice(0, 40);
}

/** Where a component's file goes, from the top of the project. */
export const folderPath = (folder: string) => `resources/views/components${folder && `/${folder}`}`;

/** The library's code, for the folder someone keeps the components in. Only for code as the library has it: not twice. */
export function inFolder(code: string, folder: string): string {
  if (folder === DEFAULT_FOLDER) return code;
  const tag = folder && `${folder.replace(/\//g, ".")}.`;
  return code.replace(/\bx-ui\.(?=[a-z*])/g, `x-${tag}`).replace(/\bviews\/components\/ui(?=\/|\b)/g, `views/components${folder && `/${folder}`}`);
}
