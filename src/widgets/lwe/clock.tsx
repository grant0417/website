/** Figure 1: adding on a clock with 17 positions. */
import { useState } from "react";
import { Controls, Num, Label, Readout, Slider, arc, polar } from "../kit";

const q = 17;
const W = 640;
const H = 320;
const cx = W / 2;
const cy = H / 2;
const r = 124;

export default function Clock() {
  const [a, setA] = useState(5);
  const [b, setB] = useState(14);
  const sum = (a + b) % q;
  const [lx, ly] = polar(cx, cy, r, sum, q);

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
        {Array.from({ length: q }, (_, k) => {
          const [x, y] = polar(cx, cy, r, k, q);
          const [tx, ty] = polar(cx, cy, r + 20, k, q);
          return (
            <g key={k}>
              <circle cx={x} cy={y} r={2.5} fill="var(--muted)" />
              <Num
                x={tx}
                y={ty}
                color={k === sum ? "var(--fg)" : "var(--muted)"}
                weight={k === sum ? 700 : 400}
              >
                {k}
              </Num>
            </g>
          );
        })}
        <g fill="none" strokeLinecap="round" strokeWidth={6}>
          {a > 0 && (
            <path d={arc(cx, cy, r - 16, 0, a, q)} stroke="var(--fg)" />
          )}
          {b > 0 && (
            <path
              d={arc(cx, cy, r - 28, a, a + b, q)}
              stroke="var(--fg)"
              strokeOpacity={0.35}
            />
          )}
        </g>
        <circle
          cx={lx}
          cy={ly}
          r={7}
          fill="var(--fg)"
          stroke="var(--code-bg)"
          strokeWidth={3}
        />
        <Num x={cx} y={cy - 8} size={44} color="var(--fg)" weight={600}>
          {sum}
        </Num>
        <Label x={cx} y={cy + 30}>
          ({a} + {b}) mod {q}
        </Label>
      </svg>
      <Controls>
        <Slider label="a" value={a} min={0} max={q - 1} onChange={setA} />
        <Slider label="b" value={b} min={0} max={q - 1} onChange={setB} />
      </Controls>
      <Readout>
        {a + b >= q ? (
          <>
            {a} + {b} = {a + b}, past {q}, so it wraps around to <b>{sum}</b>.
          </>
        ) : (
          <>
            {a} + {b} = <b>{a + b}</b>. No wrap yet; push b further.
          </>
        )}
      </Readout>
    </div>
  );
}
