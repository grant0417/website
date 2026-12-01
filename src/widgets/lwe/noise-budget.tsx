/** Figure 5: where 720 decryptions land as the noise grows. */
import { useMemo, useState } from "react";
import {
  BitHalves,
  Controls,
  Label,
  Num,
  Readout,
  Slider,
  polar,
} from "../kit";
import { centered, failureRate, mod, rng } from "./math";
import { HALF, Q } from "./alice";

const TRIALS = 720;
const W = 640;
const H = 400;
const cx = W / 2;
const cy = H / 2;
const R = 168;

function simulate(w: number, m: number) {
  const r = rng(11);
  let fails = 0;
  const points = Array.from({ length: TRIALS }, (_, t) => {
    const bit = t & 1;
    let noise = 0;
    for (let i = 0; i < m; i++) {
      const pick = r() < 0.5;
      const u = r();
      if (pick) noise += Math.floor(u * (2 * w + 1)) - w;
    }
    const res = mod(noise + bit * HALF, Q);
    const fail = (Math.abs(centered(res, Q)) < Q / 4 ? 0 : 1) !== bit;
    fails += +fail;
    return { res, bit, fail };
  });
  return { points, fails };
}

export default function NoiseBudget() {
  const [w, setW] = useState(2);
  const [m, setM] = useState(8);
  const { points, fails } = useMemo(() => simulate(w, m), [w, m]);

  const counts = new Array(Q).fill(0);
  points.forEach((p) => counts[p.res]++);
  const step = Math.min(5, (R - 70) / Math.max(...counts));
  const stacked = new Array(Q).fill(0);
  const placed = points.map((p) => {
    const k = stacked[p.res]++;
    const [x, y] = polar(cx, cy, R - 14 - k * step, p.res + 0.5, Q);
    return { ...p, x, y };
  });
  const spread = Math.sqrt(((m / 2) * w * (w + 1)) / 3);
  const rate = failureRate(w, m, Q);

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full">
        <BitHalves cx={cx} cy={cy} r={R} q={Q} width={8} />
        <Num x={cx} y={cy - R - 18} size={11}>
          0
        </Num>
        <Num x={cx} y={cy + R + 18} size={11}>
          48
        </Num>
        {placed
          .filter((p) => !p.fail)
          .map((p, i) => (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={step < 3 ? 1.6 : 2.1}
              fill="var(--fg)"
              fillOpacity={p.bit ? 0.4 : 1}
            />
          ))}
        {placed
          .filter((p) => p.fail)
          .map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={3} fill="var(--accent)" />
          ))}
        <Num
          x={cx}
          y={cy - 10}
          size={40}
          weight={600}
          color={fails ? "var(--accent-text)" : "var(--fg)"}
        >
          {fails}
        </Num>
        <Label x={cx} y={cy + 22}>
          of {TRIALS} misread
        </Label>
      </svg>
      <div className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1 font-pixel text-[10px] text-(--muted)">
        <span className="flex items-center gap-1.5">
          <i className="size-2 rounded-full bg-(--fg)" />
          bit 0
        </span>
        <span className="flex items-center gap-1.5">
          <i className="size-2 rounded-full bg-(--fg) opacity-40" />
          bit 1
        </span>
        <span className="flex items-center gap-1.5">
          <i className="size-2 rounded-full bg-(--accent)" />
          misread
        </span>
      </div>
      <Controls>
        <Slider label="noise ±" value={w} min={0} max={20} onChange={setW} />
        <Slider label="equations" value={m} min={4} max={48} onChange={setM} />
      </Controls>
      <Readout>
        <p>
          Bob adds about {Math.round(m / 2)} rows, so the noise sum typically
          spreads ±{spread.toFixed(1)}. The budget before a misread is 24 steps.
        </p>
        <p>
          Expected failure rate: <b>{rate}</b>. Observed: {fails} of {TRIALS}.
        </p>
      </Readout>
    </div>
  );
}
