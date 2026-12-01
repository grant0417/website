/** Figure 3: Alice's eight equations, and how well a guess fits each one. */
import { useEffect, useState } from "react";
import {
  Button,
  Controls,
  Label,
  Readout,
  Row,
  Slider,
  arc,
  polar,
} from "../kit";
import { centered, dot, randInt, rng } from "./math";
import { M, N, Q, newKey, setNoise, useAlice } from "./alice";

const COLS = 4;
const CW = 160;
const CH = 150;
const R = 46;

const randomGuess = (seed: number) => {
  const r = rng(seed);
  return Array.from({ length: N }, () => randInt(r, 0, Q - 1));
};

export default function ManyEquations() {
  const key = useAlice();
  const [g, setG] = useState(() => randomGuess(key.seed));
  const [reveal, setReveal] = useState(true);
  const [rolls, setRolls] = useState(1);
  useEffect(() => setG(randomGuess(key.seed)), [key.seed]);

  const residual = (i: number) => centered(key.b[i] - dot(key.A[i], g), Q);
  const fits = (i: number) => Math.abs(residual(i)) <= key.w;
  const fitCount = key.A.filter((_, i) => fits(i)).length;
  const exact = g.every((v, i) => v === key.s[i]);
  const isElim = !!key.elim && g.every((v, i) => v === key.elim![i]);

  let message: string;
  if (exact)
    message = `That's Alice's secret: all 8 equations fit within the noise.${isElim ? " With zero noise, elimination finds it directly." : ""}`;
  else if (isElim) {
    const spare = [4, 5, 6, 7].filter(fits).length;
    const wrong = g.filter((v, i) => v !== key.s[i]).length;
    message = `Elimination's answer fits equations 1–4 exactly, because it was built from them, but only ${spare} of the other 4. It's wrong in ${wrong} of 4 places.`;
  } else
    message = `${fitCount} of 8 equations fit. A random guess fits any one equation with chance ${2 * key.w + 1}/97, so fitting all eight by luck is hopeless.`;

  return (
    <div>
      <div className="overflow-x-auto font-mono text-[13px] leading-[1.9] whitespace-nowrap tabular-nums">
        {key.A.map((row, i) => (
          <div key={i}>
            <span className="inline-block w-12 font-pixel text-[10px] text-(--muted)">
              eq {i + 1}
            </span>
            {row.map((a, j) => (
              <span key={j}>
                {j > 0 && <span className="mx-1.5 text-(--muted)">+</span>}
                <span className="inline-block w-[2ch] text-right">{a}</span>
                <span className="text-(--muted)">·s{"₁₂₃₄"[j]}</span>
              </span>
            ))}
            <span className="mx-1.5 text-(--muted)">=</span>
            <span className="inline-block w-[2ch] text-right font-semibold">
              {key.b[i]}
            </span>
            {reveal && (
              <span className="ml-4 text-(--accent-text)">
                {key.e[i] === 0
                  ? "exact"
                  : `${key.e[i] > 0 ? "+" : "−"}${Math.abs(key.e[i])}`}
              </span>
            )}
          </div>
        ))}
        {reveal && (
          <div className="mt-1">
            <span className="inline-block w-12 font-pixel text-[10px] text-(--muted)">
              s
            </span>
            [{key.s.join(", ")}]
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${COLS * CW} ${(M / COLS) * CH}`}
        className="mt-4 block w-full"
      >
        {key.A.map((_, i) => {
          const cx = CW * (i % COLS) + CW / 2;
          const cy = CH * Math.floor(i / COLS) + CH / 2 - 8;
          const [x, y] = polar(cx, cy, R, residual(i), Q);
          const ok = fits(i);
          return (
            <g key={i}>
              <circle
                cx={cx}
                cy={cy}
                r={R}
                fill="none"
                stroke="var(--rule)"
                strokeWidth={1.5}
              />
              <path
                d={arc(cx, cy, R, -key.w - 0.5, key.w + 0.5, Q)}
                stroke="var(--accent)"
                strokeOpacity={0.4}
                strokeWidth={9}
                fill="none"
              />
              <circle
                cx={x}
                cy={y}
                r={5}
                fill={ok ? "var(--accent)" : "var(--fg)"}
              />
              <Label
                x={cx}
                y={cy + R + 16}
                color={ok ? "var(--accent-text)" : "var(--muted)"}
              >
                eq {i + 1}
              </Label>
            </g>
          );
        })}
      </svg>

      <Controls>
        {g.map((v, i) => (
          <Slider
            key={i}
            label={`guess g${"₁₂₃₄"[i]}`}
            value={v}
            min={0}
            max={Q - 1}
            onChange={(x) => setG(g.map((old, j) => (j === i ? x : old)))}
          />
        ))}
        <Slider
          label="noise ±"
          value={key.w}
          min={0}
          max={3}
          onChange={setNoise}
        />
      </Controls>
      <Row>
        <Button onClick={() => key.elim && setG(key.elim)}>Elimination</Button>
        <Button
          onClick={() => {
            setG(randomGuess(1000 + rolls));
            setRolls(rolls + 1);
          }}
        >
          Random guess
        </Button>
        <Button onClick={() => setG(key.s)}>Alice’s secret</Button>
        <Button onClick={newKey}>New key</Button>
        <Button pressed={reveal} onClick={() => setReveal(!reveal)}>
          Show secret
        </Button>
      </Row>
      <Readout>{message}</Readout>
    </div>
  );
}
