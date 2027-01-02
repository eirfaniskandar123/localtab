import { REPLY_ADDRESS, REQUEST_MAX, REQUEST_SUBJECT } from "./request";

/** Any address on localtab.cc can send, because Email Routing is on for the domain. No mailbox is needed. */
export const REQUEST_FROM = "requests@localtab.cc";
/** Far more than the form can produce, even in letters that take four bytes each. */
const BODY_MAX = 10_000;

export interface RequestEnv {
  /** The `send_email` binding. */
  EMAIL?: { send(message: { from: string; to: string; subject: string; text: string; replyTo?: string }): Promise<unknown> };
  /** A secret: the verified address that requests go to. It is never in the code or the settings file. */
  REQUEST_TO?: string;
  /** The rate limiting binding. */
  REQUEST_LIMIT?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

const reply = (status: number, body: object, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });
const refuse = (status: number, error: string) => reply(status, { error });

/** Takes a tool request from the site's own form and emails it. What was written is never logged or stored. */
export async function handleRequest(request: Request, env: RequestEnv): Promise<Response> {
  if (request.method !== "POST") return reply(405, { error: "method" }, { allow: "POST" });
  const site = new URL(request.url).origin;
  if (request.headers.get("origin") !== site) return refuse(403, "origin");
  if (!request.headers.get("content-type")?.startsWith("application/json")) return refuse(415, "type");
  if (Number(request.headers.get("content-length")) > BODY_MAX) return refuse(413, "big");
  const raw = await request.text();
  if (raw.length > BODY_MAX) return refuse(413, "big");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return refuse(400, "bad");
  }
  if (!body || typeof body !== "object") return refuse(400, "bad");
  const { text, email, trap } = body as Record<string, unknown>;
  // The box that people can't see. Whatever fills it in is told all went well.
  if (trap) return reply(200, { ok: true });
  const words = typeof text === "string" ? text.trim().slice(0, REQUEST_MAX) : "";
  if (!words) return refuse(400, "empty");
  const back = typeof email === "string" ? email.trim() : "";
  if (back && (back.length > 254 || !REPLY_ADDRESS.test(back))) return refuse(400, "email");
  if (!env.EMAIL || !env.REQUEST_TO) return refuse(503, "off");
  if (env.REQUEST_LIMIT && !(await env.REQUEST_LIMIT.limit({ key: request.headers.get("cf-connecting-ip") ?? "unknown" })).success) return refuse(429, "limit");
  try {
    await env.EMAIL.send({
      from: REQUEST_FROM,
      to: env.REQUEST_TO,
      subject: REQUEST_SUBJECT,
      text: `${words}\n\n${back ? `Reply to ${back}\n` : ""}Sent from ${site}`,
      ...(back && { replyTo: back }),
    });
  } catch (e) {
    console.error(`Tool request email failed: ${(e as { code?: string }).code ?? "unknown"}`);
    return refuse(502, "send");
  }
  return reply(200, { ok: true });
}
