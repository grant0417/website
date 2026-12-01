/**
 * Figure: one lattice, two bases. Rounding a target to the nearest lattice
 * point works with a short, nearly orthogonal basis and fails with a long,
 * skewed one, even though both describe exactly the same points.
 */
import { useState } from "react";
import { Button, Label, Readout, Row } from "../kit";

const W = 640;
const H = 380;
const O: [number, number] = [W / 2, H / 2];

type V = [number, number];
const GOOD: [V, V] = [
  [46, 8],
  [14, 44],
];
// The same lattice through a unimodular change of basis: b₁ = 2g₁ + 3g₂, b₂ = g₁ + 2g₂.
const BAD: [V, V] = [
  [2 * GOOD[0][0] + 3 * GOOD[1][0], 2 * GOOD[0][1] + 3 * GOOD[1][1]],
  [GOOD[0][0] + 2 * GOOD[1][0], GOOD[0][1] + 2 * GOOD[1][1]],
];

const combo = ([b1, b2]: [V, V], c1: number, c2: number): V => [
  c1 * b1[0] + c2 * b2[0],
  c1 * b1[1] + c2 * b2[1],
];

/** Babai rounding: write t in basis coordinates, round each one. */
function roundOff(basis: [V, V], t: V): V {
  const [[a, c], [b, d]] = basis; // columns b1 = (a, c), b2 = (b, d)
  const det = a * d - b * c;
  const c1 = Math.round((d * t[0] - b * t[1]) / det);
  const c2 = Math.round((a * t[1] - c * t[0]) / det);
  return combo(basis, c1, c2);
}

const POINTS: V[] = [];
for (let i = -12; i <= 12; i++)
  for (let j = -12; j <= 12; j++) {
    const [x, y] = combo(GOOD, i, j);
    if (Math.abs(x) < W / 2 + 20 && Math.abs(y) < H / 2 + 20)
      POINTS.push([x, y]);
  }

const dist = (p: V, q: V) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const closest = (t: V) =>
  POINTS.reduce((best, p) => (dist(p, t) < dist(best, t) ? p : best));

// SVG has y down; draw world y up.
const sx = (p: V) => O[0] + p[0];
const sy = (p: V) => O[1] - p[1];

export default function Lattice() {
  const [bad, setBad] = useState(true);
  const [t, setT] = useState<V>([-200, -40]);
  const basis = bad ? BAD : GOOD;
  const found = roundOff(basis, t);
  const best = closest(t);
  const right = dist(found, best) < 1e-6;

  // The cell rounding uses: the basis parallelogram centered on `found`.
  const [b1, b2] = basis;
  const cell = [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ]
    .map(([u, v]) => {
      const p: V = [
        found[0] + u * b1[0] + v * b2[0],
        found[1] + u * b1[1] + v * b2[1],
      ];
      return `${sx(p)},${sy(p)}`;
    })
    .join(" ");

  const move = (ev: React.PointerEvent<SVGSVGElement>) => {
    if (ev.type === "pointermove" && ev.buttons === 0) return;
    const rect = ev.currentTarget.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * W;
    const y = ((ev.clientY - rect.top) / rect.height) * H;
    setT([x - O[0], O[1] - y]);
  };

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full cursor-crosshair touch-none"
        onPointerDown={move}
        onPointerMove={move}
      >
        <defs>
          <clipPath id="lattice-clip">
            <rect width={W} height={H} />
          </clipPath>
        </defs>
        <g clipPath="url(#lattice-clip)">
          <polygon
            points={cell}
            fill="var(--fg)"
            fillOpacity={0.07}
            stroke="var(--fg)"
            strokeOpacity={0.35}
            strokeDasharray="3 3"
          />
          {POINTS.map((p, i) => (
            <circle key={i} cx={sx(p)} cy={sy(p)} r={3} fill="var(--fg)" />
          ))}
          {[b1, b2].map((b, i) => (
            <line
              key={i}
              x1={O[0]}
              y1={O[1]}
              x2={sx(b)}
              y2={sy(b)}
              stroke="var(--fg)"
              strokeWidth={2}
              markerEnd="url(#arrow)"
            />
          ))}
          <Label
            x={sx(b1) + 10}
            y={sy(b1) - 8}
            anchor="start"
            color="var(--fg)"
          >
            b₁
          </Label>
          <Label
            x={sx(b2) + 10}
            y={sy(b2) - 8}
            anchor="start"
            color="var(--fg)"
          >
            b₂
          </Label>
          <line
            x1={sx(t)}
            y1={sy(t)}
            x2={sx(found)}
            y2={sy(found)}
            stroke="var(--accent)"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          <circle
            cx={sx(best)}
            cy={sy(best)}
            r={9}
            fill="none"
            stroke="var(--fg)"
            strokeWidth={1.5}
          />
          <circle
            cx={sx(found)}
            cy={sy(found)}
            r={6}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2.5}
          />
          <circle cx={sx(t)} cy={sy(t)} r={5} fill="var(--accent)" />
          <Label
            x={sx(t) + 10}
            y={sy(t) + 12}
            anchor="start"
            color="var(--accent-text)"
          >
            target
          </Label>
        </g>
        <defs>
          <marker
            id="arrow"
            viewBox="0 0 8 8"
            refX="7"
            refY="4"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M0 0L8 4L0 8z" fill="var(--fg)" />
          </marker>
        </defs>
      </svg>
      <Row>
        <Button pressed={!bad} onClick={() => setBad(false)}>
          Good basis
        </Button>
        <Button pressed={bad} onClick={() => setBad(true)}>
          Bad basis
        </Button>
      </Row>
      <Readout>
        {right ? (
          <>
            Rounding with the {bad ? "bad" : "good"} basis lands on{" "}
            <b>the closest point</b>.
            {bad && " Lucky: drag the target around and it usually won't."}
          </>
        ) : (
          <>
            Rounding with the {bad ? "bad" : "good"} basis lands{" "}
            <b>{(dist(found, t) / dist(best, t)).toFixed(1)}× farther</b> away
            than the closest point (ringed).
          </>
        )}{" "}
        Click or drag to move the target. The shaded cell is the region that
        rounds to the same point.
      </Readout>
    </div>
  );
}
