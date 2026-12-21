import type { Player } from '../engine/types';
import { hexCorners } from '../engine/hex';
import { FACTION } from './UnitToken';

/**
 * Proposte per il segnalino della Radio, nello stesso stile stilizzato dei segnalini.
 * Ogni proposta ha una parte che sporge oltre il segnalino di un'unità (Ø 0.78 del lato),
 * così la Radio resta riconoscibile anche quando un nemico ci sta sopra.
 */
export type RadioVariant = 'p1' | 'p2' | 'p3' | 'p4';
export const RADIO_VARIANTS: RadioVariant[] = ['p1', 'p2', 'p3', 'p4'];

const CREAM = '#efe7d2';
const INK = '#1d1b17';

/** Antenna a traliccio con onde radio, disegnata in un box di ±12. */
function Mast({ color, waves = true }: { color: string; waves?: boolean }) {
  return (
    <g fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-6 11 L0 -8 L6 11" strokeWidth="2.2" />
      <path d="M-4.1 5 L4.1 5 M-2.5 0 L2.5 0 M-4.1 5 L2.5 0 M4.1 5 L-2.5 0" strokeWidth="1.2" />
      <circle cy="-9.5" r="2" fill={color} stroke="none" />
      {waves && (
        <>
          <path d="M-5 -13 Q-7.5 -9.5 -5 -6 M5 -13 Q7.5 -9.5 5 -6" strokeWidth="1.6" />
          <path d="M-8.5 -15.5 Q-12.5 -9.5 -8.5 -3.5 M8.5 -15.5 Q12.5 -9.5 8.5 -3.5" strokeWidth="1.6" />
        </>
      )}
    </g>
  );
}

/** Irradiamento: anelli che si espandono e svaniscono, sotto il segnalino. */
function Waves({ color, size }: { color: string; size: number }) {
  return (
    <g className="radio-waves">
      {[0, 1, 2].map((i) => (
        <circle key={i} r={size * 0.7} fill="none" stroke={color} strokeWidth={size * 0.06} style={{ animationDelay: `${i}s` }} />
      ))}
    </g>
  );
}

export function RadioMarker({ owner, size, variant = 'p2' }: { owner: Player; size: number; variant?: RadioVariant }) {
  return (
    <g>
      <Waves color={FACTION[owner].main} size={size} />
      <RadioBody owner={owner} size={size} variant={variant} />
    </g>
  );
}

function RadioBody({ owner, size, variant }: { owner: Player; size: number; variant: RadioVariant }) {
  const f = FACTION[owner];
  const k = size / 40;
  switch (variant) {
    // P1 · Antenna su rombo: le punte del rombo spuntano sopra e sotto il segnalino.
    case 'p1':
      return (
        <g className="radio-marker">
          <polygon points={`2,${-0.92 * size + 3} ${0.8 * size + 2},3 2,${0.92 * size + 3} ${-0.8 * size + 2},3`} fill="rgba(0,0,0,0.45)" filter="url(#token-shadow)" />
          <polygon points={`0,${-0.92 * size} ${0.8 * size},0 0,${0.92 * size} ${-0.8 * size},0`} fill={CREAM} stroke={INK} strokeWidth="1.2" />
          <polygon points={`0,${-0.8 * size} ${0.69 * size},0 0,${0.8 * size} ${-0.69 * size},0`} fill="none" stroke={f.main} strokeWidth={3.5 * k} />
          <g transform={`translate(0,${2 * k}) scale(${k * 1.15})`}><Mast color={f.dark} /></g>
        </g>
      );
    // P2 · Bersaglio: anelli concentrici, l'anello esterno resta visibile attorno all'unità.
    case 'p2':
      return (
        <g className="radio-marker">
          <circle cx="2" cy="3" r={0.9 * size} fill="rgba(0,0,0,0.45)" filter="url(#token-shadow)" />
          <circle r={0.9 * size} fill={f.main} stroke={INK} strokeWidth="1.2" />
          <circle r={0.74 * size} fill={CREAM} />
          <circle r={0.6 * size} fill={f.main} />
          <circle r={0.47 * size} fill={CREAM} />
          <g transform={`translate(0,${2 * k}) scale(${k * 0.95})`}><Mast color={f.dark} waves={false} /></g>
        </g>
      );
    // P3 · Base con bandierina: casella tinta e bordata, una bandierina che svetta oltre il bordo.
    case 'p3':
      return (
        <g className="radio-marker">
          <polygon points={hexCorners(0, 0, size * 0.97)} fill={f.main} fillOpacity="0.35" stroke={f.main} strokeWidth={4.5 * k} />
          <polygon points={hexCorners(0, 0, size * 0.85)} fill="none" stroke={CREAM} strokeWidth={1.2 * k} strokeDasharray={`${6 * k} ${4 * k}`} />
          <g transform={`translate(0,${3 * k}) scale(${k * 1.3})`}><Mast color={CREAM} /></g>
          <g transform={`translate(${0.42 * size},${-0.62 * size})`}>
            <line x1="0" y1="0" x2="0" y2={-0.62 * size} stroke={INK} strokeWidth={2.4 * k} strokeLinecap="round" />
            <line x1="0" y1="0" x2="0" y2={-0.62 * size} stroke={CREAM} strokeWidth={1.2 * k} strokeLinecap="round" />
            <path d={`M0 ${-0.62 * size} L${0.42 * size} ${-0.5 * size} L0 ${-0.36 * size} Z`} fill={f.main} stroke={INK} strokeWidth="1" />
          </g>
        </g>
      );
    // P4 · Parabola su piazzola: ottagono con bordo a strisce di sicurezza.
    case 'p4': {
      const oct = (r: number) =>
        Array.from({ length: 8 }, (_, i) => {
          const a = (Math.PI / 4) * i + Math.PI / 8;
          return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
        }).join(' ');
      const id = `hazard-${owner}`;
      return (
        <g className="radio-marker">
          <defs>
            <pattern id={id} width={8 * k} height={8 * k} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width={8 * k} height={8 * k} fill={f.main} />
              <rect width={4 * k} height={8 * k} fill={CREAM} />
            </pattern>
          </defs>
          <polygon points={oct(0.86 * size)} fill="rgba(0,0,0,0.45)" filter="url(#token-shadow)" transform="translate(2,3)" />
          <polygon points={oct(0.86 * size)} fill={`url(#${id})`} stroke={INK} strokeWidth="1.2" />
          <polygon points={oct(0.68 * size)} fill="#4a4c43" stroke={INK} strokeWidth="1" />
          <g transform={`scale(${k * 1.2})`}>
            <path d="M-2 10 L0 2 L2 10 Z" fill={CREAM} stroke={INK} strokeWidth="0.6" />
            <ellipse cx="-1" cy="-1" rx="10" ry="6" transform="rotate(-30 -1 -1)" fill={CREAM} stroke={INK} strokeWidth="0.8" />
            <ellipse cx="-1" cy="-1" rx="6.5" ry="3.6" transform="rotate(-30 -1 -1)" fill="none" stroke={f.main} strokeWidth="1.2" />
            <path d="M-1 -1 L6 -9" stroke={INK} strokeWidth="1.2" />
            <circle cx="6.5" cy="-9.5" r="1.8" fill={f.main} stroke={INK} strokeWidth="0.6" />
          </g>
        </g>
      );
    }
  }
}
