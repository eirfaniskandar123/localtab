import { useEffect, useState } from "react";
import { ALL } from "../list";

/** The open folder. One in the address, like #pdf, opens too. */
export function useFolder(first: string | null) {
  const [on, setOn] = useState(first);
  useEffect(() => {
    const read = () => {
      const id = location.hash.slice(1);
      if (ALL.some((f) => f.id === id)) setOn(id);
    };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);
  return [on, setOn] as const;
}
