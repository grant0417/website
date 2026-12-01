/**
 * Figure 7: the whole cryptosystem. Pick a preset, type a message, turn the
 * noise; see what arrives and whether the simple attacks break the key.
 */
import { useMemo, useState } from "react";
import { Button, Controls, Row, Slider, polar } from "../kit";
import {
  centered,
  dot,
  eliminate,
  failureRate,
  fmt,
  mod,
  randInt,
  rng,
  superscript,
} from "./math";

type Params = {
  n: number;
  q: number;
  m: number;
  w: number;
  structured: boolean;
};

const PRESETS: Record<string, Params & { label: string }> = {
  toy: { label: "Alice’s toy", n: 4, q: 97, m: 8, w: 2, structured: false },
  none: { label: "No noise", n: 4, q: 97, m: 8, w: 0, structured: false },
  noisy: { label: "Too noisy", n: 8, q: 97, m: 16, w: 9, structured: false },
  tiny: { label: "Tiny", n: 2, q: 97, m: 6, w: 2, structured: false },
  kyber: {
    label: "Kyber-sized",
    n: 256,
    q: 3329,
    m: 512,
    w: 2,
    structured: true,
  },
};

function keygen({ n, q, m, w, structured }: Params, seed: number) {
  const r = rng(seed);
  const A: number[][] = [];
  if (structured) {
    for (let blk = 0; blk < m / n; blk++) {
      const a = Array.from({ length: n }, () => randInt(r, 0, q - 1));
      for (let i = 0; i < n; i++) {
        const row = new Array(n);
        for (let j = 0; j < n; j++) {
          const p = j + i;
          row[p % n] = Math.floor(p / n) % 2 ? mod(-a[j], q) : a[j];
        }
        A.push(row);
      }
    }
  } else
    for (let i = 0; i < m; i++)
      A.push(Array.from({ length: n }, () => randInt(r, 0, q - 1)));
  const s = Array.from({ length: n }, () => randInt(r, 0, q - 1));
  const b = A.map((row) => mod(dot(row, s) + randInt(r, -w, w), q));
  return { A, s, b };
}

type Attack = { elimination: boolean; brute: string; bruteWon: boolean };

function attack(p: Params, A: number[][], b: number[], s: number[]): Attack {
  const { n, q, m, w } = p;
  let guess = eliminate(A, b, q, 0);
  if (!guess && m >= 2 * n) guess = eliminate(A, b, q, n);
  const elimination = !!guess && guess.every((v, i) => v === s[i]);

  const lg = n * Math.log10(q);
  if (lg > 5.4) {
    const secs = lg - 9;
    const years = secs - 7.5;
    const time =
      secs < 0
        ? "under a second"
        : secs < 1.8
          ? `about ${Math.round(10 ** secs)} seconds`
          : secs < 3.6
            ? `about ${Math.round(10 ** secs / 60)} minutes`
            : secs < 4.9
              ? `about ${Math.round(10 ** secs / 3600)} hours`
              : years < 0
                ? `about ${fmt(Math.round(10 ** secs / 86400))} days`
                : years < 4
                  ? `about ${fmt(Math.round(10 ** years))} years`
                  : `about 10${superscript(Math.round(years))} years`;
    const feasible = years < 0;
    return {
      elimination,
      bruteWon: feasible,
      brute: feasible
        ? `not run here, but 10${superscript(Math.round(lg))} guesses take ${time} at a billion a second`
        : `out of reach: 10${superscript(Math.round(lg))} guesses, ${time} at a billion a second`,
    };
  }
  const g = new Array(n).fill(0);
  const rows = Math.min(m, n + 6);
  let hits = 0;
  let hit: number[] = [];
  for (let c = 0; c < q ** n && hits <= 50; c++) {
    let x = c;
    for (let j = 0; j < n; j++) {
      g[j] = x % q;
      x = Math.floor(x / q);
    }
    let ok = true;
    for (let i = 0; i < rows && ok; i++)
      if (Math.abs(centered(b[i] - dot(A[i], g), q)) > w) ok = false;
    if (ok) {
      hits++;
      hit = g.slice();
    }
  }
  const won = hits === 1 && hit.every((v, i) => v === s[i]);
  return {
    elimination,
    bruteWon: won,
    brute: won
      ? `recovered the key after ${fmt(q ** n)} guesses`
      : hits > 1
        ? `inconclusive: ${hits > 50 ? "over 50" : hits} guesses fit the noise`
        : "failed: no guess fits",
  };
}

const size = (bytes: number) =>
  bytes < 1024
    ? `${fmt(Math.round(bytes))} B`
    : bytes < 1048576
      ? `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`
      : `${(bytes / 1048576).toFixed(1)} MB`;

const printable = (c: number) =>
  String.fromCharCode(c >= 32 && c < 127 ? c : 63);

export default function Playground() {
  const [preset, setPreset] = useState("toy");
  const [w, setW] = useState(PRESETS.toy.w);
  const [structured, setStructured] = useState(false);
  const [seed, setSeed] = useState(102);
  const [message, setMessage] = useState("HELLO");

  const base = PRESETS[preset];
  const wMax = Math.max(4, Math.floor(base.q / 6));
  const m = structured ? Math.ceil(base.m / base.n) * base.n : base.m;
  const p: Params = { ...base, w: Math.min(w, wMax), m, structured };

  const key = useMemo(
    () => keygen(p, seed),
    [p.n, p.q, p.m, p.w, p.structured, seed],
  );
  const atk = useMemo(() => attack(p, key.A, key.b, key.s), [key]);

  const bytes = [...message].map((ch) => ch.charCodeAt(0) & 255);
  const cts = useMemo(() => {
    const r = rng(seed + 7);
    const half = Math.floor(p.q / 2);
    return bytes.flatMap((code) =>
      Array.from({ length: 8 }, (_, k) => {
        const bit = (code >> (7 - k)) & 1;
        const u = new Array(p.n).fill(0);
        let v = bit * half;
        for (let i = 0; i < p.m; i++)
          if (r() < 0.5) {
            for (let j = 0; j < p.n; j++) u[j] += key.A[i][j];
            v += key.b[i];
          }
        const res = mod(
          mod(v, p.q) -
            dot(
              u.map((x) => mod(x, p.q)),
              key.s,
            ),
          p.q,
        );
        return {
          bit,
          res,
          read: Math.abs(centered(res, p.q)) < p.q / 4 ? 0 : 1,
        };
      }),
    );
  }, [key, message]);
  const received = bytes.map((_, i) =>
    cts.slice(i * 8, i * 8 + 8).reduce((c, ct) => c * 2 + ct.read, 0),
  );
  const flipped = cts.filter((c) => c.read !== c.bit).length;

  const bits = Math.ceil(Math.log2(p.q));
  const pkBytes = ((p.structured ? 2 * p.m : p.m * p.n + p.m) * bits) / 8;
  const ctBytes = ((p.n + 1) * bits * cts.length) / 8;

  const choose = (k: string) => {
    setPreset(k);
    setW(PRESETS[k].w);
    setStructured(PRESETS[k].structured);
  };

  return (
    <div>
      <Row>
        {Object.entries(PRESETS).map(([k, { label }]) => (
          <Button key={k} pressed={preset === k} onClick={() => choose(k)}>
            {label}
          </Button>
        ))}
      </Row>
      <Controls>
        <label className="contents">
          <span className="font-pixel text-[11px] text-(--muted)">message</span>
          <input
            type="text"
            maxLength={10}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            spellCheck={false}
            autoComplete="off"
            className="my-1 border border-(--rule) bg-(--bg) px-2 py-1 font-mono text-[15px] outline-none focus:border-(--fg)"
          />
          <span />
        </label>
        <Slider
          label="noise ±"
          value={p.w}
          min={0}
          max={wMax}
          onChange={setW}
        />
      </Controls>
      <Row>
        <Button pressed={structured} onClick={() => setStructured(!structured)}>
          Structured
        </Button>
        <Button onClick={() => setSeed(seed + 1)}>New keys</Button>
      </Row>

      <div className="mt-6 grid grid-cols-[max-content_1fr] items-center gap-x-4 gap-y-2">
        <span className="font-pixel text-[11px] text-(--muted)">sent</span>
        <span className="font-mono text-[22px] tracking-[0.2em]">
          {message || " "}
        </span>
        <span className="font-pixel text-[11px] text-(--muted)">received</span>
        <span className="font-mono text-[22px] tracking-[0.2em]">
          {received.map((c, i) =>
            c === bytes[i] ? (
              <span key={i}>{printable(c)}</span>
            ) : (
              <span key={i} className="bg-(--accent) text-(--code-bg)">
                {printable(c)}
              </span>
            ),
          )}
          {!received.length && " "}
        </span>
      </div>
      <Dials cts={cts} q={p.q} />

      <dl className="mt-6 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1.5 border-t border-(--rule) pt-4 text-[15px] leading-snug">
        <Stat label="setup">
          n = {p.n}, q = {fmt(p.q)}, {fmt(p.m)} equations
        </Stat>
        <Stat label="sizes">
          public key {size(pkBytes)}, message {size(ctBytes)}
        </Stat>
        <Stat label="decryption">
          {flipped ? (
            <span className="text-(--accent-text)">
              {flipped} of {cts.length} bits flipped
            </span>
          ) : (
            "arrives intact"
          )}
          <span className="text-(--muted)">
            {" "}
            · expected failures {failureRate(p.w, p.m, p.q)}
          </span>
        </Stat>
        <Stat label="elimination">
          {atk.elimination ? (
            <span className="text-(--accent-text)">recovered the key</span>
          ) : (
            "failed"
          )}
        </Stat>
        <Stat label="brute force">
          {atk.bruteWon ? (
            <span className="text-(--accent-text)">{atk.brute}</span>
          ) : (
            atk.brute
          )}
        </Stat>
      </dl>
    </div>
  );
}

function Stat({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <dt className="pt-1 font-pixel text-[11px] text-(--muted)">{label}</dt>
      <dd>{children}</dd>
    </>
  );
}

/** One tiny dial per ciphertext, eight per character. */
function Dials({
  cts,
  q,
}: {
  cts: { bit: number; res: number; read: number }[];
  q: number;
}) {
  const d = 22;
  const perRow = 40; // five characters
  const rows = Math.max(1, Math.ceil(cts.length / perRow));
  const W = perRow * d + (perRow / 8 - 1) * 8;
  return (
    <svg viewBox={`0 0 ${W} ${rows * (d + 6)}`} className="mt-4 block w-full">
      {cts.map((ct, i) => {
        const col = i % perRow;
        const cx = col * d + Math.floor(col / 8) * 8 + d / 2;
        const cy = Math.floor(i / perRow) * (d + 6) + d / 2;
        const r = d / 2 - 3;
        const [x, y] = polar(cx, cy, r, ct.res, q);
        const bad = ct.read !== ct.bit;
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--rule)" />
            <circle
              cx={x}
              cy={y}
              r={bad ? 3 : 2.2}
              fill={bad ? "var(--accent)" : "var(--fg)"}
              fillOpacity={bad ? 1 : ct.bit ? 0.4 : 1}
            />
          </g>
        );
      })}
    </svg>
  );
}
