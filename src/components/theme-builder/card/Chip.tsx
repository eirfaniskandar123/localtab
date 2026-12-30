"use client";

import { ChevronDown, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { useCard } from "./ThemeCard";

export const chipId = (key: string) => `chip-${key}`;
export const detailsId = (key: string) => `details-${key}`;

/**
 * One setting of a step, with what it is set to. A click opens its details, which come right after it here and below all the settings on the screen.
 * `dot` is a colour or a CSS background (a gradient), shown as a round swatch.
 */
export function Chip({
  id,
  label,
  value,
  dot,
  lead,
  selected,
  onClick,
  add,
  disabled,
}: {
  id: string;
  label: string;
  value?: string;
  dot?: string;
  /** Your own glyph in place of the dot. */
  lead?: ReactNode;
  selected?: boolean;
  onClick: () => void;
  /** An "add" row that opens nothing has no expanded state. */
  add?: boolean;
  disabled?: boolean;
}) {
  const card = useCard();
  const opens = !add || selected !== undefined;
  const open = card.open?.key === id;
  const details = open ? card.open : card.leaving?.key === id ? card.leaving : null;
  return (
    <div className="tb-row" data-open={open ? "" : undefined}>
      <button
        type="button"
        id={chipId(id)}
        onClick={(e) => {
          card.hold(e.currentTarget);
          onClick();
        }}
        disabled={disabled}
        aria-expanded={opens ? !!selected : undefined}
        aria-controls={open ? detailsId(id) : undefined}
        data-add={add ? "" : undefined}
      >
        <span className="tb-mark" aria-hidden="true">
          {add ? <Plus /> : dot ? <i style={{ background: dot }} /> : lead}
        </span>
        <b>{label}</b>
        {value && <small>{value}</small>}
        {opens && <ChevronDown className="tb-turn" aria-hidden="true" />}
      </button>
      {details && (
        <div id={detailsId(id)} role="region" aria-label={details.title} inert={!open} className="tb-fold" data-out={open ? undefined : ""} data-swapped={open && card.swapped ? "" : undefined}>
          <div>
            <div className="tb-details">
              {details.head}
              {details.sub && <p>{details.sub}</p>}
              {details.body}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
