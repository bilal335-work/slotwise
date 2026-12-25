"use client";

import * as React from "react";

export type MeadowMound = [number, number, number];

export type MeadowLayer = {
  base: number;
  mounds: MeadowMound[];
  size: [number, number];
  density: number;
  band: number;
  haze: number;
  straws: number;
  wobble: number;
  petals?: boolean;
};

export type MeadowColors = {
  flowers: string[];
  sky: string;
  straw: string[];
};

type MeadowFloret = {
  t: 0;
  x: number;
  y: number;
  r: number;
  c: string;
  h: string;
  k: string;
  p: boolean;
  a: number;
};

type MeadowStraw = {
  t: 1;
  x: number;
  y: number;
  x2: number;
  y2: number;
  cx: number;
  cy: number;
  w: number;
  c: string;
  head: boolean;
};

type MeadowItem = MeadowFloret | MeadowStraw;

type MeadowPaint = {
  W: number;
  H: number;
  ridge: number[][];
  top: number;
  fill: string[];
  items: MeadowItem[];
};

export const ROSE_PALETTE = {
  flowers: ["#3a0d22", "#6d1c45", "#ad4278", "#e38bb3", "#f8d0e1", "#fff6fa"],
  sky: ["#e6c0d1", "#f3dde7", "#fbf3f6"],
  metal: ["#ffffff", "#f8e2ec", "#dba5bd", "#a2607f", "#efc6d8", "#fff3f8", "#c48aa5"],
  deep: "#3a1b2d",
  wash: "#f3d8e4",
  wash2: "#faf0f4",
  accent: "#ad4278",
};

export const STRAW_COLORS = ["#dccb9f", "#9c8657"];

export function clamp(v: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, v));
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex: string): number[] {
  let h = hex.trim().replace(/^#/, "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  if (h.length !== 6 || Number.isNaN(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(rgb: number[]): string {
  return (
    "#" +
    rgb
      .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0"))
      .join("")
  );
}

export function mixHex(a: string, b: string, t: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  const k = clamp(t, 0, 1);
  return rgbToHex([
    x[0] + (y[0] - x[0]) * k,
    x[1] + (y[1] - x[1]) * k,
    x[2] + (y[2] - x[2]) * k,
  ]);
}

function ramp(stops: string[], t: number): string {
  if (!stops.length) return "#000000";
  if (stops.length === 1) return stops[0];
  const f = clamp(t, 0, 1) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(f));
  return mixHex(stops[i], stops[i + 1], f - i);
}

function ridgeAt(
  x: number,
  W: number,
  H: number,
  L: MeadowLayer,
  phase: number,
  s: number
): number {
  const base = L.base * H;
  let top = base;
  for (const m of L.mounds) {
    const u = (x - m[0] * W) / Math.max(1, m[1] * W);
    if (u <= -1 || u >= 1) continue;
    top = Math.min(top, base - m[2] * H * Math.pow(1 - u * u, 0.7));
  }
  const q = x / s;
  const n =
    Math.sin(q * 0.031 + phase) * 0.5 +
    Math.sin(q * 0.077 + phase * 2.3) * 0.3 +
    Math.sin(q * 0.19 + phase * 4.1) * 0.2;
  return top + n * L.wobble * H;
}

function buildMeadow(
  L: MeadowLayer,
  W: number,
  H: number,
  seed: number,
  colors: MeadowColors
): MeadowPaint {
  const rnd = mulberry32(seed);
  const s = clamp(W / 1200, 0.6, 1.4);
  const phase = rnd() * 100;
  const ridge = (x: number) => ridgeAt(x, W, H, L, phase, s);
  const haze = (c: string, d: number) =>
    L.haze > 0 ? mixHex(c, colors.sky, L.haze * (1 - d * 0.35)) : c;
  const LEVELS = 48;
  const shades: string[] = [];
  const lights: string[] = [];
  const darks: string[] = [];
  for (let i = 0; i < LEVELS; i++) {
    const c = ramp(colors.flowers, i / (LEVELS - 1));
    shades.push(c);
    lights.push(mixHex(c, "#ffffff", 0.3));
    darks.push(mixHex(c, colors.flowers[0], 0.35));
  }

  const ridgePts: number[][] = [];
  let top = H;
  for (let x = -12; x <= W + 12; x += 6) {
    const y = ridge(x);
    ridgePts.push([x, y]);
    top = Math.min(top, y);
  }

  const r0 = L.size[0] * s;
  const r1 = L.size[1] * s;
  const rm = (r0 + r1) / 2;
  const band = L.band * s;
  let area = 0;
  for (const p of ridgePts) {
    area += Math.max(0, Math.min(band, H - p[1]) + r1 * 1.4) * 6;
  }
  const n = Math.min(42000, Math.round((L.density * area) / (Math.PI * rm * rm)));
  const items: MeadowItem[] = [];
  const grow = L.petals ? 1.5 : 1;
  const cr0 = 24 * s * grow;
  const cr1 = 62 * s * grow;
  const clumps: number[][] = [];
  const kc = Math.min(
    900,
    Math.round((area / (Math.PI * Math.pow((cr0 + cr1) / 2, 2))) * 2.4)
  );
  for (let i = 0; i < kc; i++) {
    const x = rnd() * (W + 60) - 30;
    const rg = ridge(x);
    clumps.push([
      x,
      rg + rnd() * (Math.max(0, Math.min(band, H - rg)) + 10 * s),
      cr0 + (cr1 - cr0) * rnd(),
    ]);
  }
  let guard = n * 8;
  let count = 0;
  while (count < n && guard-- > 0) {
    const x = rnd() * (W + 24) - 12;
    const rg = ridge(x);
    const depth = Math.max(0, Math.min(band, H - rg));
    const y = rg - r1 * 1.4 + rnd() * (depth + r1 * 1.4);
    const d = clamp(
      (y - rg) / Math.max(40 * s, Math.min(H - rg, band) * 0.95),
      0,
      1
    );
    const r =
      (r0 + (r1 - r0) * Math.pow(rnd(), 1.7)) *
      (1 + d * (L.petals ? 0.45 : 0.2));
    if (y < rg - r * (0.3 + rnd() * 0.9)) continue;
    const slope = (ridge(x - 8 * s) - ridge(x + 8 * s)) / (16 * s);
    let dome = 0;
    let lit = 0;
    for (const c of clumps) {
      const dx = x - c[0];
      const dy = y - c[1];
      if (dx > c[2] || dx < -c[2] || dy > c[2] || dy < -c[2]) continue;
      const q = (dx * dx + dy * dy) / (c[2] * c[2]);
      if (q >= 1) continue;
      const hh = Math.sqrt(1 - q);
      if (hh > dome) {
        dome = hh;
        lit = clamp((-0.55 * dx - 0.83 * dy) / c[2], -1, 1);
      }
    }
    const lum = dome * (0.45 + (lit * 0.5 + 0.5) * 0.55);
    const glow = Math.exp(-Math.max(0, y - rg) / (22 * s));
    let b =
      0.22 +
      lum * 0.72 +
      glow * 0.2 -
      d * 0.16 +
      clamp(slope, -1, 1) * 0.12 +
      (rnd() - 0.5) * 0.2;
    if (lum > 0.55 && rnd() < 0.035) b += 0.22;
    const idx = Math.round(clamp(b, 0, 1) * (LEVELS - 1));
    items.push({
      t: 0,
      x,
      y,
      r,
      c: haze(shades[idx], d),
      h: haze(lights[idx], d),
      k: haze(darks[idx], d),
      p: !!L.petals && r > 2.2,
      a: rnd() * Math.PI,
    });
    count++;
  }

  for (let i = 0; i < L.straws; i++) {
    const x = rnd() * W;
    if (ridge(x) > H - 6 * s) continue;
    const y = ridge(x) + (3 + rnd() * 16) * s;
    const len = (14 + rnd() * 38) * s * (L.petals ? 1.3 : 1);
    const lean = (rnd() - 0.5) * 0.9;
    const x2 = x + Math.sin(lean) * len;
    const y2 = y - Math.cos(lean) * len;
    const bow = (rnd() - 0.5) * len * 0.35;
    items.push({
      t: 1,
      x,
      y,
      x2,
      y2,
      cx: (x + x2) / 2 + bow,
      cy: (y + y2) / 2,
      w: (0.5 + rnd() * 0.9) * s * (L.petals ? 1.3 : 1),
      c: haze(mixHex(colors.straw[0], colors.straw[1], rnd()), 0),
      head: rnd() < 0.4,
    });
  }

  items.sort((p, q) => p.y - q.y);
  return {
    W,
    H,
    ridge: ridgePts,
    top,
    fill: [haze(ramp(colors.flowers, 0.32), 0), haze(ramp(colors.flowers, 0.1), 1)],
    items,
  };
}

function paintMeadow(ctx: CanvasRenderingContext2D, m: MeadowPaint) {
  const g = ctx.createLinearGradient(0, m.top, 0, m.H);
  g.addColorStop(0, m.fill[0]);
  g.addColorStop(1, m.fill[1]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(m.ridge[0][0], m.H + 2);
  for (const p of m.ridge) ctx.lineTo(p[0], p[1] + 3);
  ctx.lineTo(m.ridge[m.ridge.length - 1][0], m.H + 2);
  ctx.closePath();
  ctx.fill();
  ctx.lineCap = "round";
  const TAU = Math.PI * 2;
  for (const it of m.items) {
    if (it.t === 1) {
      ctx.strokeStyle = it.c;
      ctx.lineWidth = it.w;
      ctx.beginPath();
      ctx.moveTo(it.x, it.y);
      ctx.quadraticCurveTo(it.cx, it.cy, it.x2, it.y2);
      ctx.stroke();
      if (it.head) {
        ctx.fillStyle = it.c;
        ctx.beginPath();
        ctx.ellipse(
          it.x2,
          it.y2,
          it.w * 1.3,
          it.w * 3.4,
          Math.atan2(it.y2 - it.cy, it.x2 - it.cx) + Math.PI / 2,
          0,
          TAU
        );
        ctx.fill();
      }
      continue;
    }
    const { x, y, r } = it;
    if (it.p) {
      ctx.fillStyle = it.k;
      ctx.beginPath();
      ctx.arc(x + r * 0.15, y + r * 0.35, r * 0.95, 0, TAU);
      ctx.fill();
      ctx.fillStyle = it.c;
      ctx.beginPath();
      for (let j = 0; j < 5; j++) {
        const a = it.a + (j * TAU) / 5;
        const px = x + Math.cos(a) * r * 0.52;
        const py = y + Math.sin(a) * r * 0.46;
        ctx.moveTo(px + r * 0.47, py);
        ctx.arc(px, py, r * 0.47, 0, TAU);
      }
      ctx.fill();
      ctx.fillStyle = it.h;
      ctx.beginPath();
      ctx.arc(x - r * 0.1, y - r * 0.12, r * 0.24, 0, TAU);
      ctx.fill();
    } else {
      ctx.fillStyle = it.c;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      if (r > 1.6) {
        ctx.fillStyle = it.h;
        ctx.beginPath();
        ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.34, 0, TAU);
        ctx.fill();
      }
    }
  }
}

export const HERO_LAYERS: MeadowLayer[] = [
  {
    base: 0.71,
    mounds: [
      [0.06, 0.16, 0.1],
      [0.3, 0.18, 0.065],
      [0.55, 0.2, 0.05],
      [0.78, 0.17, 0.09],
      [0.98, 0.14, 0.13],
    ],
    size: [1.3, 2.5],
    density: 1.15,
    band: 70,
    haze: 0.42,
    straws: 14,
    wobble: 0.012,
  },
  {
    base: 0.81,
    mounds: [
      [0.0, 0.2, 0.17],
      [0.2, 0.16, 0.13],
      [0.44, 0.15, 0.08],
      [0.64, 0.17, 0.12],
      [0.92, 0.2, 0.17],
    ],
    size: [1.9, 3.5],
    density: 1.2,
    band: 130,
    haze: 0.16,
    straws: 30,
    wobble: 0.016,
  },
  {
    base: 0.95,
    mounds: [
      [0.1, 0.15, 0.1],
      [0.31, 0.15, 0.24],
      [0.52, 0.12, 0.08],
      [0.7, 0.13, 0.13],
      [0.87, 0.15, 0.28],
    ],
    size: [2.2, 4.6],
    density: 1.35,
    band: 999,
    haze: 0,
    straws: 40,
    wobble: 0.02,
    petals: true,
  },
];

export const CTA_LAYERS: MeadowLayer[] = [
  {
    base: 0.72,
    mounds: [
      [0.12, 0.2, 0.08],
      [0.45, 0.2, 0.05],
      [0.8, 0.22, 0.1],
    ],
    size: [1.3, 2.5],
    density: 1.1,
    band: 70,
    haze: 0.42,
    straws: 10,
    wobble: 0.012,
  },
  {
    base: 0.84,
    mounds: [
      [0.05, 0.18, 0.14],
      [0.3, 0.18, 0.09],
      [0.6, 0.15, 0.08],
      [0.9, 0.2, 0.15],
    ],
    size: [1.9, 3.5],
    density: 1.2,
    band: 130,
    haze: 0.16,
    straws: 24,
    wobble: 0.016,
  },
  {
    base: 0.97,
    mounds: [
      [0.16, 0.16, 0.14],
      [0.42, 0.14, 0.07],
      [0.74, 0.14, 0.2],
      [0.98, 0.14, 0.12],
    ],
    size: [2.6, 5.2],
    density: 1.25,
    band: 999,
    haze: 0,
    straws: 30,
    wobble: 0.02,
    petals: true,
  },
];

export const CARD_LAYER: MeadowLayer = {
  base: 1.08,
  mounds: [
    [0.7, 0.2, 0.78],
    [0.94, 0.16, 0.66],
    [0.5, 0.1, 0.36],
  ],
  size: [2.2, 4.4],
  density: 1.25,
  band: 999,
  haze: 0,
  straws: 16,
  wobble: 0.03,
  petals: true,
};

export const ART_LAYER: MeadowLayer = {
  base: 0.62,
  mounds: [
    [0.08, 0.2, 0.36],
    [0.36, 0.2, 0.12],
    [0.66, 0.2, 0.2],
    [0.95, 0.2, 0.42],
  ],
  size: [2.2, 4.2],
  density: 1.25,
  band: 999,
  haze: 0,
  straws: 22,
  wobble: 0.03,
  petals: true,
};

export function MeadowCanvas({
  layer,
  seed,
  colors,
  className,
  style,
}: {
  layer: MeadowLayer;
  seed: number;
  colors: MeadowColors;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = React.useRef<HTMLCanvasElement | null>(null);
  const [drawn, setDrawn] = React.useState(false);
  const key = colors.flowers.join("") + colors.sky + colors.straw.join("");
  const latest = React.useRef(colors);
  latest.current = colors;

  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    let last = "";
    let timer = 0;
    const draw = () => {
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!w || !h) return;
      const sig = `${w}x${h}${key}`;
      if (sig === last) return;
      last = sig;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      paintMeadow(ctx, buildMeadow(layer, w, h, seed, latest.current));
      setDrawn(true);
    };
    draw();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(draw, last ? 140 : 0);
    });
    ro.observe(cv);
    return () => {
      ro.disconnect();
      window.clearTimeout(timer);
    };
  }, [key, layer, seed]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`lml-canvas ${className || ""}`}
      data-drawn={drawn ? "true" : "false"}
      style={style}
    />
  );
}

function useSvgId() {
  return "lml" + React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
}

export function Coin({
  metal,
  tint,
  k = 0.8,
  side = 1,
  thick = 0.17,
  className,
  style,
}: {
  metal: string[];
  tint: string;
  k?: number;
  side?: 1 | -1;
  thick?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const id = useSvgId();
  const r = 50;
  const rx = r * k;
  const steps = 16;
  const dx = side * thick * r;
  const ref = (s: string) => `url(#${id}${s})`;
  const rim: React.ReactNode[] = [];
  for (let i = steps; i >= 1; i--) {
    rim.push(
      <ellipse
        key={i}
        cx={(dx * i) / steps}
        cy={0}
        rx={rx}
        ry={r}
        fill={ref("r")}
        stroke={metal[i % 2 ? 1 : 3]}
        strokeWidth={0.7}
        strokeDasharray="1.1 1.6"
        strokeOpacity={0.7}
      />
    );
  }
  return (
    <svg
      viewBox="-64 -58 128 116"
      className={`lml-svg ${className || ""}`}
      style={style}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}f`} x1="0.1" y1="0" x2="0.85" y2="1">
          <stop offset="0" stopColor={metal[0]} />
          <stop offset="0.2" stopColor={metal[1]} />
          <stop offset="0.42" stopColor={metal[2]} />
          <stop offset="0.53" stopColor={metal[3]} />
          <stop offset="0.66" stopColor={metal[4]} />
          <stop offset="0.84" stopColor={metal[5]} />
          <stop offset="1" stopColor={metal[6]} />
        </linearGradient>
        <linearGradient id={`${id}i`} x1="0.9" y1="0" x2="0.15" y2="1">
          <stop offset="0" stopColor={metal[5]} />
          <stop offset="0.35" stopColor={metal[2]} />
          <stop offset="0.6" stopColor={metal[1]} />
          <stop offset="1" stopColor={metal[3]} />
        </linearGradient>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={metal[4]} />
          <stop offset="0.35" stopColor={metal[3]} />
          <stop offset="0.6" stopColor={metal[1]} />
          <stop offset="1" stopColor={metal[6]} />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.5" stopColor={metal[2]} stopOpacity="0.4" />
          <stop offset="1" stopColor={metal[3]} stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.45" stopColor={tint} stopOpacity="0" />
          <stop offset="1" stopColor={tint} stopOpacity="0.55" />
        </linearGradient>
        <radialGradient id={`${id}s`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {rim}
      <ellipse rx={rx} ry={r} fill={ref("f")} />
      <ellipse rx={rx * 0.84} ry={r * 0.84} fill={ref("i")} opacity={0.55} />
      <ellipse rx={rx * 0.84} ry={r * 0.84} fill="none" stroke={ref("g")} strokeWidth={2.4} />
      <ellipse rx={rx} ry={r} fill={ref("m")} />
      <ellipse
        cx={-rx * 0.32}
        cy={-r * 0.42}
        rx={rx * 0.42}
        ry={r * 0.16}
        fill={ref("s")}
        transform={`rotate(-32 ${-rx * 0.32} ${-r * 0.42})`}
      />
      <ellipse rx={rx - 0.4} ry={r - 0.4} fill="none" stroke="#ffffff" strokeOpacity={0.65} strokeWidth={0.8} />
    </svg>
  );
}

export function HeroCoin({
  variant,
  metal,
  tint,
  popLabel,
  reduced,
}: {
  variant: "a" | "b";
  metal: string[];
  tint: string;
  popLabel: string;
  reduced: boolean;
}) {
  const [spin, setSpin] = React.useState(0);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const flip = () => {
    setSpin((n) => n + 1);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setSpin(0);
      timerRef.current = null;
    }, 1700);
  };

  return (
    <button
      type="button"
      className={`lml-coin lml-coin--${variant}`}
      data-spin={spin > 0 && !reduced ? "true" : "false"}
      aria-label={`Flip deposit token — ${popLabel}`}
      onClick={flip}
    >
      <span className="lml-coinbody">
        <Coin
          key={spin}
          metal={metal}
          tint={tint}
          k={variant === "a" ? 0.82 : 0.66}
          side={variant === "a" ? 1 : -1}
          thick={variant === "a" ? 0.14 : 0.2}
        />
      </span>
      {spin > 0 ? (
        <span key={`p${spin}`} className="lml-coinpop">
          {popLabel}
        </span>
      ) : null}
    </button>
  );
}

export function Pollen({ seed, count }: { seed: number; count: number }) {
  const dots = React.useMemo(() => {
    const rnd = mulberry32(seed);
    const out: React.CSSProperties[] = [];
    for (let i = 0; i < count; i++) {
      const size = 2 + rnd() * 3;
      out.push({
        left: `${(4 + rnd() * 92).toFixed(1)}%`,
        bottom: `${(10 + rnd() * 26).toFixed(1)}%`,
        width: size,
        height: size,
        animationDuration: `${(8 + rnd() * 8).toFixed(1)}s`,
        animationDelay: `${(-rnd() * 14).toFixed(1)}s`,
      });
    }
    return out;
  }, [seed, count]);
  return (
    <div className="lml-pollen" aria-hidden="true">
      {dots.map((s, i) => (
        <i key={i} style={s} />
      ))}
    </div>
  );
}

export function ArrowIcon({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} className="lml-svg" aria-hidden="true">
      <path
        d="M2.5 8h10.5M9 3.8 13.2 8 9 12.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Coneflower({
  pal,
  className,
}: {
  pal: { petal: string[]; stem: string[]; cone: string[] };
  className?: string;
}) {
  const id = useSvgId();
  const cx = 104;
  const cy = 108;
  const petals: { d: string; front: boolean; o: number }[] = [];
  const N = 15;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2 + 0.2;
    const ca = Math.cos(t);
    const sa = Math.sin(t);
    const bx = cx + ca * 20;
    const by = cy + sa * 7;
    const len = 52 + (i % 3) * 5;
    const tx = bx + ca * len * 0.92;
    const ty = by + 34 + sa * 12 + Math.abs(ca) * 6;
    const nx = -(ty - by);
    const ny = tx - bx;
    const nl = Math.hypot(nx, ny) || 1;
    const w = 7.5;
    const ox = (nx / nl) * w;
    const oy = (ny / nl) * w;
    const mx = (bx + tx) / 2 - ca * 2;
    const my = (by + ty) / 2 - 10;
    const d =
      `M${(bx - ox * 0.35).toFixed(1)} ${(by - oy * 0.35).toFixed(1)}` +
      `Q${(mx - ox).toFixed(1)} ${(my - oy).toFixed(1)} ${(tx - ox * 0.3).toFixed(1)} ${(ty - oy * 0.3).toFixed(1)}` +
      `L${tx.toFixed(1)} ${(ty + 2).toFixed(1)}` +
      `L${(tx + ox * 0.3).toFixed(1)} ${(ty + oy * 0.3).toFixed(1)}` +
      `Q${(mx + ox).toFixed(1)} ${(my + oy).toFixed(1)} ${(bx + ox * 0.35).toFixed(1)} ${(by + oy * 0.35).toFixed(1)}Z`;
    petals.push({ d, front: sa > -0.15, o: 0.82 + ((i * 7) % 5) * 0.045 });
  }
  const seeds: React.ReactNode[] = [];
  for (let i = 0; i < 70; i++) {
    const a = i * 2.39996;
    const rr = Math.sqrt(i / 70);
    const x = cx + Math.cos(a) * rr * 22;
    const y = cy - 6 + Math.sin(a) * rr * 13 - (1 - rr) * 6;
    seeds.push(
      <path
        key={i}
        d={`M${(x - 1.6).toFixed(1)} ${(y + 1).toFixed(1)}L${x.toFixed(1)} ${(y - 2.6).toFixed(1)}L${(x + 1.6).toFixed(1)} ${(y + 1).toFixed(1)}Z`}
        fill={i % 4 ? pal.cone[0] : pal.cone[1]}
        opacity={0.6 + rr * 0.4}
      />
    );
  }
  return (
    <svg viewBox="0 0 210 380" className={`lml-svg ${className || ""}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.petal[0]} />
          <stop offset="0.55" stopColor={pal.petal[1]} />
          <stop offset="1" stopColor={pal.petal[2]} />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.petal[0]} />
          <stop offset="1" stopColor={pal.petal[1]} />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={pal.stem[0]} />
          <stop offset="1" stopColor={pal.stem[1]} />
        </linearGradient>
        <radialGradient id={`${id}c`} cx="0.42" cy="0.32" r="0.7">
          <stop offset="0" stopColor={pal.cone[0]} />
          <stop offset="0.55" stopColor={pal.cone[1]} />
          <stop offset="1" stopColor={pal.cone[2]} />
        </radialGradient>
      </defs>
      <path d="M100 380C98 300 112 230 106 120" fill="none" stroke={`url(#${id}s)`} strokeWidth="5" strokeLinecap="round" />
      <path d="M103 268C82 252 62 254 50 262C68 270 86 272 103 268Z" fill={`url(#${id}s)`} opacity="0.9" />
      {petals.filter((p) => !p.front).map((p, i) => (
        <path key={`b${i}`} d={p.d} fill={`url(#${id}b)`} opacity={p.o * 0.85} />
      ))}
      <ellipse cx={cx} cy={cy - 2} rx={24} ry={17} fill={`url(#${id}c)`} />
      {seeds}
      {petals.filter((p) => p.front).map((p, i) => (
        <path key={`f${i}`} d={p.d} fill={`url(#${id}p)`} opacity={p.o} />
      ))}
    </svg>
  );
}

export function TempleArt({ c }: { c: string[] }) {
  const id = useSvgId();
  const cols = [96, 148, 212, 264];
  return (
    <svg viewBox="0 0 360 270" className="lml-svg lml-art" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}col`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={c[2]} />
          <stop offset="0.12" stopColor={c[0]} />
          <stop offset="0.24" stopColor={c[1]} />
          <stop offset="0.36" stopColor={c[0]} />
          <stop offset="0.5" stopColor={c[1]} />
          <stop offset="0.62" stopColor={c[0]} />
          <stop offset="0.76" stopColor={c[1]} />
          <stop offset="0.88" stopColor={c[2]} />
          <stop offset="1" stopColor={c[3]} />
        </linearGradient>
        <linearGradient id={`${id}v`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c[0]} />
          <stop offset="1" stopColor={c[1]} />
        </linearGradient>
        <linearGradient id={`${id}side`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={c[1]} />
          <stop offset="1" stopColor={c[2]} />
        </linearGradient>
        <radialGradient id={`${id}sh`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={c[3]} stopOpacity="0.45" />
          <stop offset="1" stopColor={c[3]} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="190" cy="250" rx="170" ry="22" fill={`url(#${id}sh)`} />
      <path d="M36 236H318L336 224H54Z" fill={c[0]} />
      <path d="M36 236H318V254H36Z" fill={`url(#${id}v)`} />
      <path d="M318 236L336 224V242L318 254Z" fill={`url(#${id}side)`} />
      <path d="M52 220H302L318 210H68Z" fill={c[0]} />
      <path d="M52 220H302V236H52Z" fill={`url(#${id}v)`} />
      <path d="M302 220L318 210V224L302 236Z" fill={`url(#${id}side)`} />
      <path d="M66 205H290L304 196H80Z" fill={c[0]} />
      <path d="M66 205H290V220H66Z" fill={`url(#${id}v)`} />
      <path d="M290 205L304 196V210L290 220Z" fill={`url(#${id}side)`} />
      <path d="M84 100H290V196H84Z" fill={c[2]} opacity="0.55" />
      {cols.map((x) => (
        <g key={x}>
          <rect x={x - 12} y={104} width={24} height={92} fill={`url(#${id}col)`} />
          <rect x={x - 16} y={188} width={32} height={8} rx={1.5} fill={c[0]} />
          <rect x={x - 16} y={193} width={32} height={3} fill={c[2]} opacity="0.6" />
          <rect x={x - 17} y={98} width={34} height={7} rx={2} fill={c[0]} />
          <rect x={x - 14} y={104} width={28} height={3} fill={c[2]} opacity="0.55" />
        </g>
      ))}
      <path d="M60 80H300L316 70H76Z" fill={c[0]} />
      <path d="M60 80H300V98H60Z" fill={`url(#${id}v)`} />
      <path d="M300 80L316 70V88L300 98Z" fill={`url(#${id}side)`} />
      <path d="M60 92H300" stroke={c[2]} strokeWidth="1.2" opacity="0.6" />
      <path d="M58 74L180 22L302 74Z" fill={c[0]} />
      <path d="M78 70L180 32L282 70Z" fill={c[1]} />
      <path d="M302 74L318 66V70L302 78Z" fill={`url(#${id}side)`} />
      <path d="M58 74L180 22L302 74" fill="none" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.4" />
    </svg>
  );
}

export function BlocksArt({ c, accent }: { c: string[]; accent: string }) {
  const cube = (x: number, y: number, s: number, key: string, glyph?: boolean) => {
    const h = s * 0.5;
    return (
      <g key={key}>
        <path d={`M${x} ${y}l${s} ${-h}l${s} ${h}l${-s} ${h}Z`} fill={c[0]} />
        <path d={`M${x} ${y}l${s} ${h}v${s * 1.05}l${-s} ${-h}Z`} fill={c[1]} />
        <path d={`M${x + s} ${y + h}l${s} ${-h}v${s * 1.05}l${-s} ${h}Z`} fill={c[2]} />
        {glyph ? (
          <g transform={`matrix(1 0.5 0 1 ${x + s * 0.14} ${y + s * 0.78})`}>
            <text
              x={0}
              y={0}
              fontSize={s * 0.34}
              fontFamily="ui-monospace,SFMono-Regular,Menlo,monospace"
              fontWeight="700"
              fill={accent}
              opacity="0.88"
            >
              09:00
            </text>
          </g>
        ) : null}
      </g>
    );
  };
  return (
    <svg viewBox="0 0 360 270" className="lml-svg lml-art" aria-hidden="true">
      <ellipse cx="185" cy="246" rx="150" ry="20" fill={c[3]} opacity="0.25" />
      {cube(90, 112, 90, "a", true)}
      {cube(272, 150, 56, "b")}
      {cube(136, 66, 44, "c")}
      <g className="lml-floaty">{cube(286, 52, 24, "d")}</g>
      <g className="lml-floaty lml-floaty--b">{cube(40, 64, 20, "e")}</g>
      <g className="lml-floaty lml-floaty--c">
        <rect x="20" y="128" width="66" height="26" rx="13" fill={c[0]} />
        <text
          x="53"
          y="145"
          textAnchor="middle"
          fontSize="12"
          fontFamily="ui-monospace,SFMono-Regular,Menlo,monospace"
          fontWeight="700"
          fill={accent}
        >
          10m buf
        </text>
      </g>
    </svg>
  );
}

export function VaultArt({ metal, leaf }: { metal: string[]; leaf: string[] }) {
  const id = useSvgId();
  const coin = (x: number, y: number, key: string) => (
    <g key={key}>
      <path d={`M${x - 46} ${y}v10a46 13 0 0 0 92 0v-10Z`} fill={`url(#${id}e)`} />
      <path
        d={`M${x - 46} ${y}v10a46 13 0 0 0 92 0v-10Z`}
        fill="none"
        stroke={metal[3]}
        strokeOpacity="0.5"
        strokeWidth="0.8"
        strokeDasharray="1 1.8"
      />
      <ellipse cx={x} cy={y} rx={46} ry={13} fill={`url(#${id}t)`} />
      <ellipse cx={x} cy={y} rx={38} ry={10} fill="none" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1" />
    </g>
  );
  const stackA: React.ReactNode[] = [];
  for (let i = 0; i < 7; i++) stackA.push(coin(150, 226 - i * 12, `a${i}`));
  const stackB: React.ReactNode[] = [];
  for (let i = 0; i < 4; i++) stackB.push(coin(250, 232 - i * 12, `b${i}`));
  return (
    <svg viewBox="0 0 360 270" className="lml-svg lml-art" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={metal[3]} />
          <stop offset="0.3" stopColor={metal[1]} />
          <stop offset="0.55" stopColor={metal[0]} />
          <stop offset="0.8" stopColor={metal[2]} />
          <stop offset="1" stopColor={metal[3]} />
        </linearGradient>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={metal[0]} />
          <stop offset="0.45" stopColor={metal[1]} />
          <stop offset="0.7" stopColor={metal[2]} />
          <stop offset="1" stopColor={metal[5]} />
        </linearGradient>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={leaf[0]} />
          <stop offset="1" stopColor={leaf[1]} />
        </linearGradient>
      </defs>
      <ellipse cx="195" cy="246" rx="140" ry="18" fill={metal[3]} opacity="0.22" />
      {stackA}
      {stackB}
      <g className="lml-sprout">
        <path d="M150 154C150 130 148 112 152 92" fill="none" stroke={leaf[1]} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M151 120C128 118 112 102 110 84C132 86 148 100 151 120Z" fill={`url(#${id}l)`} />
        <path d="M152 104C170 96 186 78 188 58C166 62 152 80 152 104Z" fill={`url(#${id}l)`} />
        <path d="M151 119C138 110 126 99 117 89M152 103C162 92 172 80 182 66" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1" />
      </g>
      <g className="lml-twinkle" fill={metal[0]}>
        <path d="M232 150l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" />
        <path d="M92 168l1.5 4.5 4.5 1.5-4.5 1.5-1.5 4.5-1.5-4.5-4.5-1.5 4.5-1.5Z" />
      </g>
    </svg>
  );
}

export function SlotLockViz() {
  const pts: string[] = [];
  for (let i = 0; i <= 24; i++) {
    const y = 30 + Math.sin(i * 1.7) * (i < 5 ? 3 : 1.1) * Math.cos(i * 0.6);
    pts.push(`${(i * 5).toFixed(1)} ${y.toFixed(1)}`);
  }
  return (
    <svg viewBox="0 -2 120 64" className="lml-svg lml-peg" aria-hidden="true">
      <path d="M0 30H120" stroke="rgba(255,255,255,.28)" strokeDasharray="2 3" />
      <text x="0" y="16" fontSize="9" fill="rgba(255,255,255,.68)">
        0 conflicts
      </text>
      <path
        className="lml-pegline"
        d={`M${pts.join("L")}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle className="lml-pegdot" cx="120" cy="30" r="3" fill="currentColor" />
    </svg>
  );
}

export function ReminderQueueViz() {
  const [on, setOn] = React.useState(true);
  return (
    <div className="lml-auto">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Toggle 24h and 2h reminders"
        className="lml-switch"
        onClick={() => setOn((v) => !v)}
      />
      <span className="lml-autolabel">{on ? "24h · 2h on" : "Paused"}</span>
      <svg
        viewBox="-32 -32 64 64"
        className="lml-svg lml-orbit"
        data-on={on ? "true" : "false"}
        aria-hidden="true"
      >
        <circle r="24" fill="none" stroke="rgba(255,255,255,.22)" strokeDasharray="2 4" />
        <circle r="13" fill="none" stroke="rgba(255,255,255,.14)" />
        <circle cx="24" cy="0" r="3.4" fill="currentColor" />
        <circle cx="-12" cy="20.8" r="2.4" fill="currentColor" opacity=".7" />
        <circle cx="0" cy="-13" r="2" fill="currentColor" opacity=".55" />
      </svg>
    </div>
  );
}
