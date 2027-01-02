import { randomBelow } from "./password";

export type TokenFormat = "letters" | "hex" | "base64";

export interface TokenOptions {
  format: TokenFormat;
  /** Characters for letters and numbers, random bytes for hex and Base64. */
  size: number;
  urlSafe: boolean;
  prefix: string;
  count: number;
}

/** The sizes each format offers. `start` is what the page opens with. */
export const SIZES: Record<TokenFormat, { min: number; max: number; start: number }> = {
  letters: { min: 8, max: 128, start: 32 },
  hex: { min: 8, max: 64, start: 32 },
  base64: { min: 8, max: 64, start: 32 },
};

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const secure = (n: number) => crypto.getRandomValues(new Uint8Array(n));

/** Spaces, quotes and the like would break a line of a .env file, so the starting word can't have them. */
export const cleanPrefix = (s: string) => s.replace(/[\s"'`\\=#$]/g, "").slice(0, 20);

/** One token. `bytes` is only for tests: it stands in for the browser's secure random bytes. */
export function makeToken(o: TokenOptions, bytes: (n: number) => Uint8Array = secure): string {
  let body: string;
  if (o.format === "letters") body = Array.from({ length: o.size }, () => LETTERS[randomBelow(LETTERS.length)]).join("");
  else if (o.format === "hex") body = Array.from(bytes(o.size), (b) => b.toString(16).padStart(2, "0")).join("");
  else {
    body = btoa(String.fromCharCode(...bytes(o.size)));
    if (o.urlSafe) body = body.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  return cleanPrefix(o.prefix) + body;
}

export const makeTokens = (o: TokenOptions) => Array.from({ length: o.count }, () => makeToken(o));

/** Bits of randomness. The starting word is no secret, so it adds nothing. */
export const tokenBits = (o: TokenOptions) => o.size * (o.format === "letters" ? Math.log2(LETTERS.length) : 8);

export function envName(s: string): string {
  const name = s.trim().toUpperCase().replace(/[^A-Z0-9_]+/g, "_");
  return name ? name.replace(/^(?=\d)/, "_") : "SECRET_KEY";
}

export const envLines = (tokens: string[], name: string) => tokens.map((t, i) => `${envName(name)}${tokens.length > 1 ? `_${i + 1}` : ""}=${t}`).join("\n");
