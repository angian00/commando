// Provini dei segnalini: illustrazioni semi-realistiche delle unità e 4 supporti fisici.
import { blob, P, rng, smooth } from './lib.js';

// ------------------------------------------------------------------ illustrazioni
// Box di circa ±12, vista frontale o di tre quarti. `p` = palette:
// base, dark, light, glass, skin, metal, accent.

export const UNIT_NAMES = {
  commander: 'Comandante', titan: 'Titano', trooper: 'Esotruppa', railgun: 'Railgun',
  drone: 'Drone', hacker: 'Hacker', mine: 'Mina', hologram: 'Ologramma',
};
export const STATS = {
  commander: [3, 1], titan: [6, 1], trooper: [4, 2], railgun: [2, 1],
  drone: [1, 3], hacker: [2, 2], mine: ['✕', 0], hologram: [0, 2],
};

const ART = {
  commander: (p) => `
    <path d="M-11 12 Q-11 3 -4 1.5 L4 1.5 Q11 3 11 12 Z" fill="${p.base}"/>
    <path d="M0 4 Q4 3 11 12 L0 12 Z" fill="${p.dark}" opacity="0.35"/>
    <path d="M-4 1.5 L0 6.5 L4 1.5 L2.4 1.5 L0 4.3 L-2.4 1.5 Z" fill="${p.dark}"/>
    <path d="M-1 4.8 L1 4.8 L0.6 12 L-0.6 12 Z" fill="${p.dark}"/>
    <path d="M-10.5 4.5 L-5 2.3 L-4.4 3.8 L-9.9 6 Z" fill="${p.accent}"/>
    <path d="M10.5 4.5 L5 2.3 L4.4 3.8 L9.9 6 Z" fill="${p.accent}"/>
    <rect x="-8" y="7" width="1.6" height="2.4" fill="#a33"/><rect x="-6.1" y="7" width="1.6" height="2.4" fill="#36a"/><rect x="-4.2" y="7" width="1.6" height="2.4" fill="${p.accent}"/>
    <rect x="-1.9" y="-1.5" width="3.8" height="3.5" fill="${p.skin}"/>
    <ellipse cx="0" cy="-4.3" rx="4.1" ry="4.7" fill="${p.skin}"/>
    <path d="M1.5 -8.5 Q4.6 -6 3.6 -1.4 Q2.8 0.3 1 0.4 Q3 -3 1.5 -8.5 Z" fill="#000" opacity="0.2"/>
    <rect x="-3" y="-5.6" width="6" height="1" fill="#000" opacity="0.25"/>
    <path d="M-5.6 -6.4 Q-6.2 -12 0 -12 Q6.6 -12 5.6 -6.4 Z" fill="${p.base}"/>
    <path d="M-5.6 -6.4 Q-6.2 -12 0 -12 Q-3 -10 -3.5 -6.4 Z" fill="${p.light}" opacity="0.5"/>
    <rect x="-5.7" y="-7.8" width="11.4" height="1.8" fill="${p.dark}"/>
    <path d="M-6.3 -6.3 Q0 -3.4 6.3 -6.3 L5.2 -5.3 Q0 -4.1 -5.2 -5.3 Z" fill="#151515"/>
    <circle cx="0" cy="-9.6" r="1.3" fill="${p.accent}"/>`,

  titan: (p) => `
    <path d="M2.5 2 L6 7.5 L4 11.5 L8.5 11.5 L10 7.2 L6.5 2 Z" fill="${p.dark}"/>
    <rect x="3.5" y="11" width="6.5" height="1.6" rx="0.6" fill="${p.dark}"/>
    <rect x="-6.5" y="-0.5" width="13.5" height="3.2" fill="${p.dark}"/>
    <path d="M-5 2 L-8.5 7.2 L-6.5 11.5 L-1.5 11.5 L-3.4 7.2 L-0.8 2 Z" fill="${p.base}"/>
    <path d="M-8.5 7.2 L-6.5 11.5 L-5 11.5 L-6.6 7.2 Z" fill="${p.light}" opacity="0.6"/>
    <rect x="-8" y="11" width="7.5" height="1.8" rx="0.6" fill="${p.base}"/>
    <circle cx="-4.6" cy="6.9" r="1.3" fill="${p.metal}"/>
    <path d="M-8.5 -8 L6.5 -9 L9 -2.5 L7 0.8 L-7 0.8 L-9.5 -3.5 Z" fill="${p.base}"/>
    <path d="M-8.5 -8 L6.5 -9 L7.2 -7 L-7.8 -6 Z" fill="${p.light}"/>
    <path d="M9 -2.5 L7 0.8 L-7 0.8 L-7.5 -0.6 L7.4 -1.4 Z" fill="${p.dark}" opacity="0.6"/>
    <path d="M1.8 -6 L6.8 -6.6 L7.8 -3.4 L2.8 -3.1 Z" fill="${p.glass}"/>
    <path d="M2.3 -5.6 L6.2 -6 L6.4 -5.3 L2.5 -5 Z" fill="#fff" opacity="0.35"/>
    <path d="M-6 -5 L-1 -5.3 M-6.5 -2.5 L0 -2.8" stroke="${p.dark}" stroke-width="0.5"/>
    <rect x="-10" y="-12.5" width="6.5" height="4.5" rx="0.6" fill="${p.base}"/>
    <rect x="-10" y="-12.5" width="6.5" height="1.2" rx="0.6" fill="${p.light}" opacity="0.7"/>
    <circle cx="-8.4" cy="-10" r="0.8" fill="#111"/><circle cx="-6.6" cy="-10" r="0.8" fill="#111"/><circle cx="-4.8" cy="-10" r="0.8" fill="#111"/>
    <rect x="6" y="-4.6" width="6.4" height="2.6" fill="${p.metal}"/>
    <rect x="11.6" y="-5" width="1.2" height="3.4" fill="#222"/>
    <circle cx="6" cy="-3.3" r="2.2" fill="${p.dark}"/>`,

  trooper: (p) => `
    <path d="M-11 12 Q-11 2 -5 0 L5 0 Q11 2 11 12 Z" fill="${p.base}"/>
    <path d="M-5.5 2.5 L5.5 2.5 L4.6 8.5 L-4.6 8.5 Z" fill="${p.light}" opacity="0.45"/>
    <path d="M0 2.5 L5.5 2.5 L4.6 8.5 L0 8.5 Z" fill="${p.dark}" opacity="0.25"/>
    <ellipse cx="-8.6" cy="2.2" rx="4" ry="2.6" fill="${p.base}"/><ellipse cx="-9" cy="1.6" rx="3" ry="1.4" fill="${p.light}" opacity="0.6"/>
    <ellipse cx="8.6" cy="2.2" rx="4" ry="2.6" fill="${p.base}"/><ellipse cx="8.2" cy="1.6" rx="3" ry="1.4" fill="${p.light}" opacity="0.4"/>
    <path d="M-6 -3 Q-7 -12 0 -12 Q7 -12 6 -3 L4 0.2 L-4 0.2 Z" fill="${p.base}"/>
    <path d="M-6 -3 Q-7 -12 0 -12 Q-3.5 -10 -4 -3 Z" fill="${p.light}" opacity="0.55"/>
    <path d="M-5 -7.4 L5 -7.4 L4.3 -3.6 L-4.3 -3.6 Z" fill="${p.glass}"/>
    <path d="M-4.4 -6.9 L1 -6.9 L0.7 -6.1 L-4.2 -6.1 Z" fill="#fff" opacity="0.4"/>
    <path d="M4.5 -10.5 L7 -14" stroke="${p.dark}" stroke-width="0.8" stroke-linecap="round"/>
    <path d="M-10.5 9.5 L9 -0.8 L10.2 1.2 L-9.5 11.4 Z" fill="#262624"/>
    <rect x="-1.2" y="4" width="2.2" height="4.5" fill="#262624" transform="rotate(-28)"/>
    <path d="M7 0 L11.5 -2.2" stroke="#262624" stroke-width="1.2"/>`,

  railgun: (p) => `
    <path d="M5 2 L1.5 10 M5 2 L8.5 10" stroke="${p.dark}" stroke-width="1" stroke-linecap="round"/>
    <rect x="-7" y="-2.6" width="19" height="1.5" fill="${p.dark}"/>
    <rect x="-7" y="0.6" width="19" height="1.5" fill="${p.dark}"/>
    ${[-3, 0.5, 4, 7.5].map((x) => `<rect x="${x}" y="-3.2" width="1.4" height="6" rx="0.4" fill="${p.metal}"/>`).join('')}
    <path d="M-12 -1.5 L-5.5 -3.2 L-1.8 -3.2 L-1.8 3.8 L-6 3.8 L-8 6.5 L-10 6.5 L-9 3 L-12 2.8 Z" fill="${p.base}"/>
    <path d="M-12 -1.5 L-5.5 -3.2 L-1.8 -3.2 L-1.8 -2 L-11.6 0 Z" fill="${p.light}" opacity="0.6"/>
    <rect x="-7" y="-6.6" width="8" height="2.4" rx="0.8" fill="${p.dark}"/>
    <circle cx="1.2" cy="-5.4" r="1.3" fill="${p.glass}"/>
    <path d="M-5 -4.2 L-5 -3.2 M-1 -4.2 L-1 -3.2" stroke="${p.dark}" stroke-width="0.8"/>`,

  drone: (p) => `
    <ellipse cx="0" cy="10" rx="9" ry="1.6" fill="#000" opacity="0.2"/>
    <path d="M-2 -1 L-9 -4.5 M2 -1 L9 -4.5 M-3 1 L-8.5 4.5 M3 1 L8.5 4.5" stroke="${p.dark}" stroke-width="1.6" stroke-linecap="round"/>
    <ellipse cx="-9" cy="-4.8" rx="5" ry="1.3" fill="${p.light}" opacity="0.35" stroke="${p.dark}" stroke-width="0.4"/>
    <ellipse cx="9" cy="-4.8" rx="5" ry="1.3" fill="${p.light}" opacity="0.35" stroke="${p.dark}" stroke-width="0.4"/>
    <rect x="-9.6" y="-6.2" width="1.2" height="1.6" fill="${p.dark}"/><rect x="8.4" y="-6.2" width="1.2" height="1.6" fill="${p.dark}"/>
    <ellipse cx="0" cy="0" rx="6" ry="3.2" fill="${p.base}"/>
    <ellipse cx="-0.8" cy="-1" rx="4.2" ry="1.6" fill="${p.light}" opacity="0.6"/>
    <path d="M-3 2.6 L-4 6 M3 2.6 L4 6 M-5.5 6 L-2.5 6 M2.5 6 L5.5 6" stroke="${p.dark}" stroke-width="0.7"/>
    <circle cx="0" cy="3.4" r="1.8" fill="${p.dark}"/><circle cx="0.3" cy="3.6" r="0.7" fill="${p.glass}"/>
    <ellipse cx="-8.5" cy="4.3" rx="6" ry="1.7" fill="${p.light}" opacity="0.35" stroke="${p.dark}" stroke-width="0.4"/>
    <ellipse cx="8.5" cy="4.3" rx="6" ry="1.7" fill="${p.light}" opacity="0.35" stroke="${p.dark}" stroke-width="0.4"/>
    <rect x="-9.1" y="2.9" width="1.2" height="1.8" fill="${p.dark}"/><rect x="7.9" y="2.9" width="1.2" height="1.8" fill="${p.dark}"/>`,

  hacker: (p) => `
    <path d="M7 1 L9.5 -10.5" stroke="${p.dark}" stroke-width="0.8"/><circle cx="9.5" cy="-10.8" r="0.8" fill="${p.accent}"/>
    <path d="M-11 12 Q-11 2 -4 0 L4 0 Q11 2 11 12 Z" fill="${p.base}"/>
    <path d="M-7 2.5 Q-8.2 -12 0 -12 Q8.2 -12 7 2.5 Q0 -0.5 -7 2.5 Z" fill="${p.dark}"/>
    <ellipse cx="0" cy="-3.8" rx="3.8" ry="4.4" fill="${p.skin}"/>
    <path d="M-4.2 -6 Q0 -9.6 4.2 -6 Q0 -7.4 -4.2 -6 Z" fill="#000" opacity="0.35"/>
    <rect x="-3.6" y="-5.9" width="7.2" height="2.1" rx="0.8" fill="${p.glass}"/>
    <path d="M-4.8 -4.6 Q-5 -9.5 0 -9.5" fill="none" stroke="#222" stroke-width="0.8"/>
    <circle cx="-4.6" cy="-3.8" r="1.6" fill="#222"/>
    <path d="M-4.3 -2.6 Q-3.6 0.3 -1.2 0.2" fill="none" stroke="#222" stroke-width="0.6"/>
    <path d="M-7 5.5 L6.5 3.6 L7.6 10 L-5.8 12 Z" fill="#2a2c2e"/>
    <path d="M-5.6 6.4 L5.6 4.8 L6.4 9.4 L-4.7 11 Z" fill="${p.screen}"/>
    <path d="M-4.2 7.4 L1 6.7 M-3.9 8.8 L3.5 7.8" stroke="#fff" stroke-width="0.4" opacity="0.5"/>`,

  mine: (p) => `
    <ellipse cx="1" cy="6.5" rx="11" ry="4" fill="#000" opacity="0.25"/>
    <path d="M-9.5 0 L-9.5 3.6 Q0 8.4 9.5 3.6 L9.5 0 Z" fill="${p.dark}"/>
    <ellipse cx="0" cy="0" rx="9.5" ry="4.2" fill="${p.base}"/>
    <path d="M-9.5 0 Q-9 -3 -3 -4" fill="none" stroke="${p.light}" stroke-width="0.8" opacity="0.7"/>
    ${[-6, -2, 2, 6].map((x) => `<path d="M${x} 3.4 L${x} 6.4" stroke="#000" stroke-width="0.5" opacity="0.4"/>`).join('')}
    <ellipse cx="0" cy="-0.6" rx="4.2" ry="1.9" fill="${p.metal}"/>
    <ellipse cx="0" cy="-0.9" rx="3" ry="1.2" fill="${p.light}" opacity="0.5"/>
    <path d="M0 -1.2 L0 -4.8 M-1.6 -1 L-2.8 -4.2 M1.6 -1 L2.8 -4.2" stroke="${p.metal}" stroke-width="0.7"/>
    <path d="M-7 1.4 L-4.5 2.2" stroke="#c9a227" stroke-width="1.2"/>`,

  hologram: (p) => `
    <path d="M-5 8.6 L-8 -11 L8 -11 L5 8.6 Z" fill="${p.holo}" opacity="0.12"/>
    <g opacity="0.75">
      <circle cx="0" cy="-5" r="3.2" fill="${p.holo}" fill-opacity="0.25" stroke="${p.holo}" stroke-width="0.6"/>
      <path d="M-6 7.6 Q-6 -1 0 -1 Q6 -1 6 7.6 Z" fill="${p.holo}" fill-opacity="0.25" stroke="${p.holo}" stroke-width="0.6"/>
      ${[-7.5, -5, -2.5, 0, 2.5, 5].map((y) => `<line x1="-5.5" y1="${y}" x2="5.5" y2="${y}" stroke="${p.holo}" stroke-width="0.35" opacity="0.6"/>`).join('')}
    </g>
    <ellipse cx="0" cy="10" rx="7" ry="2.4" fill="${p.dark}"/>
    <ellipse cx="0" cy="9.2" rx="7" ry="2.2" fill="${p.base}"/>
    <ellipse cx="0" cy="9" rx="3" ry="1" fill="${p.holo}" opacity="0.7"/>`,
};

const PAL = {
  blue: { base: '#55697b', dark: '#2d3a46', light: '#93a8b9', glass: '#22323b', skin: '#c9a283', metal: '#8a9096', accent: '#d8c98f', screen: '#5d7f78', holo: '#a9d8e6' },
  red: { base: '#8a5d40', dark: '#4b2f1f', light: '#c49473', glass: '#2b211b', skin: '#c49a7a', metal: '#8f8a84', accent: '#d8c98f', screen: '#7a6d52', holo: '#f0c9a8' },
  ink: { base: '#2a2823', dark: '#121110', light: '#6d685c', glass: '#121110', skin: '#57524a', metal: '#4a463e', accent: '#6d685c', screen: '#6d685c', holo: '#2a2823' },
};

export const art = (type, pal) => ART[type](pal);

/** Insegne di fazione (dorso delle unità coperte). */
export function insignia(owner, color, scale = 1) {
  const inner = owner === 'blue'
    ? `<path d="M-8 -9 L8 -9 L8 1 Q8 8 0 11 Q-8 8 -8 1 Z" fill="none" stroke="${color}" stroke-width="1.6"/>
       <path d="M-5 -2 L0 -6 L5 -2 L5 0.5 L0 -3.5 L-5 0.5 Z M-5 3 L0 -1 L5 3 L5 5.5 L0 1.5 L-5 5.5 Z" fill="${color}"/>`
    : `<polygon points="0,-11 9.5,-5.5 9.5,5.5 0,11 -9.5,5.5 -9.5,-5.5" fill="none" stroke="${color}" stroke-width="1.6"/>
       <path d="M0 -7.5 L4 -1 L1.4 -1 L1.4 3 L-1.4 3 L-1.4 -1 L-4 -1 Z" fill="${color}"/>
       <path d="M-5 4.8 L5 4.8 M-3.5 7.2 L3.5 7.2" stroke="${color}" stroke-width="1.4"/>`;
  return `<g transform="scale(${scale})">${inner}</g>`;
}

// ------------------------------------------------------------------ supporti

export const TOKEN_DEFS = `
  <linearGradient id="steel" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stop-color="#e2e5e8"/><stop offset="0.5" stop-color="#9aa1a8"/><stop offset="1" stop-color="#5e646a"/></linearGradient>
  <linearGradient id="brass" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stop-color="#f1dea4"/><stop offset="0.5" stop-color="#b99449"/><stop offset="1" stop-color="#6d5221"/></linearGradient>
  <filter id="woodgrain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.03 0.6" numOctaves="2" seed="4"/>
    <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 0.75"/>
    <feComposite in2="SourceGraphic" operator="in"/></filter>
  <path id="coin-arc" d="M-16 0 A16 16 0 0 1 16 0"/>
  <pattern id="camo" width="16" height="12" patternUnits="userSpaceOnUse">
    <rect width="16" height="12" fill="#6e6c51"/>
    <path d="M1 2 Q4 0 6 3 Q5 6 2 5 Z M9 7 Q13 5 15 8 Q13 11 10 10 Z" fill="#4e4b36"/>
    <path d="M10 1 Q12 0 13 2 Q11 4 9 3 Z M2 8 Q4 7 5 9 Q3 11 1 10 Z" fill="#8a8361"/></pattern>`;

const FACE = { blue: '#8ea6bb', red: '#cf9a78' };
const BACK = { blue: '#3d5870', red: '#86452c' };

/** 1 · Segnalino in cartone stampato, stile wargame. */
export function counter(type, owner) {
  const sh = `<rect x="-21" y="-21" width="44" height="44" rx="2.5" fill="rgba(0,0,0,0.55)" filter="url(#blur2)" transform="translate(3,4)"/>
    <rect x="-22" y="-22" width="44" height="44" rx="2.5" fill="#d9d0b8" transform="translate(1.4,1.8)"/>`;
  if (!type) {
    return `${sh}<rect x="-22" y="-22" width="44" height="44" rx="2.5" fill="${BACK[owner]}" stroke="#1d1b17" stroke-width="0.6"/>
      <rect x="-19" y="-19" width="38" height="38" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="0.7"/>
      ${insignia(owner, 'rgba(240,232,210,0.85)', 1.25)}`;
  }
  const [str, mov] = STATS[type];
  return `${sh}<rect x="-22" y="-22" width="44" height="44" rx="2.5" fill="${FACE[owner]}" stroke="#1d1b17" stroke-width="0.6"/>
    <rect x="-19.5" y="-19.5" width="39" height="39" fill="none" stroke="#2a2823" stroke-width="0.6"/>
    <text x="0" y="-14" text-anchor="middle" font-family="Georgia" font-size="5.2" letter-spacing="0.3" fill="#2a2823" ${UNIT_NAMES[type].length > 7 ? 'textLength="33" lengthAdjust="spacingAndGlyphs"' : ''}>${UNIT_NAMES[type].toUpperCase()}</text>
    <g transform="translate(0,1) scale(1.05)">${art(type, PAL.ink)}</g>
    <text x="-16" y="17.5" font-family="Georgia" font-weight="bold" font-size="9" fill="#1d1b17">${str}</text>
    <text x="16" y="17.5" text-anchor="end" font-family="Georgia" font-weight="bold" font-size="9" fill="#1d1b17">${mov}</text>`;
}

/** 2 · Miniatura su basetta; coperta = telo mimetico legato. */
export function miniature(type, owner, seed = 1) {
  const rim = owner === 'blue' ? '#2f4c66' : '#7a3420';
  let s = `<ellipse cx="3" cy="17" rx="22" ry="8" fill="rgba(0,0,0,0.5)" filter="url(#blur2)"/>
    <path d="M-21 10 L-21 14 A21 7.5 0 0 0 21 14 L21 10 Z" fill="${rim}"/>
    <path d="M-21 13 A21 7.5 0 0 0 21 13" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="0.8"/>
    <ellipse cx="0" cy="10" rx="21" ry="7.5" fill="#4a4c3b"/>
    <ellipse cx="0" cy="10" rx="21" ry="7.5" fill="none" stroke="rgba(0,0,0,0.4)" stroke-width="0.8"/>`;
  if (!type) {
    const rnd = rng(seed * 97 + (owner === 'blue' ? 1 : 2));
    const lump = blob(0, 1, 15, 9, rnd, 0.12).map(([x, y]) => [x, y < 1 ? y * 1.15 - 2 : Math.min(y, 11)]);
    s += `<ellipse cx="0" cy="10" rx="17" ry="5" fill="rgba(0,0,0,0.45)" filter="url(#blur1)"/>
      <path d="${smooth(lump)}" fill="#6e6c51"/>
      <path d="${smooth(lump)}" fill="url(#camo)" opacity="0.8"/>
      <path d="M-10 -6 Q-4 0 -7 8 M3 -11 Q6 -3 2 9 M11 -4 Q8 2 10 8" fill="none" stroke="rgba(0,0,0,0.35)" stroke-width="0.9"/>
      <path d="M-12 -2 Q0 4 13 -1" fill="none" stroke="#3b3225" stroke-width="1.2"/>
      <path d="M-13 -4 Q-6 -12 2 -13" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1.5"/>`;
    return s;
  }
  const [str] = STATS[type];
  s += `<ellipse cx="0" cy="10.5" rx="9" ry="3" fill="rgba(0,0,0,0.45)"/>
    <g transform="translate(0,-4) scale(1.3)">${art(type, PAL[owner])}</g>
    <g transform="translate(15,13)"><rect x="-4.5" y="-3.6" width="9" height="7" rx="1" fill="#e8e0c8" stroke="#2a2823" stroke-width="0.5"/>
    <text y="2.2" text-anchor="middle" font-family="Georgia" font-weight="bold" font-size="6" fill="#1d1b17">${str}</text></g>`;
  return s;
}

/** 3 · Blocchetto di legno: l'etichetta si vede solo dal proprio lato. */
export function block(type, owner) {
  const wood = owner === 'blue' ? '#3f6a8c' : '#a4472b';
  const side = owner === 'blue' ? '#2a4a63' : '#73301c';
  let s = `<rect x="-19" y="-17" width="42" height="42" fill="rgba(0,0,0,0.55)" filter="url(#blur2)" transform="translate(3,3)"/>
    <path d="M-21 15 L21 15 L21 21 Q21 23 19 23 L-19 23 Q-21 23 -21 21 Z" fill="${side}"/>
    <rect x="-21" y="-23" width="42" height="40" rx="2" fill="${wood}"/>
    <rect x="-21" y="-23" width="42" height="40" rx="2" fill="${wood}" filter="url(#woodgrain)"/>
    <path d="M-20 -22 L20 -22" stroke="rgba(255,255,255,0.25)" stroke-width="1"/>`;
  if (!type) return s + `<g opacity="0.35">${insignia(owner, '#000', 1)}</g>`;
  const [str, mov] = STATS[type];
  return s + `<rect x="-17" y="-19" width="34" height="32" rx="1" fill="#ebe3cb"/>
    <g transform="translate(0,-3) scale(0.95)">${art(type, PAL.ink)}</g>
    <text x="-14" y="10.5" font-family="Georgia" font-weight="bold" font-size="7.5" fill="#1d1b17">${str}</text>
    <text x="14" y="10.5" text-anchor="end" font-family="Georgia" font-weight="bold" font-size="7.5" fill="#1d1b17">${mov}</text>`;
}

/** 4 · Gettone metallico coniato: acciaio (Blu) o ottone (Rosso), con anello smaltato. */
export function coin(type, owner) {
  const metal = owner === 'blue' ? 'url(#steel)' : 'url(#brass)';
  const enamel = owner === 'blue' ? '#2c4a68' : '#7d2a1c';
  const mid = owner === 'blue' ? '#9aa1a8' : '#b99449';
  const mono = { base: mid, dark: mid, light: mid, glass: mid, skin: mid, metal: mid, accent: mid, screen: mid, holo: mid };
  const emboss = (inner) => `
    <g transform="translate(0.7,0.8)" opacity="0.55">${inner('#2a2620')}</g>
    <g transform="translate(-0.5,-0.6)" opacity="0.7">${inner('#fffaf0')}</g>
    ${inner(mid)}`;
  let s = `<circle cx="3" cy="4" r="23" fill="rgba(0,0,0,0.55)" filter="url(#blur2)"/>
    <circle r="23" fill="${metal}"/>
    <circle r="22.2" fill="none" stroke="rgba(0,0,0,0.35)" stroke-width="1.6" stroke-dasharray="0.8 0.9"/>
    <circle r="19.5" fill="${enamel}"/>
    <circle r="19.5" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="0.6"/>
    <circle r="15.5" fill="${metal}"/>
    <circle r="15.5" fill="none" stroke="rgba(0,0,0,0.4)" stroke-width="0.8"/>`;
  if (!type) return s + emboss((c) => insignia(owner, c, 1.05));
  const [str] = STATS[type];
  s += emboss((c) => `<g transform="scale(1.1)">${art(type, { ...mono, base: c, dark: c, light: c, glass: c, skin: c, metal: c, accent: c, screen: c, holo: c })}</g>`);
  s += `<text font-family="Georgia" font-weight="bold" font-size="4.2" letter-spacing="0.5" fill="#f0e8d2"><textPath href="#coin-arc" startOffset="50%" text-anchor="middle">${UNIT_NAMES[type].toUpperCase()}</textPath></text>
    <text y="21.4" dy="-2.6" text-anchor="middle" font-family="Georgia" font-weight="bold" font-size="5.5" fill="#f0e8d2">${str}</text>`;
  return s;
}

export const SUPPORTS = { counter, miniature, block, coin };
