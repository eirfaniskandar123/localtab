import { describe, expect, test } from "vitest";
import { cleanPrefix, envLines, envName, makeToken, makeTokens, tokenBits, type TokenOptions } from "./token";

const o: TokenOptions = { format: "letters", size: 32, urlSafe: false, prefix: "", count: 1 };
/** The bytes 0, 1, 2… so the text can be checked. */
const counting = (n: number) => Uint8Array.from({ length: n }, (_, i) => i);
const all255 = (n: number) => new Uint8Array(n).fill(255);

describe("tokens", () => {
  test("letters and numbers are as long as asked", () => {
    expect(makeToken(o)).toMatch(/^[A-Za-z0-9]{32}$/);
    expect(makeToken({ ...o, size: 12 })).toHaveLength(12);
  });

  test("hex is counted in bytes, two characters each", () => {
    expect(makeToken({ ...o, format: "hex", size: 4 }, counting)).toBe("00010203");
    expect(makeToken({ ...o, format: "hex", size: 32 })).toMatch(/^[0-9a-f]{64}$/);
  });

  test("Base64 is whole, with its padding", () => {
    expect(makeToken({ ...o, format: "base64", size: 4 }, all255)).toBe("/////w==");
    expect(makeToken({ ...o, format: "base64", size: 32 })).toHaveLength(44);
  });

  test("URL-safe Base64 has no +, / or =", () => {
    expect(makeToken({ ...o, format: "base64", size: 4, urlSafe: true }, all255)).toBe("_____w");
    expect(makeToken({ ...o, format: "base64", size: 32, urlSafe: true })).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  test("the starting word goes in front, without spaces, quotes or line breaks", () => {
    expect(cleanPrefix(" my app_\n\"=#")).toBe("myapp_");
    expect(cleanPrefix("x".repeat(40))).toHaveLength(20);
    expect(makeToken({ ...o, format: "hex", size: 2, prefix: "tk _" }, counting)).toBe("tk_0001");
  });

  test("each token of a batch is its own", () => {
    const many = makeTokens({ ...o, count: 20 });
    expect(new Set(many).size).toBe(20);
  });

  test("strength counts the random part only", () => {
    expect(Math.round(tokenBits(o))).toBe(191);
    expect(tokenBits({ ...o, format: "hex", size: 32, prefix: "long-prefix" })).toBe(256);
    expect(tokenBits({ ...o, format: "base64", size: 16 })).toBe(128);
  });

  test(".env names are ones a program can read", () => {
    expect(envName("api key")).toBe("API_KEY");
    expect(envName("2nd-secret")).toBe("_2ND_SECRET");
    expect(envName("  ")).toBe("SECRET_KEY");
  });

  test(".env lines give every token its own name", () => {
    expect(envLines(["aa"], "TOKEN")).toBe("TOKEN=aa");
    expect(envLines(["aa", "bb"], "TOKEN")).toBe("TOKEN_1=aa\nTOKEN_2=bb");
  });
});
