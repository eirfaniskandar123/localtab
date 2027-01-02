"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { PencilLine, X } from "lucide-react";
import { useRef, useState } from "react";
import { REPLY_ADDRESS, REQUEST_MAX, REQUEST_PATH, requestMail } from "@/lib/request";
import { CONTACT_EMAIL } from "@/lib/site";

/** What the line under the fields is saying. "mail" is the way out when sending fails: the person's own email app. */
type Said = "start" | "empty" | "email" | "sending" | "sent" | "limit" | "failed" | "mail";

/**
 * "Request a tool": a button, and a small form that opens above it. The form sends the request itself. `onWords` gets what
 * is being written while the form is open, and an empty text once it is sent or the form is closed.
 */
export function AskTool({ onWords, onOpen }: { onWords: (text: string) => void; onOpen: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [email, setEmail] = useState("");
  /** A box people can't see. Only programs that fill in forms write in it. */
  const [trap, setTrap] = useState("");
  const [said, setSaid] = useState<Said>("start");
  const [copied, setCopied] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const address = useRef<HTMLInputElement>(null);

  const turn = (on: boolean) => {
    setOpen(on);
    onOpen(on);
    // What isn't sent yet is still there next time.
    if (on && said !== "sending") setSaid("start");
    onWords(on ? text : "");
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (said === "sending") return;
    if (!text.trim()) {
      setSaid("empty");
      field.current?.focus();
      return;
    }
    if (email.trim() && !REPLY_ADDRESS.test(email.trim())) {
      setSaid("email");
      address.current?.focus();
      return;
    }
    setSaid("sending");
    const status = await fetch(REQUEST_PATH, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: text.trim(), email: email.trim(), trap }),
      signal: AbortSignal.timeout(15_000),
    }).then(
      (response) => response.status,
      () => 0,
    );
    if (status !== 200) return setSaid(status === 429 ? "limit" : "failed");
    setSaid("sent");
    setText("");
    onWords("");
  };
  const write = () => {
    setSaid("mail");
    setCopied("");
    window.location.href = requestMail(text);
  };
  const copy = () =>
    navigator.clipboard.writeText(text.trim()).then(
      () => setCopied("Copied."),
      () => setCopied("Copying didn't work. Select the text above and copy it."),
    );
  /** After a change to either field, an old message no longer fits. */
  const changed = () => setSaid((was) => (was === "sending" ? was : "start"));

  return (
    <Dialog.Root open={open} onOpenChange={turn} modal={false}>
      <div className="ask">
        <Dialog.Trigger className="ask-button">
          <PencilLine aria-hidden="true" />
          Request a tool
        </Dialog.Trigger>
        <Dialog.Content
          className="ask-pop"
          aria-describedby="ask-note"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            field.current?.focus({ preventScroll: true });
          }}
        >
          <Dialog.Title className="ask-tab">Tool request</Dialog.Title>
          <form onSubmit={send} noValidate>
            <label htmlFor="ask">What should it do?</label>
            <textarea
              ref={field}
              id="ask"
              rows={3}
              maxLength={REQUEST_MAX}
              value={text}
              placeholder="Make a shopping list from my recipes"
              aria-describedby="ask-note"
              aria-invalid={said === "empty" || undefined}
              onChange={(e) => {
                setText(e.target.value);
                changed();
                onWords(e.target.value);
              }}
            />
            <label htmlFor="ask-email" className="ask-second">
              Your email <span>optional, for a reply</span>
            </label>
            <input
              ref={address}
              id="ask-email"
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              aria-describedby="ask-note"
              aria-invalid={said === "email" || undefined}
              onChange={(e) => {
                setEmail(e.target.value);
                changed();
              }}
            />
            <input className="ask-trap" name="trap" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} />
            <div id="ask-note" className="ask-note" role="status">
              {said === "start" && "Your request goes straight to LocalTab."}
              {said === "empty" && "Write what the tool should do first."}
              {said === "email" && "Check the email address, or leave it empty."}
              {said === "sending" && "Sending your request."}
              {said === "sent" && "Sent. Thank you for the idea."}
              {said === "limit" && "You sent a few in the last minute. Wait a minute, then try again."}
              {said === "failed" && (
                <>
                  It didn&apos;t send. Your text is still here. Try again, or{" "}
                  <button type="button" onClick={write}>
                    write an email
                  </button>{" "}
                  instead.
                </>
              )}
              {said === "mail" && (
                <>
                  Your email app opens with the request. Press Send there. If nothing opened,{" "}
                  <button type="button" onClick={copy}>
                    copy the text
                  </button>{" "}
                  and email it to <span className="whitespace-nowrap">{CONTACT_EMAIL}.</span> {copied}
                </>
              )}
            </div>
            <button type="submit" className="ask-send" aria-disabled={said === "sending" || undefined}>
              {said === "sending" ? "Sending…" : "Send request"}
            </button>
          </form>
          <Dialog.Close className="ask-close" aria-label="Close">
            <X aria-hidden="true" />
          </Dialog.Close>
        </Dialog.Content>
      </div>
    </Dialog.Root>
  );
}
