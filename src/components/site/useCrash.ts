"use client";

import { useEffect, useState } from "react";
import { crashOf, reloadOnce } from "@/lib/stale-build";

/**
 * For the two error screens. After a release the page loads itself again, once. Without internet it waits, and loads again
 * when the connection is back. The page has already crashed, so there is no work left in it to lose.
 */
export function useCrash(error: Error) {
  const [why] = useState(() => crashOf(error));
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    if (why === "offline") {
      const back = () => {
        setReloading(true);
        location.reload();
      };
      if (navigator.onLine) return back();
      window.addEventListener("online", back);
      return () => window.removeEventListener("online", back);
    }
    if (why === "stale" && reloadOnce()) setReloading(true);
    else console.error(error);
  }, [error, why]);

  return { why, reloading };
}
