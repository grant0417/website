/** Figure 2: guessing one coordinate of Alice's secret against one equation. */
import { useEffect, useState } from "react";
import {
  Controls,
  Label,
  Num,
  Readout,
  Slider,
  Ticks,
  arc,
  polar,
} from "../kit";
import { centered, dot, mod } from "./math";
import { Q, useAlice } from "./alice";

const W = 640;
const H = 360;
const cx = W / 2;
const cy = H / 2;
const r = 128;

/** The first equation whose a₁ is big enough that one step of g₁ leaps. */
const pick = (A: number[][]) =>
  Math.max(
    0,
    A.findIndex((row) => Math.abs(centered(row[0], Q)) > 12),
  );

export default function OneEquation() {
  const key = useAlice();
  const row = pick(key.A);
  const [g, setG] = useState(mod(key.s[0] + 1, Q));
  useEffect(() => setG(mod(key.s[0] + 1, Q)), [key.seed]);

  const a = key.A[row];
  const guess = [g, ...key.s.slice(1)];
  const as = mod(dot(a, key.s), Q);
  const ag = mod(dot(a, guess), Q);
  const b = key.b[row];
  const e = key.e[row];
  const miss = centered(ag - b, Q);
  const hit = Math.abs(miss) <= key.w;

  const at = (v: number, rad: number) => polar(cx, cy, rad, v, Q);
  const [sx, sy] = at(as, r);
  const [slx, sly] = at(as, r - 26);
  const [bx, by] = at(b, r);
  const [blx, bly] = at(b, r + 34);
  const [gx, gy] = at(ag, r);
  const [glx, gly] = at(ag, r - 48);

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full">
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="var(--rule)"
          strokeWidth={1.5}
        />
        <Ticks cx={cx} cy={cy} r={r} q={Q} />
        {[0, 24, 48, 73].map((v) => {
          const [x, y] = at(v, r + 18);
          return (
            <Num key={v} x={x} y={y} size={11}>
              {v}
            </Num>
          );
        })}
        {e !== 0 && (
          <path
            d={arc(cx, cy, r, as, as + e, Q)}
            stroke="var(--accent)"
            strokeWidth={6}
            strokeLinecap="round"
            fill="none"
          />
        )}
        <circle cx={sx} cy={sy} r={6} fill="var(--fg)" />
        <Label x={slx} y={sly} color="var(--fg)">
          a·s
        </Label>
        <circle cx={bx} cy={by} r={5} fill="var(--accent)" />
        <Label x={blx} y={bly} color="var(--accent-text)">
          b
        </Label>
        <circle
          cx={gx}
          cy={gy}
          r={11}
          fill="none"
          stroke={hit ? "var(--accent)" : "var(--fg)"}
          strokeWidth={2}
        />
        {ag !== as && (
          <Label x={glx} y={gly} color="var(--fg)">
            a·g
          </Label>
        )}
        <Num
          x={cx}
          y={cy - 8}
          size={40}
          weight={600}
          color={hit ? "var(--accent-text)" : "var(--fg)"}
        >
          {miss > 0 ? `+${miss}` : miss}
        </Num>
        <Label x={cx} y={cy + 24}>
          steps from b
        </Label>
      </svg>
      <Controls>
        <Slider
          label="guess g₁"
          value={g}
          min={0}
          max={Q - 1}
          onChange={setG}
        />
      </Controls>
      <Readout>
        <p>
          a = [{a.join(", ")}], b = {b}. Alice’s s₁ is {key.s[0]}; the noise is{" "}
          <span className="text-(--accent-text)">{e > 0 ? `+${e}` : e}</span>.
        </p>
        <p>
          {g === key.s[0]
            ? "Found it: the prediction lands next to b, off only by the noise."
            : `Each step of g₁ moves the prediction by a₁ = ${a[0]} positions. You're ${Math.abs(miss)} steps away.`}
        </p>
      </Readout>
    </div>
  );
}
