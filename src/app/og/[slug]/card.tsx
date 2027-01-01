import type { LucideIcon } from "lucide-react";
import { createElement, type ReactElement, type SVGProps } from "react";
import { LOGO_L, LOGO_TAB } from "@/lib/logo";
import { SHADES } from "@/components/home/shades";

/**
 * The pictures for shared links. WhatsApp shows them about a quarter of their size, so there are few words and they are large.
 * Share images can't read CSS variables: the colours from globals.css are written out.
 */
export const CARD = { width: 1200, height: 630 };
const INK = "#0f1115";
const GROUND = "#f4f5f7";
const ORANGE = "#f25a18";

/** A Lucide icon as plain SVG. The icon itself is a client component, which can't be drawn while the site is built. */
function Drawn({ icon, size }: { icon: LucideIcon; size: number }) {
  const made = (icon as unknown as { render?: (props: object, ref: null) => ReactElement<{ icon?: { node?: [string, SVGProps<SVGElement>][] } }> }).render?.({}, null);
  const node = made?.props.icon?.node;
  if (!node) throw new Error("A share picture has an icon without a drawing.");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
      {node.map(([tag, props], i) => createElement(tag, { ...props, key: i }))}
    </svg>
  );
}

function Name() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <svg width="54" height="54" viewBox="0 0 32 32">
        <path d={LOGO_L.d} fill="none" stroke={INK} strokeWidth={LOGO_L.width} strokeLinecap="round" strokeLinejoin="round" />
        <rect x={LOGO_TAB.x} y={LOGO_TAB.y} width={LOGO_TAB.size} height={LOGO_TAB.size} rx={LOGO_TAB.radius} fill={ORANGE} />
      </svg>
      <span style={{ fontSize: 44, fontWeight: 600, letterSpacing: -1.6 }}>localtab.cc</span>
    </div>
  );
}

/** The outline of a folder's tab: round at the top, and slanted at its right side. */
const tab = (w: number, h: number) => `M0 ${h}V16A16 16 0 0 1 16 0H${w - 46}Q${w - 32} 0 ${w - 27} 13L${w} ${h}Z`;

/** One folder from the homepage, for a tool, a section, a guide or a component. */
export function FolderCard({ shade, label, title, line, icon }: { shade: string; label: string; title: string; line: string; icon?: LucideIcon }) {
  const [front, back] = SHADES[shade];
  const w = Math.round(104 + label.length * 17.5);
  const size = title.length > 34 ? 76 : title.length > 22 ? 88 : title.length > 15 ? 104 : 122;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", backgroundColor: GROUND, color: INK, fontFamily: "Onest" }}>
      <div style={{ position: "absolute", top: 32, right: 48, display: "flex" }}>
        <Name />
      </div>
      <svg style={{ position: "absolute", left: 0, top: 58 }} width={w} height={74} viewBox={`0 0 ${w} 74`}>
        <path d={tab(w, 74)} fill={back} />
      </svg>
      <span style={{ position: "absolute", left: 48, top: 72, fontSize: 34, fontWeight: 600, letterSpacing: -0.8 }}>{label}</span>
      <div style={{ position: "absolute", left: 0, right: 0, top: 130, bottom: 0, display: "flex", alignItems: "center", gap: 48, padding: "0 56px 10px 48px", borderRadius: "0 28px 0 0", backgroundColor: front }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 22 }}>
          <span style={{ fontSize: size, fontWeight: 600, lineHeight: 1.02, letterSpacing: size * -0.04, textWrap: "balance" }}>{title}</span>
          <span style={{ fontSize: 42, fontWeight: 600, lineHeight: 1.2, letterSpacing: -1.2, opacity: 0.8, textWrap: "balance" }}>{line}</span>
        </div>
        {icon && (
          <div style={{ display: "flex", flexShrink: 0, alignItems: "center", justifyContent: "center", width: 264, height: 264, borderRadius: 44, backgroundColor: "#fff", transform: "rotate(4deg)", boxShadow: "0 18px 40px rgba(15, 17, 21, 0.22)" }}>
            <Drawn icon={icon} size={156} />
          </div>
        )}
      </div>
    </div>
  );
}

/** The homepage: what it is in a few words, over its row of folders. */
export function HomeCard({ count, folders }: { count: number; folders: { id: string; icon: LucideIcon }[] }) {
  const step = 1120 / folders.length;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", backgroundColor: GROUND, color: INK, fontFamily: "Onest" }}>
      <div style={{ position: "absolute", top: 40, left: 52, display: "flex" }}>
        <Name />
      </div>
      <span style={{ position: "absolute", top: 112, left: 46, fontSize: 168, fontWeight: 600, lineHeight: 1, letterSpacing: -8 }}>{count} free tools</span>
      <span style={{ position: "absolute", top: 300, left: 54, fontSize: 56, fontWeight: 600, letterSpacing: -2 }}>Your files never leave your device</span>
      {folders.map((f, i) => {
        const [front, back] = SHADES[f.id];
        return (
          <div key={f.id} style={{ position: "absolute", left: 40 + i * step, top: 424, width: step + 14, height: 220, display: "flex" }}>
            <svg style={{ position: "absolute", left: 0, top: 0 }} width={84} height={34} viewBox="0 0 84 34">
              <path d={tab(84, 34)} fill={back} />
            </svg>
            <div style={{ position: "absolute", left: 0, right: 0, top: 32, bottom: 0, display: "flex", padding: "26px 0 0 20px", borderRadius: "0 14px 0 0", backgroundColor: front, boxShadow: "-8px 0 14px rgba(15, 17, 21, 0.16)" }}>
              <Drawn icon={f.icon} size={62} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
