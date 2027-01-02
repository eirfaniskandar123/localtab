"use client";

import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { CopyButton } from "@/components/ui-library/Code";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { cleanPrefix, envLines, envName, makeTokens, SIZES, tokenBits, type TokenFormat, type TokenOptions } from "@/lib/text/token";
import { Card, CopyMain, Field, Note, Toggle } from "../creator/parts";
import { Counter } from "./Counter";

const ABOUT: Record<TokenFormat, string> = {
  letters: "A to Z, a to z and 0 to 9. Safe to paste anywhere.",
  hex: "0 to 9 and a to f. Two characters for each byte.",
  base64: "Shorter than hex for the same strength.",
};

export function TokenGenerator() {
  const [o, setO] = useState<TokenOptions>({ format: "letters", size: SIZES.letters.start, urlSafe: true, prefix: "", count: 1 });
  const [env, setEnv] = useState(false);
  const [name, setName] = useState("SECRET_KEY");
  const [tokens, setTokens] = useState<string[]>([]);
  const make = useCallback(() => setTokens(makeTokens(o)), [o]);
  // Made in the browser only, after the page loads, so no token is ever in the page's HTML.
  useEffect(make, [make]);

  const set = (change: Partial<TokenOptions>) => setO((was) => ({ ...was, ...change }));
  const { min, max } = SIZES[o.format];
  const unit = o.format === "letters" ? "characters" : "bytes";
  const length = tokens[0] ? tokens[0].length - o.prefix.length : 0;
  const lines = env ? envLines(tokens, name).split("\n") : tokens;
  const title = o.count === 1 ? "Your token" : "Your tokens";

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <Card label="Token settings">
        <Field label="Format" hint={ABOUT[o.format]}>
          <Segmented
            label="Format"
            value={o.format}
            onChange={(format: TokenFormat) => set({ format, size: SIZES[format].start })}
            options={[
              { value: "letters", label: "Letters" },
              { value: "hex", label: "Hex" },
              { value: "base64", label: "Base64" },
            ]}
          />
        </Field>
        <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
          <Field id="tk-size" label="Length" note={`${min} to ${max} ${unit}`} hint={o.format === "letters" ? undefined : `${length} characters long.`}>
            <Counter id="tk-size" label="Length" value={o.size} onChange={(size) => set({ size })} min={min} max={max} />
          </Field>
          <Field id="tk-count" label="How many" note="up to 100">
            <Counter id="tk-count" label="How many" value={o.count} onChange={(count) => set({ count })} min={1} max={100} />
          </Field>
        </div>
        {o.format === "base64" && <Toggle id="tk-url" label="Safe for links" hint="No +, / or = signs. Often called URL-safe Base64." checked={o.urlSafe} onChange={(urlSafe) => set({ urlSafe })} />}
        <Field id="tk-prefix" label="Starting word" note="optional" hint="Such as tk_, to tell your keys apart. It adds no strength.">
          <Input id="tk-prefix" value={o.prefix} maxLength={20} spellCheck={false} autoComplete="off" placeholder="tk_" onChange={(e) => set({ prefix: cleanPrefix(e.target.value) })} />
        </Field>
        <Toggle id="tk-env" label="As lines for a .env file" checked={env} onChange={setEnv} />
        {env && (
          <Field id="tk-name" label="Name" hint={`Written as ${envName(name)}.`}>
            <Input id="tk-name" value={name} maxLength={60} spellCheck={false} autoComplete="off" onChange={(e) => setName(e.target.value)} />
          </Field>
        )}
      </Card>
      <Card label={title} answer={title}>
        <ol aria-label={title} className="flex max-h-[26rem] flex-col overflow-auto rounded-xl border border-border">
          {lines.map((line, i) => (
            <li key={i} className="flex items-center justify-between gap-3 border-b border-border px-3.5 py-2 last:border-b-0">
              <code className="min-w-0 font-mono text-[14px] wrap-anywhere">{line}</code>
              <CopyButton text={line} label="Copy" />
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-2">
          <CopyMain text={lines.join("\n")} label={lines.length === 1 ? "Copy" : "Copy all"} done={lines.length === 1 ? "Copied" : `Copied ${lines.length}`} />
          <Button variant="outline" size="lg" onClick={make}>
            <RefreshCw aria-hidden="true" />
            {o.count === 1 ? "Make a new one" : "Make new ones"}
          </Button>
        </div>
        <Note>
          {Math.round(tokenBits(o))} bits of randomness, from your browser&rsquo;s secure random numbers. Nothing is saved or sent anywhere.
        </Note>
      </Card>
    </div>
  );
}
