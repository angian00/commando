import type { Player, UnitType } from '../engine/types';
import { UNIT_DEFS } from '../engine/units';
import { hexCorners } from '../engine/hex';
import { FactionEmblem, UnitIcon } from './icons';

/**
 * Varianti grafiche dei segnalini (provini):
 * v1 chip opaco · v2 disco con anello · v3 placca chiara · v4 chip con barra delle statistiche.
 */
export type TokenVariant = 'v1' | 'v2' | 'v3' | 'v4';
export const TOKEN_VARIANTS: TokenVariant[] = ['v1', 'v2', 'v3', 'v4'];

export const FACTION = {
  blue: { main: '#2f5272', dark: '#1c3348', light: '#6f90ae' },
  red: { main: '#8e3b24', dark: '#5a2414', light: '#c0745a' },
} as const;
const CREAM = '#efe7d2';
const INK = '#1d1b17';

interface Props {
  x: number;
  y: number;
  size: number;
  owner: Player;
  type: UnitType | null; // null = coperta
  selected: boolean;
  acted: boolean;
  /** Unità del giocatore visibile al nemico in questo momento. */
  exposed?: boolean;
  variant?: TokenVariant;
}

export function TokenDefs() {
  return (
    <>
      <pattern id="token-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="1.1" height="4" fill="rgba(255,255,255,0.08)" />
      </pattern>
      <filter id="token-shadow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="1.6" />
      </filter>
    </>
  );
}

function strengthLabel(type: UnitType): string {
  const s = UNIT_DEFS[type].strength;
  return s === null ? '✕' : String(s);
}

function Badge({ x, y, r, fill, text, color }: { x: number; y: number; r: number; fill: string; text: string; color: string }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <circle r={r} fill={fill} stroke={INK} strokeWidth="1" />
      <text dy="0.36em" textAnchor="middle" className="token-num" style={{ fontSize: r * 1.35 }} fill={color}>{text}</text>
    </g>
  );
}

/** Segnalino stilizzato: forma semplice, colori pieni, icona leggibile, nessun bagliore. */
export function UnitToken({ x, y, size, owner, type, selected, acted, exposed = false, variant = 'v3' }: Props) {
  const R = size * 0.78;
  const f = FACTION[owner];
  const covered = !type;
  const hex = (r: number, dx = 0, dy = 0) => hexCorners(dx, dy, r);

  let body: JSX.Element;
  switch (variant) {
    case 'v1':
      body = (
        <>
          <polygon points={hex(R)} fill={covered ? f.dark : f.main} stroke={INK} strokeWidth="1.2" />
          <polygon points={hex(R * 0.84)} fill="none" stroke={f.light} strokeWidth="1" opacity="0.7" />
          {covered && <polygon points={hex(R * 0.84)} fill="url(#token-hatch)" />}
          <g style={{ color: CREAM }} opacity={covered ? 0.65 : 1}>
            {type ? <UnitIcon type={type} scale={R / 15} /> : <FactionEmblem owner={owner} scale={R / 17} />}
          </g>
          {type && <Badge x={R * 0.66} y={-R * 0.56} r={R * 0.26} fill={CREAM} text={strengthLabel(type)} color={INK} />}
        </>
      );
      break;
    case 'v2':
      body = (
        <>
          <circle r={R * 0.92} fill={f.main} stroke={INK} strokeWidth="1.2" />
          <circle r={R * 0.7} fill={covered ? f.dark : CREAM} stroke={f.dark} strokeWidth="1" />
          <g style={{ color: covered ? CREAM : f.dark }} opacity={covered ? 0.65 : 1}>
            {type ? <UnitIcon type={type} scale={R / 19} /> : <FactionEmblem owner={owner} scale={R / 21} />}
          </g>
          {type && <Badge x={R * 0.66} y={-R * 0.62} r={R * 0.26} fill={f.main} text={strengthLabel(type)} color={CREAM} />}
        </>
      );
      break;
    case 'v3':
      body = (
        <>
          <polygon points={hex(R)} fill={covered ? f.main : CREAM} stroke={INK} strokeWidth="1.2" />
          <polygon points={hex(R * 0.86)} fill="none" stroke={covered ? f.light : f.main} strokeWidth={R * 0.09} />
          <g style={{ color: covered ? CREAM : f.dark }} opacity={covered ? 0.7 : 1}>
            {type ? <UnitIcon type={type} scale={R / 17} /> : <FactionEmblem owner={owner} scale={R / 18} />}
          </g>
          {type && <Badge x={R * 0.66} y={-R * 0.56} r={R * 0.26} fill={f.main} text={strengthLabel(type)} color={CREAM} />}
        </>
      );
      break;
    case 'v4': {
      const def = type ? UNIT_DEFS[type] : null;
      body = (
        <>
          <clipPath id={`clip-${owner}-${Math.round(R)}`}>
            <polygon points={hex(R)} />
          </clipPath>
          <polygon points={hex(R)} fill={covered ? f.dark : f.main} stroke={INK} strokeWidth="1.2" />
          {covered && <polygon points={hex(R * 0.9)} fill="url(#token-hatch)" />}
          {def && (
            <g clipPath={`url(#clip-${owner}-${Math.round(R)})`}>
              <rect x={-R} y={R * 0.42} width={R * 2} height={R} fill={f.dark} />
              <line x1={-R} y1={R * 0.42} x2={R} y2={R * 0.42} stroke={f.light} strokeWidth="0.8" />
              <text y={R * 0.74} textAnchor="middle" className="token-num" style={{ fontSize: R * 0.32 }} fill={CREAM}>
                {strengthLabel(type!)} · {def.move}
              </text>
            </g>
          )}
          <g style={{ color: CREAM }} opacity={covered ? 0.65 : 1} transform={type ? `translate(0,${-R * 0.14})` : undefined}>
            {type ? <UnitIcon type={type} scale={R / 19} /> : <FactionEmblem owner={owner} scale={R / 17} />}
          </g>
          <polygon points={hex(R)} fill="none" stroke={INK} strokeWidth="1.2" />
        </>
      );
      break;
    }
  }

  return (
    <g
      className={`token ${owner} ${covered ? 'covered' : 'shown'} ${selected ? 'selected' : ''} ${acted ? 'acted' : ''}`}
      style={{ transform: `translate(${x}px, ${y}px)` }}
    >
      {variant === 'v2' ? (
        <circle cx="2" cy="3" r={R * 0.92} fill="rgba(0,0,0,0.5)" filter="url(#token-shadow)" />
      ) : (
        <polygon points={hex(R, 2, 3)} fill="rgba(0,0,0,0.5)" filter="url(#token-shadow)" />
      )}
      {body}
      {exposed && (
        <g className="token-exposed" transform={`translate(${-R * 0.66},${-R * 0.56})`}>
          <circle r={R * 0.27} fill="#8e3b24" stroke={INK} strokeWidth="1" />
          <path d={`M${-R * 0.17} 0 Q0 ${-R * 0.15} ${R * 0.17} 0 Q0 ${R * 0.15} ${-R * 0.17} 0 Z`} fill={CREAM} />
          <circle r={R * 0.065} fill={INK} />
        </g>
      )}
      {selected && <polygon points={hex(R * 1.14)} className="token-select" />}
    </g>
  );
}
