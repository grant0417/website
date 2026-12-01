/** Figure 4: Bob sums some of Alice's equations to hide one bit. */
import { useState } from "react";
import {
  BitHalves,
  Button,
  Label,
  Num,
  Readout,
  Row,
  Ticks,
  arc,
  polar,
} from "../kit";
import { centered, dot, mod, rng } from "./math";
import { HALF, N, Q, useAlice } from "./alice";

const W = 640;
const H = 380;
const cx = W / 2;
const cy = H / 2;
const R = 150;

export default function EncryptBit() {
  const key = useAlice();
  const [rows, setRows] = useState([
    true,
    false,
    true,
    true,
    false,
    true,
    false,
    false,
  ]);
  const [bit, setBit] = useState(1);
  const [rolls, setRolls] = useState(1);

  const u = new Array(N).fill(0);
  let v = bit * HALF;
  const steps: number[] = [];
  key.A.forEach((row, i) => {
    if (!rows[i]) return;
    row.forEach((a, j) => (u[j] += a));
    v += key.b[i];
    steps.push(key.e[i]);
  });
  const U = u.map((x) => mod(x, Q));
  const V = mod(v, Q);
  const res = mod(V - dot(U, key.s), Q);
  const read = Math.abs(centered(res, Q)) < Q / 4 ? 0 : 1;
  const ok = read === bit;
  const total = steps.reduce((s, e) => s + e, 0);
  const picked = steps.length;

  let pos = bit * HALF;
  const [sx, sy] = polar(cx, cy, R - 18, pos, Q);
  const [fx, fy] = polar(cx, cy, R - 18, res, Q);

  return (
    <div>
      <div className="grid grid-cols-4 gap-1.5">
        {key.A.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={rows[i]}
            onClick={() => setRows(rows.map((r, j) => (j === i ? !r : r)))}
            className="flex flex-col items-center gap-1 border border-(--rule) py-2 font-pixel text-[11px] leading-none hover:border-(--fg) aria-pressed:border-(--fg) aria-pressed:bg-(--fg) aria-pressed:text-(--bg)"
          >
            eq {i + 1}
            <span className="font-mono text-[11px] text-(--accent-text) [[aria-pressed=true]_&]:text-(--bg) [[aria-pressed=true]_&]:opacity-70">
              {key.e[i] > 0 ? "+" : ""}
              {key.e[i]}
            </span>
          </button>
        ))}
      </div>
      <Row>
        <span className="mr-1 font-pixel text-[11px] text-(--muted)">bit</span>
        <Button pressed={bit === 0} onClick={() => setBit(0)}>
          0
        </Button>
        <Button pressed={bit === 1} onClick={() => setBit(1)}>
          1
        </Button>
        <span className="w-3" />
        <Button
          onClick={() => {
            const r = rng(500 + rolls);
            const next = rows.map(() => r() < 0.5);
            if (!next.some(Boolean)) next[0] = true;
            setRows(next);
            setRolls(rolls + 1);
          }}
        >
          Random rows
        </Button>
      </Row>

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 block w-full">
        <BitHalves cx={cx} cy={cy} r={R} q={Q} width={8} />
        <Ticks cx={cx} cy={cy} r={R - 18} q={Q} />
        <Num x={cx} y={cy - R - 18} size={11}>
          0
        </Num>
        <Num x={cx} y={cy + R + 18} size={11}>
          48
        </Num>
        <Label
          x={cx + R + 14}
          y={cy - R * 0.72}
          anchor="start"
          color="var(--fg)"
        >
          reads as 0
        </Label>
        <Label x={cx + R + 14} y={cy + R * 0.72} anchor="start">
          reads as 1
        </Label>
        <circle
          cx={sx}
          cy={sy}
          r={5}
          fill={bit ? "var(--code-bg)" : "var(--fg)"}
          stroke="var(--fg)"
          strokeWidth={2}
        />
        {steps.map((e, k) => {
          const rad = R - 34 - k * 9;
          const from = pos;
          pos += e;
          if (!e) {
            const [x, y] = polar(cx, cy, rad, from, Q);
            return (
              <circle key={k} cx={x} cy={y} r={2.5} fill="var(--accent)" />
            );
          }
          return (
            <path
              key={k}
              d={arc(cx, cy, rad, from, from + e, Q)}
              stroke="var(--accent)"
              strokeWidth={5}
              strokeLinecap="round"
              fill="none"
            />
          );
        })}
        <circle
          cx={fx}
          cy={fy}
          r={8}
          fill={!ok ? "var(--accent)" : read ? "var(--code-bg)" : "var(--fg)"}
          stroke={ok ? "var(--fg)" : "var(--accent)"}
          strokeWidth={2.5}
        />
        <Num
          x={cx}
          y={cy - 8}
          size={34}
          weight={600}
          color={ok ? "var(--fg)" : "var(--accent-text)"}
        >
          bit {read}
        </Num>
        <Label x={cx} y={cy + 22}>
          {ok ? "Alice reads" : "misread!"}
        </Label>
      </svg>

      <Readout>
        {picked ? (
          <>
            <p className="font-mono text-[13px]">
              u = [{U.join(", ")}], v = {V}
            </p>
            <p>
              {picked} equation{picked > 1 ? "s" : ""} added, total noise{" "}
              <span className="text-(--accent-text)">
                {total > 0 ? `+${total}` : total}
              </span>
              . Alice computes v − u·s = {res},{" "}
              {read ? "nearer 48 than 0" : "nearer 0 than 48"}, so she reads{" "}
              <b>{read}</b>.
            </p>
          </>
        ) : (
          "Pick at least one equation: with none, u is all zeros and v is just the bit, readable by anyone."
        )}
      </Readout>
    </div>
  );
}
