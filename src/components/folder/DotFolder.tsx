import { cn } from "@/lib/utils";

/** An open folder with a sheet in it, drawn in squares: 14 across and 7 down, "#" for a square. For "page not found" and the error page. */
export function DotFolder({ dots, label, className }: { dots: string[]; label: string; className?: string }) {
  const squares = dots.flatMap((row, y) => [...row].flatMap((dot, x) => (dot === "#" ? [{ x: x + 1, y: y + 2.5 }] : [])));
  return (
    <div className={cn("fp-stage nf-stage", className)} aria-hidden="true">
      <i className="fp-stage-back" />
      <div className="fp-frame">
        <svg viewBox="0 0 16 12">
          <path d="M0 0h16v12H0z" fill="#e8edf4" />
          {squares.map(({ x, y }, i) => (
            <rect key={i} x={x} y={y} width={1.03} height={1.03} style={{ animationDelay: `${((i * 7) % squares.length) * 18}ms` }} />
          ))}
        </svg>
      </div>
      <div className="fp-stage-front">
        <b>{label}</b>
      </div>
    </div>
  );
}
