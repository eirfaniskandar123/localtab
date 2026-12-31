"use client";

import { WhatsNewCard } from "@/components/ui-library/WhatsNew";
import { useLib } from "./library";

/** What the newest version added, and whether your ui.css has it. It can be hidden until the next version. */
export const News = () => <WhatsNewCard lib={useLib()} />;
