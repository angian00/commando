// Utilità condivise dai provini: geometria esagonale, casualità deterministica,
// terreno in stile C ("Pittorico") e varianti delle rovine.

export const S = 40;
export const W = S * Math.sqrt(3);

export function hash(c, r, salt) {
  let h = (c * 374761393 + r * 668265263 + salt * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function corners(cx, cy, r) {
  const p = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    p.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return p.join(' ');
}

export function blob(cx, cy, r, n, rnd, jag = 0.3) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + rnd() * 0.3;
    const rr = r * (1 - jag + jag * rnd() * 2);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.85]);
  }
  return pts;
}

export const P = (pts, dx = 0, dy = 0) => pts.map(([x, y]) => `${(x + dx).toFixed(1)},${(y + dy).toFixed(1)}`).join(' ');

export function smooth(pts, dx = 0, dy = 0) {
  const m = (a, b) => [(a[0] + b[0]) / 2 + dx, (a[1] + b[1]) / 2 + dy];
  let d = `M${m(pts[pts.length - 1], pts[0]).map((v) => v.toFixed(1)).join(' ')}`;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = m(p, pts[(i + 1) % pts.length]);
    d += ` Q${(p[0] + dx).toFixed(1)} ${(p[1] + dy).toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
  }
  return d + 'Z';
}

export const g = (x, y, inner) => `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})">${inner}</g>`;

/** Celle di una porzione di mappa (offset odd-r). */
export function makeCells(cols, rows, terrain) {
  const cells = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      cells.push({ c, r, x: W * (c + 0.5 * (r & 1)), y: 1.5 * S * r, t: terrain[`${c},${r}`] || 'open' });
  return cells;
}

// ------------------------------------------------------------------ terreno C

const MOTTLE = (id, freq, seed, rgb, ch, k) => `<filter id="${id}" x="0" y="0" width="100%" height="100%">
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
  <radialGradient id="dish-grad" cx="0.4" cy="0.35"><stop offset="0" stop-color="#f2f0ea"/><stop offset="1" stop-color="#9c9890"/></radialGradient>
  <pattern id="tiles" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#a89d84"/><path d="M0 0 H9 M0 0 V9" stroke="#776d58" stroke-width="0.8"/></pattern>
  <pattern id="bricks" width="8" height="5" patternUnits="userSpaceOnUse"><rect width="8" height="5" fill="#9a6047"/><path d="M0 0 H8 M0 2.5 H8 M2 0 V2.5 M6 2.5 V5" stroke="#5e3a2b" stroke-width="0.6"/></pattern>
  <radialGradient id="scorch"><stop offset="0" stop-color="rgba(25,22,18,0.8)"/><stop offset="1" stop-color="rgba(25,22,18,0)"/></radialGradient>
  <radialGradient id="hole" cx="0.45" cy="0.4"><stop offset="0" stop-color="#14120f"/><stop offset="0.8" stop-color="#2a2620"/><stop offset="1" stop-color="#4a443a"/></radialGradient>
  <linearGradient id="column" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ddd4bf"/><stop offset="1" stop-color="#857c69"/></linearGradient>`;

export function groundC(cell) {
  const tones = ['#71803f', '#768444', '#6a793b'];
  let s = `<polygon points="${corners(0, 0, S)}" fill="${cell.t === 'rock' ? '#857a55' : tones[Math.floor(hash(cell.c, cell.r, 2) * 3)]}"/>`;
  const rnd = rng(cell.c * 29 + cell.r * 3);
  for (let i = 0; i < 18; i++) {
    const x = (rnd() - 0.5) * 56, y = (rnd() - 0.5) * 48, a = -Math.PI / 2 + (rnd() - 0.5) * 0.9, l = 2.5 + rnd() * 3;
    s += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + Math.cos(a) * l).toFixed(1)}" y2="${(y + Math.sin(a) * l).toFixed(1)}" stroke="${rnd() < 0.5 ? '#4f5c27' : '#98a464'}" stroke-width="0.9" stroke-linecap="round" opacity="0.8"/>`;
  }
  return s;
}

export function overlayC(x, y, w, h) {
  const r = (a) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${a}/>`;
  return r('filter="url(#mottle-dark)" opacity="0.6"') + r('filter="url(#mottle-light)" opacity="0.35"') +
    r('filter="url(#grain)" opacity="0.18" style="mix-blend-mode:multiply"');
}

export function rockC(cell) {
  const rnd = rng(cell.c * 7 + cell.r * 19);
  let s = '';
  const boulders = [[-6, -2, 15], [12, 9, 8], [-15, 12, 5], [14, -10, 4]].map(([x, y, r]) => blob(x, y, r, 8, rnd, 0.22));
  for (const b of boulders) s += `<path d="${smooth(b, 4, 4)}" fill="rgba(20,18,10,0.55)" filter="url(#blur2)"/>`;
  for (const b of boulders) s += `<path d="${smooth(b)}" fill="url(#rock-grad)" filter="url(#stone)"/>`;
  for (let i = 0; i < 7; i++) s += `<circle cx="${((rnd() - 0.5) * 44).toFixed(1)}" cy="${((rnd() - 0.5) * 36).toFixed(1)}" r="${(0.8 + rnd() * 1.2).toFixed(1)}" fill="#9d978a"/>`;
  return s;
}

export function radioC(owner = 'red') {
  const band = owner === 'blue' ? '#35587a' : '#a8402a';
  return `<rect x="-17" y="-17" width="34" height="34" fill="rgba(20,18,10,0.45)" filter="url(#blur2)" transform="translate(3,3)"/>
    <rect x="-17" y="-17" width="34" height="34" fill="#b9b5aa" filter="url(#stone)" stroke="#77736a" stroke-width="1"/>
    <path d="M-17 13 H17 V17 H-17 Z" fill="${band}"/>
    <line x1="0" y1="0" x2="16" y2="11" stroke="rgba(0,0,0,0.35)" stroke-width="3" stroke-linecap="round"/>
    <path d="M0 0 L-14 -14 M0 0 L14 -14 M0 0 L-14 11 M0 0 L14 11" stroke="#2e2d2a" stroke-width="0.6"/>
    <circle cx="-14" cy="-14" r="1.2" fill="#555"/><circle cx="14" cy="-14" r="1.2" fill="#555"/><circle cx="-14" cy="11" r="1.2" fill="#555"/><circle cx="14" cy="11" r="1.2" fill="#555"/>
    <polygon points="0,-5 4.3,2.5 -4.3,2.5" fill="#6d6b66" stroke="#2f2e2b" stroke-width="1"/>
    <circle cx="9" cy="-7" r="4.5" fill="url(#dish-grad)" stroke="#5a5852" stroke-width="0.8"/>`;
}

// ------------------------------------------------------------------ rovine

/** Rettangolo di un tratto di muro di spessore `th` tra due punti. */
function seg(x1, y1, x2, y2, th) {
  const l = Math.hypot(x2 - x1, y2 - y1);
  const nx = (-(y2 - y1) / l) * th / 2, ny = ((x2 - x1) / l) * th / 2;
  return [[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]];
}

/**
 * Muri in vista obliqua: ombra proiettata verso sud-est, faccia sud visibile,
 * sommità più chiara e spostata verso l'alto di `h`.
 */
function walls(list, top, side, edge) {
  const sorted = [...list].sort((a, b) => Math.max(a.pts[0][1], a.pts[2][1]) - Math.max(b.pts[0][1], b.pts[2][1]));
  let s = '';
  for (const w of sorted) s += `<polygon points="${P(w.pts, w.h * 0.9 + 1, w.h * 0.5 + 1)}" fill="rgba(18,15,8,0.5)" filter="url(#blur1)"/>`;
  for (const w of sorted) {
    for (let k = 0; k < w.h; k += 0.6) s += `<polygon points="${P(w.pts, 0, -k)}" fill="${side}"/>`;
    s += `<polygon points="${P(w.pts, 0, -w.h)}" fill="${w.fill || top}" filter="url(#stone)" stroke="${edge}" stroke-width="0.5"/>`;
  }
  return s;
}

function rubble(cx, cy, r, n, rnd, colors) {
  const stones = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r;
    stones.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d * 0.8, s: 1.2 + rnd() * 2.2 * (1 - d / r / 2), c: colors[Math.floor(rnd() * colors.length)] });
  }
  stones.sort((a, b) => a.y - b.y);
  let s = `<ellipse cx="${cx + 1.5}" cy="${cy + 1.5}" rx="${r * 1.05}" ry="${r * 0.8}" fill="rgba(25,20,10,0.35)" filter="url(#blur2)"/>`;
  for (const st of stones) {
    const pts = blob(st.x, st.y, st.s, 5, rnd, 0.3);
    s += `<polygon points="${P(pts, 0.6, 0.8)}" fill="rgba(0,0,0,0.45)"/><polygon points="${P(pts)}" fill="${st.c}" stroke="rgba(40,32,20,0.6)" stroke-width="0.3"/>`;
  }
  return s;
}

function beam(x, y, len, angle, w = 2.6) {
  return `<g transform="translate(${x},${y}) rotate(${angle})">
    <rect x="${-len / 2 + 1}" y="${-w / 2 + 1.5}" width="${len}" height="${w}" fill="rgba(0,0,0,0.4)" filter="url(#blur1)"/>
    <rect x="${-len / 2}" y="${-w / 2}" width="${len}" height="${w}" fill="#6e4d31" stroke="#3b2817" stroke-width="0.5"/>
    <line x1="${-len / 2 + 2}" y1="0" x2="${len / 2 - 3}" y2="0" stroke="#86613f" stroke-width="0.5"/></g>`;
}

function tufts(rnd, n, spread) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = (rnd() - 0.5) * spread, y = (rnd() - 0.5) * spread * 0.8;
    s += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l-1.3 -3 M${x.toFixed(1)} ${y.toFixed(1)} l0 -3.6 M${x.toFixed(1)} ${y.toFixed(1)} l1.3 -3" stroke="#56642c" stroke-width="0.8" fill="none"/>`;
  }
  return s;
}

const STONE = ['#a99f88', '#8f8571', '#c2b8a0', '#9a917c'];
const CONCRETE = ['#a8a49b', '#8d8a82', '#bdb9b0'];
const BRICK = ['#9a6047', '#83503b', '#b07257', '#a8a49b'];

/** R1 · Casolare in pietra: perimetro con muri spezzati, crolli, travi cadute. */
export function ruinsFarmhouse(cell) {
  const rnd = rng(cell.c * 3 + cell.r * 41 + 7);
  let s = `<polygon points="-21,-15 21,-17 22,15 -20,17" fill="#776a4c" filter="url(#stone)"/>`;
  s += `<polygon points="-14,-10 6,-11 4,2 -13,4" fill="url(#tiles)" filter="url(#stone)" opacity="0.9"/>`;
  s += tufts(rnd, 6, 34);
  s += beam(-2, 4, 26, -24) + beam(6, -2, 18, 38);
  s += rubble(-10, 13, 8, 26, rnd, STONE) + rubble(22, 3, 5, 12, rnd, STONE);
  s += walls([
    { pts: seg(-21, -15, -3, -16, 4.5), h: 7 },
    { pts: seg(5, -16.4, 21, -17, 4.5), h: 4.5 },
    { pts: seg(21, -17, 21.5, -3, 4.5), h: 4 },
    { pts: seg(22, 8, 22, 15, 4.5), h: 2 },
    { pts: seg(22, 15, 6, 16, 4.5), h: 2.5 },
    { pts: seg(-20, -15, -20, -4, 4.5), h: 6 },
    { pts: seg(-20, 3, -20, 8, 4.5), h: 3 },
  ], '#c4b9a0', '#7a6f5a', '#5c5342');
  return s;
}

/** R2 · Bunker sventrato: blocco in cemento con il tetto sfondato e ferri d'armatura. */
export function ruinsBunker(cell) {
  const rnd = rng(cell.c * 11 + cell.r * 5 + 3);
  const H = 6;
  const roof = [[-21, -16], [20, -18], [21, 14], [-20, 16]];
  let s = `<polygon points="${P(roof, H + 3, H * 0.5 + 3)}" fill="rgba(18,15,8,0.55)" filter="url(#blur2)"/>`;
  for (let k = 0; k < H; k += 0.6) s += `<polygon points="${P(roof, 0, -k)}" fill="#6f6c66"/>`;
  s += `<rect x="-10" y="${15.5 - H}" width="14" height="2.4" fill="#1c1b18" transform="rotate(-2.6)"/>`;
  s += `<g transform="translate(0,${-H})">`;
  s += `<polygon points="${P(roof)}" fill="#a9a59c" filter="url(#stone)" stroke="#5f5c55" stroke-width="0.6"/>`;
  s += `<ellipse cx="3" cy="-1" rx="17" ry="14" fill="url(#scorch)"/>`;
  const hole = blob(4, -2, 10, 11, rnd, 0.3);
  s += `<polygon points="${P(hole)}" fill="url(#hole)"/>`;
  s += `<polygon points="${P(hole, 0.8, 1.2)}" fill="none" stroke="#5f5b53" stroke-width="2.2" stroke-linejoin="bevel"/>`;
  s += `<polygon points="${P(hole)}" fill="none" stroke="#d2cdc2" stroke-width="1.1" stroke-linejoin="bevel"/>`;
  for (let i = 0; i < hole.length; i += 2) {
    const [x, y] = hole[i], a = Math.atan2(y + 2, x - 4) + Math.PI + (rnd() - 0.5) * 0.6, l = 3 + rnd() * 4;
    s += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + Math.cos(a) * l).toFixed(1)}" y2="${(y + Math.sin(a) * l).toFixed(1)}" stroke="#7a4a2a" stroke-width="0.8" stroke-linecap="round"/>`;
  }
  s += `<path d="M-18 -10 l6 4 l1 6 M-16 10 l7 -3 M16 -14 l-3 6 l4 4 M14 8 l4 5" stroke="#4d4a44" stroke-width="0.7" fill="none"/>`;
  s += `<text x="-17" y="10" font-family="monospace" font-weight="bold" font-size="6" fill="#3a3833" opacity="0.5" transform="rotate(-2.5)">B-07</text>`;
  s += `</g>`;
  s += rubble(23, 6, 5, 12, rnd, CONCRETE) + rubble(-6, 19, 4, 8, rnd, CONCRETE);
  return s;
}

/** R3 · Isolato in mattoni: frammenti di muri, solai crollati, macerie sparse. */
export function ruinsBrick(cell) {
  const rnd = rng(cell.c * 17 + cell.r * 23 + 11);
  let s = `<polygon points="-19,-14 2,-16 4,-2 -17,0" fill="#7f7a70" filter="url(#stone)"/>`;
  s += `<polygon points="4,4 20,2 19,15 6,16" fill="#8a857a" filter="url(#stone)" opacity="0.9"/>`;
  s += `<ellipse cx="-4" cy="6" rx="9" ry="6" fill="url(#scorch)"/>`;
  s += tufts(rnd, 7, 38);
  s += rubble(-6, 10, 7, 22, rnd, BRICK) + rubble(13, -9, 5, 12, rnd, BRICK) + rubble(20, 14, 3.5, 7, rnd, BRICK);
  s += walls([
    { pts: seg(-19, -14, 2, -16, 4), h: 8, fill: 'url(#bricks)' },
    { pts: seg(-19, -14, -17, 2, 4), h: 6, fill: 'url(#bricks)' },
    { pts: seg(6, 16, 19, 15, 4), h: 3, fill: 'url(#bricks)' },
    { pts: seg(20, 2, 19, 15, 4), h: 4.5, fill: 'url(#bricks)' },
  ], '#9a6047', '#5e3a2b', '#3e261b');
  s += `<path d="M2 -19 l2 -3 M2.5 -18 l3 -1" stroke="#7a4a2a" stroke-width="0.7"/>`;
  return s;
}

export const RUINS = { farmhouse: ruinsFarmhouse, bunker: ruinsBunker, brick: ruinsBrick };

/** Disegna una porzione di mappa C; `extra(cell)` aggiunge contenuto sopra il terreno. */
export function renderPatch({ id, cols, rows, terrain, ruins = ruinsFarmhouse, extra = () => '', defs = '', pad = 10 }) {
  const cells = makeCells(cols, rows, terrain);
  const bw = W * (cols + (rows > 1 ? 0.5 : 0)), bh = 1.5 * S * (rows - 1) + 2 * S;
  const clip = cells.map((c) => `<polygon points="${corners(c.x, c.y, S)}"/>`).join('');
  let s = `<svg viewBox="${-W / 2 - pad} ${-S - pad} ${bw + pad * 2} ${bh + pad * 2}" xmlns="http://www.w3.org/2000/svg">
    <defs><clipPath id="${id}-clip">${clip}</clipPath>${TERRAIN_DEFS}${defs}</defs>
    <g clip-path="url(#${id}-clip)">`;
  for (const c of cells) s += g(c.x, c.y, groundC(c));
  s += overlayC(-W / 2, -S, bw, bh);
  for (const c of cells) {
    if (c.t === 'rock') s += g(c.x, c.y, rockC(c));
    if (c.t === 'ruins') s += g(c.x, c.y, ruins(c));
    if (c.t === 'radio') s += g(c.x, c.y, radioC());
  }
  s += `</g>`;
  for (const c of cells) s += `<polygon points="${corners(c.x, c.y, S)}" fill="none" stroke="rgba(30,35,15,0.4)" stroke-width="1"/>`;
  for (const c of cells) s += g(c.x, c.y, extra(c));
  return s + `</svg>`;
}
