"use client";

import { CircleAlert } from "lucide-react";
import { ThemeChoice } from "@/components/ui-library/ThemeBar";
import { UpdateBanner } from "@/components/ui-library/WhatsNew";
import { versionName } from "@/lib/ui-theme/versions";
import { Pick } from "./Pick";
import { useLib } from "./library";

/** Which look the examples have, and light or dark. It's the same for the whole page. */
export function LookChoice() {
  const lib = useLib();
  return (
    <div className="cx-bar" role="group" aria-label="How the examples look">
      <div className="cx-look">
        <ThemeChoice lib={lib} />
      </div>
      <Pick label="Light or dark examples" value={lib.mode} onPick={lib.setMode} options={[["light", "Light"], ["dark", "Dark"]]} />
    </div>
  );
}

/** HTML or Blade. Every piece of code on the page follows. */
export function CodeChoice({ label }: { label: string }) {
  const lib = useLib();
  return <Pick label={label} value={lib.lang} onPick={lib.setLang} options={[["html", "HTML"], ["blade", "Blade"]]} />;
}

/** What to know when your own ui.css is older than this component. */
export function Notes({ name, since }: { name: string; since: number }) {
  const lib = useLib();
  const old = lib.fileVersion !== null && lib.fileVersion < since;
  return (
    <div className="cx-notes">
      <UpdateBanner lib={lib} />
      {old && (
        <p>
          <CircleAlert aria-hidden="true" />
          Your ui.css ({versionName(lib.fileVersion!)}) is older than {versionName(since)}, which added the {name.toLowerCase()}. The previews show it with the updated file.
        </p>
      )}
    </div>
  );
}
