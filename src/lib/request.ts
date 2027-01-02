import { mailtoLink } from "@/lib/links/make";
import { CONTACT_EMAIL } from "@/lib/site";

/** Longer letters don't fit in a link on every computer. */
export const REQUEST_MAX = 1000;
export const REQUEST_SUBJECT = "Tool request";
/** Where the form sends a request. The one address the Worker answers itself (worker/index.ts). */
export const REQUEST_PATH = "/api/request";
/** What a reply address has to look like. Nothing with spaces or line breaks gets into an email header. */
export const REPLY_ADDRESS = /^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]+$/;

/** The email that asks for a tool, ready to send from the person's own email app: the way when sending doesn't work. */
export const requestMail = (text: string) => mailtoLink({ to: CONTACT_EMAIL, subject: REQUEST_SUBJECT, body: text.trim().slice(0, REQUEST_MAX) });
