/**
 * Building blocks shared by post widgets. Widgets draw in the blog's colors:
 * ink (--fg), quiet ink (--muted), hairlines (--rule) and the post's accent.
 */
import { useEffect, useState, type ReactNode, type RefObject } from "react";

/** A grid of sliders whose labels, tracks and values line up. */
export function Controls({ children }: { children: ReactNode }) {
  return (
    <div className="mt-5 grid grid-cols-[max-content_minmax(0,1fr)_max-content] items-center gap-x-4 gap-y-1">
      {children}
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format = String,
}: {
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  format?: (value: number) => ReactNode;
}) {
  return (
    <label className="contents">
      <span className="font-pixel text-[11px] text-(--muted)">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="widget-range h-8 w-full"
      />
      <span className="min-w-10 text-right font-mono text-[13px] tabular-nums">
        {format(value)}
      </span>
    </label>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">{children}</div>
  );
}

export function Button({
  children,
  onClick,
  pressed,
}: {
  children: ReactNode;
  onClick: () => void;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className="border border-(--rule) px-2.5 py-1.5 font-pixel text-[11px] leading-none hover:border-(--fg) aria-pressed:border-(--fg) aria-pressed:bg-(--fg) aria-pressed:text-(--bg)"
    >
      {children}
    </button>
  );
}

/** The sentence under a figure that says what you're looking at. */
export function Readout({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 text-[15px] leading-relaxed text-(--muted) [&_b]:font-semibold [&_b]:text-(--fg)">
      {children}
    </div>
  );
}

/** Pixel-font caption inside an SVG. */
export function Label({
  x,
  y,
  children,
  anchor = "middle",
  color = "var(--muted)",
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
  color?: string;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      dominantBaseline="central"
      fontSize={10}
      fill={color}
      className="font-pixel"
    >
      {children}
    </text>
  );
}

/** Mono number inside an SVG. */
export function Num({
  x,
  y,
  children,
  size = 12,
  anchor = "middle",
  color = "var(--muted)",
  weight = 400,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  anchor?: "start" | "middle" | "end";
  color?: string;
  weight?: number;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      dominantBaseline="central"
      fontSize={size}
      fontWeight={weight}
      fill={color}
      // Big readouts use the display face; small numbers stay mono.
      className={size >= 28 ? "font-display" : "font-mono tabular-nums"}
    >
      {children}
    </text>
  );
}

/** Placeholder for a widget a post names but that isn't built yet. */
export function MissingWidget({ name }: { name: string }) {
  return (
    <div className="flex min-h-[192px] items-center justify-center font-pixel text-[11px] text-(--muted)">
      widget “{name}” not built yet
    </div>
  );
}

/* ---- Clock geometry: value v of Z_q sits at angle v/q, 0 at the top. ---- */

export const angle = (v: number, q: number) =>
  -Math.PI / 2 + (2 * Math.PI * v) / q;

export function polar(
  cx: number,
  cy: number,
  r: number,
  v: number,
  q: number,
): [number, number] {
  const t = angle(v, q);
  return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
}

/** SVG path for the arc from value `a` to `b` (either order) on a dial. */
export function arc(
  cx: number,
  cy: number,
  r: number,
  a: number,
  b: number,
  q: number,
) {
  let [from, to] = a <= b ? [a, b] : [b, a];
  if (to - from >= q) to = from + q - 1e-3;
  const [x0, y0] = polar(cx, cy, r, from, q);
  const [x1, y1] = polar(cx, cy, r, to, q);
  const large = to - from > q / 2 ? 1 : 0;
  return `M${x0} ${y0}A${r} ${r} 0 ${large} 1 ${x1} ${y1}`;
}

/** Tick marks for every value of Z_q. */
export function Ticks({
  cx,
  cy,
  r,
  q,
  length = 4,
}: {
  cx: number;
  cy: number;
  r: number;
  q: number;
  length?: number;
}) {
  let d = "";
  for (let v = 0; v < q; v++) {
    const [x0, y0] = polar(cx, cy, r - length / 2, v, q);
    const [x1, y1] = polar(cx, cy, r + length / 2, v, q);
    d += `M${x0} ${y0}L${x1} ${y1}`;
  }
  return <path d={d} stroke="var(--muted)" strokeOpacity={0.5} />;
}

/**
 * The two halves decryption reads: near 0 is a 0 bit (solid), near q/2 is a
 * 1 bit (dashed).
 */
export function BitHalves({
  cx,
  cy,
  r,
  q,
  width = 6,
}: {
  cx: number;
  cy: number;
  r: number;
  q: number;
  width?: number;
}) {
  return (
    <g fill="none" strokeWidth={width}>
      <path d={arc(cx, cy, r, -q / 4, q / 4, q)} stroke="var(--fg)" />
      <path
        d={arc(cx, cy, r, q / 4, (3 * q) / 4, q)}
        stroke="var(--fg)"
        strokeDasharray="2 3"
        strokeOpacity={0.55}
      />
    </g>
  );
}

/** Live theme colors, for widgets that paint pixels on a canvas. */
export function useColors(ref: RefObject<HTMLElement | null>) {
  const [colors, setColors] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const s = getComputedStyle(el);
      const get = (n: string) => s.getPropertyValue(n).trim();
      setColors({
        fg: get("--fg"),
        bg: get("--code-bg"),
        accent: get("--accent") || get("--fg"),
      });
    };
    read();
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", read);
    return () => mq.removeEventListener("change", read);
  }, [ref]);
  return colors;
}
