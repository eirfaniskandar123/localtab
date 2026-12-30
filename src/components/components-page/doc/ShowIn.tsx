"use client";

import { CircleAlert } from "lucide-react";
import { ThemeChoice } from "@/components/ui-library/ThemeBar";
import { UpdateBanner } from "@/components/ui-library/WhatsNew";
import { versionName } from "@/lib/ui-theme/versions";
import { Pick } from "./Pick";
import { useLib } from "./library";

/** The line above the examples: which look they have, light or dark, and which code. It stays at the top. */
export function ShowIn({ name, since }: { name: string; since: number }) {
  const lib = useLib();
  const old = lib.fileVersion !== null && lib.fileVersion < since;
  return (
    <>
      <div className="cx-bar" role="group" aria-label="How the examples look and which code they show">
        <div className="cx-look">
          <ThemeChoice lib={lib} />
        </div>
        <Pick label="Light or dark examples" value={lib.mode} onPick={lib.setMode} options={[["light", "Light"], ["dark", "Dark"]]} />
        <Pick label="Code to show" value={lib.lang} onPick={lib.setLang} options={[["html", "HTML"], ["blade", "Blade"]]} />
      </div>
      <div className="cx-notes">
        <UpdateBanner lib={lib} />
        {old && (
          <p>
            <CircleAlert aria-hidden="true" />
            Your ui.css ({versionName(lib.fileVersion!)}) is older than {versionName(since)}, which added the {name.toLowerCase()}. The previews show it with the updated file.
          </p>
        )}
      </div>
    </>
  );
}
