import { rich } from "@/components/rich-text";
import { GUIDES, type GuidePart } from "@/tools/guides";

/** The address of a part on its page. */
export const partId = (h: string) => h.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function Part({ part, under }: { part: GuidePart; under?: boolean }) {
  const { h, p, table, list, code, after } = part;
  const H = under ? "h3" : "h2";
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <H id={under ? partId(h) : undefined} className="text-xl font-semibold">
        {h}
      </H>
      {p?.map((t) => (
        <p key={t} className="max-w-prose text-sm leading-relaxed text-muted-foreground">
          {rich(t)}
        </p>
      ))}
      {table && (
        <div className="max-w-3xl overflow-x-auto rounded-xl border border-border bg-card" role="region" aria-label={h} tabIndex={0} data-wrap={table.wrap || undefined}>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                {table.head.map((c) => (
                  <th key={c} scope="col" className="px-4 py-2.5 font-semibold">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r) => (
                <tr key={r[0]} className="border-b border-border last:border-b-0">
                  {r.map((c, i) =>
                    i === 0 ? (
                      <th key={i} scope="row" className={`px-4 py-2.5 align-top font-medium ${table.mono ? "font-mono text-[13px]" : ""}`}>
                        {table.mono ? c : rich(c)}
                      </th>
                    ) : (
                      <td key={i} className="px-4 py-2.5 align-top tabular-nums text-muted-foreground">
                        {rich(c)}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {list && (
        <ul className="flex max-w-prose list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
          {list.map((t) => (
            <li key={t}>{rich(t)}</li>
          ))}
        </ul>
      )}
      {code && (
        <pre className="max-w-3xl overflow-x-auto rounded-xl border border-border bg-muted p-4 font-mono text-[13px] leading-relaxed" role="region" aria-label={h} tabIndex={0}>
          <code>{code}</code>
        </pre>
      )}
      {after && <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">{rich(after)}</p>}
    </section>
  );
}

/** The longer guide under a tool: measured results, worked examples and limits. Nothing when the tool has none. */
export function ToolGuide({ slug, under }: { slug: string; under?: boolean }) {
  const parts = GUIDES[slug];
  return parts ? <GuideParts parts={parts} under={under} /> : null;
}

/** With `under`, the parts stand under a heading of their own, and each has an address. */
export function GuideParts({ parts, under }: { parts: GuidePart[]; under?: boolean }) {
  return (
    <div className="flex flex-col gap-8">
      {parts.map((part) => (
        <Part key={part.h} part={part} under={under} />
      ))}
    </div>
  );
}
