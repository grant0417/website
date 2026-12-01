/**
 * Figure 6: a structured (negacyclic) matrix is one row, shifted and
 * sign-flipped, against a random matrix of the same size.
 */
import { useMemo, useState } from "react";
import { Controls, Label, Readout, Slider } from "../kit";
import { centered, mod, randInt, rng } from "./math";
import { Q } from "./alice";

const W = 640;
const MH = 260;
const BH = 120;

export default function Structure() {
  const [n, setN] = useState(8);
  const [turns, setTurns] = useState(0);
  const [focus, setFocus] = useState(0);

  const { row, random } = useMemo(() => {
    const r = rng(21);
    return {
      row: Array.from({ length: n }, () => randInt(r, 1, Q - 1)),
      random: Array.from({ length: n * n }, () => randInt(r, 0, Q - 1)),
    };
  }, [n]);
  const t = Math.min(turns, 2 * n);
  const hj = Math.min(focus, n - 1);

  const gap = 48;
  const top = 26;
  const cs = Math.min((W - gap) / 2 / n, (MH - top) / n);
  const size = cs * n;
  const x0 = (W - gap - 2 * size) / 2;
  const x1 = x0 + size + gap;
  const pad = cs > 8 ? 1.5 : 0;
  const shade = (v: number) => 0.08 + 0.85 * (v / (Q - 1));

  // x^t · a: coefficient k moves to k + t, flipping sign each time it wraps.
  const vals = new Array(n);
  const from = new Array(n);
  for (let k = 0; k < n; k++) {
    const p = k + t;
    vals[p % n] = (Math.floor(p / n) % 2 ? -1 : 1) * centered(row[k], Q);
    from[p % n] = k;
  }
  const bw = (W - 12) / n;
  const amp = BH / 2 - 8;

  const shown = t % n;
  const describe =
    t === 0
      ? "the original row a, row 0 of the matrix"
      : t === n
        ? "exactly −a: every coefficient has flipped sign"
        : t === 2 * n
          ? "back to a, after 2n steps"
          : t < n
            ? `row ${t} of the matrix (outlined)`
            : `row ${t - n} of the matrix, negated`;

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${top + size + 4}`}
        className="block w-full touch-none"
        onPointerMove={(ev) => {
          const rect = ev.currentTarget.getBoundingClientRect();
          const sx = ((ev.clientX - rect.left) / rect.width) * W;
          const sy = ((ev.clientY - rect.top) / rect.width) * W;
          const j = Math.floor((sx - x1) / cs);
          const i = Math.floor((sy - top) / cs);
          if (i >= 0 && j >= 0 && i < n && j < n) setFocus(mod(j - i, n));
        }}
      >
        <Label x={x0} y={10} anchor="start" color="var(--fg)">
          random · {n * n} numbers
        </Label>
        <Label x={x1} y={10} anchor="start" color="var(--fg)">
          structured · {n} numbers
        </Label>
        {Array.from({ length: n * n }, (_, c) => {
          const i = Math.floor(c / n);
          const j = c % n;
          const k = mod(j - i, n);
          const x = x1 + j * cs;
          const y = top + i * cs;
          const v = row[k];
          return (
            <g key={c}>
              <rect
                x={x0 + j * cs}
                y={y}
                width={cs - pad}
                height={cs - pad}
                fill="var(--fg)"
                fillOpacity={shade(random[c])}
              />
              <rect
                x={x}
                y={y}
                width={cs - pad}
                height={cs - pad}
                fill="var(--fg)"
                fillOpacity={shade(v)}
              />
              {j < i && cs >= 7 && (
                <line
                  x1={x + cs * 0.3}
                  x2={x + cs * 0.7 - pad}
                  y1={y + cs / 2}
                  y2={y + cs / 2}
                  stroke={shade(v) > 0.5 ? "var(--code-bg)" : "var(--fg)"}
                  strokeWidth={Math.max(1.2, cs / 9)}
                />
              )}
              {k === hj && (
                <rect
                  x={x + 1}
                  y={y + 1}
                  width={cs - pad - 2}
                  height={cs - pad - 2}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth={2}
                />
              )}
            </g>
          );
        })}
        <rect
          x={x1 - 1.5}
          y={top + shown * cs - 1.5}
          width={size + 2}
          height={cs + 2}
          fill="none"
          stroke="var(--fg)"
          strokeWidth={1.5}
        />
      </svg>
      <Controls>
        <Slider label="size n" value={n} min={4} max={24} onChange={setN} />
      </Controls>

      <svg viewBox={`0 0 ${W} ${BH}`} className="mt-6 block w-full">
        <line x1={6} x2={W - 6} y1={BH / 2} y2={BH / 2} stroke="var(--rule)" />
        {vals.map((v, i) => {
          const h = (v / 48) * amp;
          return (
            <rect
              key={i}
              x={6 + i * bw + bw * 0.15}
              y={h > 0 ? BH / 2 - h : BH / 2}
              width={bw * 0.7}
              height={Math.max(1, Math.abs(h))}
              fill={from[i] === hj ? "var(--accent)" : "var(--fg)"}
            />
          );
        })}
      </svg>
      <Controls>
        <Slider
          label="times x"
          value={t}
          min={0}
          max={2 * n}
          onChange={setTurns}
        />
      </Controls>
      <Readout>
        x<sup>{t}</sup>·a is {describe}. The accent bar follows coefficient a
        <sub>{hj}</sub>, outlined in the matrix above. Hover the structured
        matrix to follow a different one; a dash marks an entry whose sign was
        flipped.
      </Readout>
    </div>
  );
}
