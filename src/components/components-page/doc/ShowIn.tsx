"use client";

import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { ModeSwitch } from "@/components/ui/icon-switch";
import { ThemeChoice } from "@/components/ui-library/ThemeBar";
import { UpdateBanner } from "@/components/ui-library/WhatsNew";
import { versionName } from "@/lib/ui-theme/versions";
import { Pick } from "./Pick";
import { useLib } from "./library";

/** Which look the examples have, and light or dark. It's the same for the whole page. */
export function LookChoice({ children }: { /** More about how the example is shown, like its width. */ children?: ReactNode }) {
  const lib = useLib();
  return (
    <div className="cx-bar" role="group" aria-label="How the examples look">
      <div className="cx-look">
        <ThemeChoice lib={lib} />
      </div>
      {children}
      <ModeSwitch value={lib.mode} onPick={lib.setMode} />
    </div>
  );
}

/** HTML or Blade. Every piece of code on the page follows. */
export function CodeChoice({ label }: { label: string }) {
  const lib = useLib();
  return <Pick label={label} value={lib.lang} onPick={lib.setLang} options={[["html", "HTML"], ["blade", "Blade"]]} />;
}

/** What to know when your own ui.css is older than this component. */
export function Notes({ name, what = `the ${name.toLowerCase()}`, since }: { name: string; /** What that version added, when it isn't one component. */ what?: string; since: number }) {
  const lib = useLib();
  const old = lib.fileVersion !== null && lib.fileVersion < since;
  return (
    <div className="cx-notes">
      <UpdateBanner lib={lib} />
      {old && (
        <p>
          <CircleAlert aria-hidden="true" />
          Your ui.css ({versionName(lib.fileVersion!)}) is older than {versionName(since)}, which added {what}. The previews show it with the updated file.
        </p>
      )}
    </div>
  );
}
