// Disegno del terreno in stile "pittorico" (provino C, rovine R3).
// Il terreno è statico: lo generiamo una volta come stringa SVG e lo inseriamo nel tavoliere.
import type { Coord, Terrain } from '../engine/types';
import { allCoords, terrainAt } from '../engine/map';
import { hexCorners, toPixel } from '../engine/hex';

/** Lato dell'esagono: tutte le coordinate dei disegni sono pensate per questo valore. */
export const HEX = 40;

type Pt = [number, number];

function hash(c: Coord, salt: number): number {
  let h = (c.col * 374761393 + c.row * 668265263 + salt * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function blob(cx: number, cy: number, r: number, n: number, rnd: () => number, jag = 0.3): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + rnd() * 0.3;
    const rr = r * (1 - jag + jag * rnd() * 2);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.85]);
  }
  return pts;
}

const P = (pts: Pt[], dx = 0, dy = 0) => pts.map(([x, y]) => `${(x + dx).toFixed(1)},${(y + dy).toFixed(1)}`).join(' ');

/** Contorno arrotondato: curve quadratiche tra i punti medi. */
function smooth(pts: Pt[], dx = 0, dy = 0): string {
  const m = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2 + dx, (a[1] + b[1]) / 2 + dy];
  const start = m(pts[pts.length - 1], pts[0]);
  let d = `M${start[0].toFixed(1)} ${start[1].toFixed(1)}`;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = m(p, pts[(i + 1) % pts.length]);
    d += ` Q${(p[0] + dx).toFixed(1)} ${(p[1] + dy).toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
  }
  return d + 'Z';
}

const MOTTLE = (id: string, freq: number, seed: number, rgb: number[], ch: 'R' | 'G', k: number) =>
  `<filter id="${id}" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="4" seed="${seed}"/>
    <feColorMatrix type="matrix" values="0 0 0 0 ${rgb[0]}  0 0 0 0 ${rgb[1]}  0 0 0 0 ${rgb[2]}  ${ch === 'R' ? k : 0} ${ch === 'G' ? k : 0} 0 0 ${-k * 0.42}"/></filter>`;

export const TERRAIN_DEFS = `
  <filter id="stone" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves="3" seed="3" result="n"/>
    <feColorMatrix in="n" type="saturate" values="0" result="g"/>
    <feComponentTransfer in="g" result="c"><feFuncR type="linear" slope="0.5" intercept="0.62"/><feFuncG type="linear" slope="0.5" intercept="0.62"/><feFuncB type="linear" slope="0.5" intercept="0.62"/></feComponentTransfer>
    <feComposite in="c" in2="SourceGraphic" operator="in" result="t"/>
    <feBlend in="SourceGraphic" in2="t" mode="multiply"/></filter>
  ${MOTTLE('mottle-dark', 0.03, 9, [0.2, 0.26, 0.09], 'R', 2.2)}
  ${MOTTLE('mottle-light', 0.05, 21, [0.7, 0.68, 0.42], 'G', 1.6)}
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="5"/><feColorMatrix type="saturate" values="0"/></filter>
  <filter id="blur2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
  <filter id="blur1" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1"/></filter>
  <radialGradient id="rock-grad" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#ece7da"/><stop offset="0.55" stop-color="#b3ad9f"/><stop offset="1" stop-color="#77726a"/></radialGradient>
  <pattern id="bricks" width="8" height="5" patternUnits="userSpaceOnUse"><rect width="8" height="5" fill="#9a6047"/><path d="M0 0 H8 M0 2.5 H8 M2 0 V2.5 M6 2.5 V5" stroke="#5e3a2b" stroke-width="0.6"/></pattern>
  <radialGradient id="scorch"><stop offset="0" stop-color="rgba(25,22,18,0.8)"/><stop offset="1" stop-color="rgba(25,22,18,0)"/></radialGradient>`;

// ------------------------------------------------------------------ suolo e rocce

function ground(c: Coord, t: Terrain): string {
  const tones = ['#71803f', '#768444', '#6a793b'];
  let s = `<polygon points="${hexCorners(0, 0, HEX)}" fill="${t === 'rock' ? '#857a55' : tones[Math.floor(hash(c, 2) * 3)]}"/>`;
  const rnd = rng(c.col * 29 + c.row * 3);
  for (let i = 0; i < 18; i++) {
    const x = (rnd() - 0.5) * 56, y = (rnd() - 0.5) * 48;
    const a = -Math.PI / 2 + (rnd() - 0.5) * 0.9, l = 2.5 + rnd() * 3;
    s += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + Math.cos(a) * l).toFixed(1)}" y2="${(y + Math.sin(a) * l).toFixed(1)}" stroke="${rnd() < 0.5 ? '#4f5c27' : '#98a464'}" stroke-width="0.9" stroke-linecap="round" opacity="0.8"/>`;
  }
  return s;
}

function rocks(c: Coord): string {
  const rnd = rng(c.col * 7 + c.row * 19);
  const boulders = ([[-6, -2, 15], [12, 9, 8], [-15, 12, 5], [14, -10, 4]] as const).map(([x, y, r]) => blob(x, y, r, 8, rnd, 0.22));
  let s = '';
  for (const b of boulders) s += `<path d="${smooth(b, 4, 4)}" fill="rgba(20,18,10,0.55)" filter="url(#blur2)"/>`;
  for (const b of boulders) s += `<path d="${smooth(b)}" fill="url(#rock-grad)" filter="url(#stone)"/>`;
  for (let i = 0; i < 7; i++)
    s += `<circle cx="${((rnd() - 0.5) * 44).toFixed(1)}" cy="${((rnd() - 0.5) * 36).toFixed(1)}" r="${(0.8 + rnd() * 1.2).toFixed(1)}" fill="#9d978a"/>`;
  return s;
}

// ------------------------------------------------------------------ rovine in mattoni (R3)

interface Wall { pts: Pt[]; h: number }

/** Rettangolo di un tratto di muro di spessore `th` tra due punti. */
function seg(x1: number, y1: number, x2: number, y2: number, th: number): Pt[] {
  const l = Math.hypot(x2 - x1, y2 - y1);
  const nx = (-(y2 - y1) / l) * th / 2, ny = ((x2 - x1) / l) * th / 2;
  return [[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]];
}

/** Muri in vista obliqua: ombra verso sud-est, faccia sud visibile, sommità alzata di `h`. */
function walls(list: Wall[], side: string, edge: string): string {
  const sorted = [...list].sort((a, b) => Math.max(a.pts[0][1], a.pts[2][1]) - Math.max(b.pts[0][1], b.pts[2][1]));
  let s = '';
  for (const w of sorted) s += `<polygon points="${P(w.pts, w.h * 0.9 + 1, w.h * 0.5 + 1)}" fill="rgba(18,15,8,0.5)" filter="url(#blur1)"/>`;
  for (const w of sorted) {
    for (let k = 0; k < w.h; k += 0.6) s += `<polygon points="${P(w.pts, 0, -k)}" fill="${side}"/>`;
    s += `<polygon points="${P(w.pts, 0, -w.h)}" fill="url(#bricks)" filter="url(#stone)" stroke="${edge}" stroke-width="0.5"/>`;
  }
  return s;
}

function rubble(cx: number, cy: number, r: number, n: number, rnd: () => number, colors: string[]): string {
  const stones = Array.from({ length: n }, () => {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r;
    return { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d * 0.8, s: 1.2 + rnd() * 2.2 * (1 - d / r / 2), c: colors[Math.floor(rnd() * colors.length)] };
  }).sort((a, b) => a.y - b.y);
  let s = `<ellipse cx="${cx + 1.5}" cy="${cy + 1.5}" rx="${r * 1.05}" ry="${r * 0.8}" fill="rgba(25,20,10,0.35)" filter="url(#blur2)"/>`;
  for (const st of stones) {
    const pts = blob(st.x, st.y, st.s, 5, rnd, 0.3);
    s += `<polygon points="${P(pts, 0.6, 0.8)}" fill="rgba(0,0,0,0.45)"/><polygon points="${P(pts)}" fill="${st.c}" stroke="rgba(40,32,20,0.6)" stroke-width="0.3"/>`;
  }
  return s;
}

function tufts(rnd: () => number, n: number, spread: number): string {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = ((rnd() - 0.5) * spread).toFixed(1), y = ((rnd() - 0.5) * spread * 0.8).toFixed(1);
    s += `<path d="M${x} ${y} l-1.3 -3 M${x} ${y} l0 -3.6 M${x} ${y} l1.3 -3" stroke="#56642c" stroke-width="0.8" fill="none"/>`;
  }
  return s;
}

const BRICK = ['#9a6047', '#83503b', '#b07257', '#a8a49b'];

function ruins(c: Coord): string {
  const rnd = rng(c.col * 17 + c.row * 23 + 11);
  const flip = hash(c, 8) < 0.5 ? ' transform="scale(-1,1)"' : '';
  let s = `<g${flip}>`;
  s += `<polygon points="-19,-14 2,-16 4,-2 -17,0" fill="#7f7a70" filter="url(#stone)"/>`;
  s += `<polygon points="4,4 20,2 19,15 6,16" fill="#8a857a" filter="url(#stone)" opacity="0.9"/>`;
  s += `<ellipse cx="-4" cy="6" rx="9" ry="6" fill="url(#scorch)"/>`;
  s += tufts(rnd, 7, 38);
  s += rubble(-6, 10, 7, 22, rnd, BRICK) + rubble(13, -9, 5, 12, rnd, BRICK) + rubble(20, 14, 3.5, 7, rnd, BRICK);
  s += `</g>`;
  // I muri non si specchiano, altrimenti la luce e le ombre si invertono.
  s += walls(
    hash(c, 8) < 0.5
      ? [{ pts: seg(19, -14, -2, -16, 4), h: 8 }, { pts: seg(19, -14, 17, 2, 4), h: 6 }, { pts: seg(-6, 16, -19, 15, 4), h: 3 }, { pts: seg(-20, 2, -19, 15, 4), h: 4.5 }]
      : [{ pts: seg(-19, -14, 2, -16, 4), h: 8 }, { pts: seg(-19, -14, -17, 2, 4), h: 6 }, { pts: seg(6, 16, 19, 15, 4), h: 3 }, { pts: seg(20, 2, 19, 15, 4), h: 4.5 }],
    '#5e3a2b',
    '#3e261b',
  );
  return s;
}

// ------------------------------------------------------------------ assemblaggio

const at = (c: Coord, inner: string) => {
  const { x, y } = toPixel(c, HEX);
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})">${inner}</g>`;
};

/**
 * SVG del terreno (suolo, texture, rocce, rovine) per le caselle indicate, di default tutta la mappa.
 * La Radio è un segnalino a parte (RadioMarker). `bounds` è il rettangolo del tavoliere in coordinate interne; `clipId` il clipPath a esagoni.
 */
export function terrainSvg(
  bounds: { x: number; y: number; w: number; h: number },
  clipId: string,
  coords: Coord[] = allCoords(),
): string {
  const rect = (attrs: string) => `<rect x="${bounds.x}" y="${bounds.y}" width="${bounds.w}" height="${bounds.h}" ${attrs}/>`;
  let s = `<g clip-path="url(#${clipId})">`;
  for (const c of coords) s += at(c, ground(c, terrainAt(c)));
  s += rect('filter="url(#mottle-dark)" opacity="0.6"') + rect('filter="url(#mottle-light)" opacity="0.35"') +
    rect('filter="url(#grain)" opacity="0.18" style="mix-blend-mode:multiply"');
  for (const c of coords) {
    const t = terrainAt(c);
    if (t === 'rock') s += at(c, rocks(c));
    if (t === 'ruins') s += at(c, ruins(c));
  }
  s += `</g>`;
  for (const c of coords) {
    const { x, y } = toPixel(c, HEX);
    s += `<polygon points="${hexCorners(x, y, HEX)}" fill="none" stroke="rgba(30,35,15,0.4)" stroke-width="1"/>`;
  }
  return s;
}
