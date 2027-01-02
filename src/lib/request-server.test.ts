import { describe, expect, it, vi } from "vitest";
import { REQUEST_MAX, REQUEST_PATH } from "./request";
import { handleRequest, REQUEST_FROM, type RequestEnv } from "./request-server";

const SITE = "https://localtab.cc";
const ask = (body: unknown, { origin = SITE, type = "application/json", method = "POST", raw }: { origin?: string | null; type?: string; method?: string; raw?: string } = {}) =>
  new Request(`${SITE}${REQUEST_PATH}`, {
    method,
    headers: { ...(origin ? { origin } : {}), "content-type": type, "cf-connecting-ip": "203.0.113.7" },
    body: method === "GET" ? undefined : (raw ?? JSON.stringify(body)),
  });
const setup = (more: Partial<RequestEnv> = {}) => {
  const send = vi.fn<(message: Record<string, unknown>) => Promise<unknown>>().mockResolvedValue({});
  const limit = vi.fn().mockResolvedValue({ success: true });
  const env: RequestEnv = { EMAIL: { send }, REQUEST_TO: "owner@example.com", REQUEST_LIMIT: { limit }, ...more };
  return { env, send, limit };
};
const answer = async (response: Response) => [response.status, await response.json()];

describe("handleRequest", () => {
  it("emails the words to the address kept in the secret", async () => {
    const { env, send, limit } = setup();
    expect(await answer(await handleRequest(ask({ text: "  A gas meter reader\nfrom a photo  " }), env))).toEqual([200, { ok: true }]);
    expect(send).toHaveBeenCalledExactlyOnceWith({
      from: REQUEST_FROM,
      to: "owner@example.com",
      subject: "Tool request",
      text: `A gas meter reader\nfrom a photo\n\nSent from ${SITE}`,
    });
    expect(limit).toHaveBeenCalledExactlyOnceWith({ key: "203.0.113.7" });
  });

  it("puts a reply address in Reply-To and in the text", async () => {
    const { env, send } = setup();
    await handleRequest(ask({ text: "Blur faces", email: " person@example.org " }), env);
    expect(send.mock.calls[0][0]).toMatchObject({ replyTo: "person@example.org", text: `Blur faces\n\nReply to person@example.org\nSent from ${SITE}` });
  });

  it("keeps only as many characters as the form allows", async () => {
    const { env, send } = setup();
    await handleRequest(ask({ text: "a".repeat(REQUEST_MAX + 500) }), env);
    expect(String(send.mock.calls[0][0].text).split("\n")[0]).toHaveLength(REQUEST_MAX);
  });

  it("sends nothing when the hidden box is filled in, and doesn't say so", async () => {
    const { env, send } = setup();
    expect(await answer(await handleRequest(ask({ text: "Buy now", trap: "http://spam.example" }), env))).toEqual([200, { ok: true }]);
    expect(send).not.toHaveBeenCalled();
  });

  it.each([
    ["another site", ask({ text: "x" }, { origin: "https://elsewhere.example" }), 403, "origin"],
    ["no origin", ask({ text: "x" }, { origin: null }), 403, "origin"],
    ["a plain form post", ask(null, { type: "application/x-www-form-urlencoded", raw: "text=x" }), 415, "type"],
    ["broken JSON", ask(null, { raw: "{" }), 400, "bad"],
    ["JSON that isn't an object", ask("hello"), 400, "bad"],
    ["no words", ask({ text: "   " }), 400, "empty"],
    ["a reply address that isn't one", ask({ text: "x", email: "not an address" }), 400, "email"],
    ["a reply address with a second line", ask({ text: "x", email: "a@b.cc\r\nBcc: c@d.ee" }), 400, "email"],
    ["a very large body", ask({ text: "x".repeat(20_000) }), 413, "big"],
  ])("refuses %s", async (_, request, status, error) => {
    const { env, send } = setup();
    expect(await answer(await handleRequest(request, env))).toEqual([status, { error }]);
    expect(send).not.toHaveBeenCalled();
  });

  it("only takes POST", async () => {
    const response = await handleRequest(ask(null, { method: "GET" }), setup().env);
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST");
  });

  it("stops someone who sends too often", async () => {
    const { env, send } = setup({ REQUEST_LIMIT: { limit: async () => ({ success: false }) } });
    expect(await answer(await handleRequest(ask({ text: "x" }), env))).toEqual([429, { error: "limit" }]);
    expect(send).not.toHaveBeenCalled();
  });

  it("says it's off when the address or the mail binding is missing", async () => {
    for (const missing of [{ REQUEST_TO: undefined }, { EMAIL: undefined }])
      expect(await answer(await handleRequest(ask({ text: "x" }), setup(missing).env))).toEqual([503, { error: "off" }]);
  });

  it("reports a failed send without logging the words or the addresses", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { env } = setup({ EMAIL: { send: async () => Promise.reject(Object.assign(new Error("owner@example.com refused my words"), { code: "E_DELIVERY_FAILED" })) } });
    expect(await answer(await handleRequest(ask({ text: "my words", email: "p@example.org" }), env))).toEqual([502, { error: "send" }]);
    expect(log.mock.calls.flat().join(" ")).toBe("Tool request email failed: E_DELIVERY_FAILED");
    log.mockRestore();
  });

  it("never lets an answer be cached", async () => {
    const response = await handleRequest(ask({ text: "x" }), setup().env);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });
});
