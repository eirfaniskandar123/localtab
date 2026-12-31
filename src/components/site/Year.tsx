"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/**
 * The year in the footer. A page is made once and read much later, maybe in another year. It has to start with the text it was
 * made with, or React throws the page away and draws it again. So it starts with a fixed year, and takes the visitor's own then.
 */
export const Year = () => useSyncExternalStore(never, () => new Date().getFullYear(), () => 2027);
