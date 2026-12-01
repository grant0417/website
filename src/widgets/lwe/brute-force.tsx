/**
 * Figure 3b: every guess for a two-number secret, dithered by how many of six
 * noisy equations it fits.
 */
import { useEffect, useRef, useState } from "react";
import { BAYER_8, hexToRgb } from "@/lib/dither";
import { Readout, useColors } from "../kit";
import { centered, mod, randInt, rng } from "./math";
import { Q } from "./alice";

const EQS = 6;
const S = 4; // canvas pixels per guess

const problem = (() => {
  const r = rng(31);
  const A = Array.from({ length: EQS }, () => [
    randInt(r, 0, Q - 1),
    randInt(r, 0, Q - 1),
  ]);
  const s = [randInt(r, 0, Q - 1), randInt(r, 0, Q - 1)];
  const b = A.map(([a1, a2]) =>
    mod(a1 * s[0] + a2 * s[1] + randInt(r, -2, 2), Q),
  );
  const score = new Uint8Array(Q * Q);
  for (let x = 0; x < Q; x++)
    for (let y = 0; y < Q; y++) {
      let k = 0;
      for (let i = 0; i < EQS; i++)
        if (Math.abs(centered(b[i] - A[i][0] * x - A[i][1] * y, Q)) <= 2) k++;
      score[x * Q + y] = k;
    }
  return { s, score };
})();

export default function BruteForce() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const colors = useColors(wrap);
  const [hover, setHover] = useState<[number, number] | null>(null);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !colors) return;
    const size = Q * S;
    const img = ctx.createImageData(size, size);
    const fg = hexToRgb(colors.fg);
    const bg = hexToRgb(colors.bg);
    for (let py = 0; py < size; py++)
      for (let px = 0; px < size; px++) {
        const x = Math.floor(px / S);
        const y = Q - 1 - Math.floor(py / S);
        const k = problem.score[x * Q + y];
        const v = (k / EQS) ** 2.2;
        const c = v > BAYER_8[py & 7][px & 7] ? fg : bg;
        const i = (py * size + px) * 4;
        img.data.set([c[0], c[1], c[2], 255], i);
      }
    ctx.putImageData(img, 0, 0);
  }, [colors]);

  const pick = (ev: React.PointerEvent) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    const x = Math.floor(((ev.clientX - rect.left) / rect.width) * Q);
    const y = Q - 1 - Math.floor(((ev.clientY - rect.top) / rect.height) * Q);
    if (x >= 0 && y >= 0 && x < Q && y < Q) setHover([x, y]);
  };

  const [sx, sy] = problem.s;
  return (
    <div ref={wrap}>
      <div className="mx-auto max-w-[388px]">
        <div
          className="relative touch-none"
          onPointerMove={pick}
          onPointerDown={pick}
        >
          <canvas
            ref={canvas}
            width={Q * S}
            height={Q * S}
            className="block w-full [image-rendering:pixelated]"
          />
          <svg
            viewBox={`0 0 ${Q} ${Q}`}
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <circle
              cx={sx + 0.5}
              cy={Q - 1 - sy + 0.5}
              r={3.2}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={0.6}
            />
            {hover && (
              <rect
                x={hover[0] - 0.3}
                y={Q - 1 - hover[1] - 0.3}
                width={1.6}
                height={1.6}
                fill="none"
                stroke="var(--fg)"
                strokeWidth={0.35}
              />
            )}
          </svg>
        </div>
        <div className="mt-1.5 flex justify-between font-pixel text-[10px] text-(--muted)">
          <span>g₂ ↑</span>
          <span>g₁ →</span>
        </div>
      </div>
      <Readout>
        {hover ? (
          <>
            Guess ({hover[0]}, {hover[1]}) fits{" "}
            <b>{problem.score[hover[0] * Q + hover[1]]} of 6</b> equations.{" "}
          </>
        ) : (
          "Hover or tap to inspect a guess. "
        )}
        The ringed guess is the only one that fits all six: the secret ({sx},{" "}
        {sy}).
      </Readout>
    </div>
  );
}
