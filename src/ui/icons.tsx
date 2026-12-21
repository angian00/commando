// Icone vettoriali delle unità e degli emblemi di fazione.
// Disegnate in un box di circa ±10 unità centrato nell'origine e colorate con currentColor.
import type { Player, UnitType } from '../engine/types';

function starPoints(cx: number, cy: number, outer: number, inner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / 180) * (-90 + i * 36);
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

const DARK = 'rgba(0,0,0,0.75)';

const ICONS: Record<UnitType, JSX.Element> = {
  commander: (
    <g>
      <polygon points={starPoints(0, -3.5, 6.6, 2.7)} fill="currentColor" />
      <path d="M-6 4.2 L0 7 L6 4.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M-6 7.6 L0 10.4 L6 7.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </g>
  ),
  titan: (
    <g fill="currentColor" transform="scale(0.86)">
      <rect x="-3" y="-10.5" width="6" height="3.5" rx="1" />
      <polygon points="-6,-6 6,-6 7.5,1.5 -7.5,1.5" />
      <rect x="-10.5" y="-6.5" width="3.5" height="7" rx="1" />
      <rect x="7" y="-6.5" width="3.5" height="7" rx="1" />
      <rect x="-10" y="0.5" width="2" height="5.5" />
      <rect x="8" y="0.5" width="2" height="5.5" />
      <polygon points="-6.5,2 -2,2 -2.8,10.5 -7.5,10.5" />
      <polygon points="6.5,2 2,2 2.8,10.5 7.5,10.5" />
      <rect x="-2" y="-9.6" width="4" height="1.2" fill={DARK} />
      <circle cx="0" cy="-2.5" r="1.8" fill={DARK} />
    </g>
  ),
  trooper: (
    <g>
      <path d="M-8 2 Q-8.5 -9.5 0 -9.5 Q8.5 -9.5 8 2 L6 8.5 L-6 8.5 Z" fill="currentColor" />
      <path d="M-6.5 -2.5 L6.5 -2.5 L4.5 2.8 L-4.5 2.8 Z" fill={DARK} />
      <path d="M-5 -1.2 L5 -1.2" stroke="currentColor" strokeWidth="0.8" opacity="0.8" />
      <path d="M5 -8.5 L7 -10.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <rect x="-3" y="5" width="6" height="1.4" fill={DARK} />
    </g>
  ),
  railgun: (
    <g stroke="currentColor" fill="none" strokeLinecap="round">
      <circle r="6.6" strokeWidth="1.8" />
      <circle r="3" strokeWidth="1" opacity="0.7" />
      <path d="M0 -10 L0 -4.5 M0 10 L0 4.5 M-9.6 0 L-4.5 0 M9.6 0 L4.5 0" strokeWidth="2" />
      <circle r="1.4" fill="currentColor" stroke="none" />
    </g>
  ),
  drone: (
    <g stroke="currentColor" strokeLinecap="round">
      <path d="M-5.4 -5.4 L5.4 5.4 M5.4 -5.4 L-5.4 5.4" strokeWidth="2" />
      <g fill="none" strokeWidth="1.3">
        <circle cx="-5.6" cy="-5.6" r="3" />
        <circle cx="5.6" cy="-5.6" r="3" />
        <circle cx="-5.6" cy="5.6" r="3" />
        <circle cx="5.6" cy="5.6" r="3" />
      </g>
      <rect x="-3" y="-3" width="6" height="6" rx="1.2" transform="rotate(45)" fill="currentColor" stroke="none" />
      <circle r="1.2" fill={DARK} stroke="none" />
    </g>
  ),
  hacker: (
    <g>
      <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M-3.5 -10 L-3.5 -7 M0 -10 L0 -7 M3.5 -10 L3.5 -7" />
        <path d="M-3.5 10 L-3.5 7 M0 10 L0 7 M3.5 10 L3.5 7" />
        <path d="M-9.2 -3.5 L-7 -3.5 M-9.2 0 L-7 0 M-9.2 3.5 L-7 3.5" />
        <path d="M9.2 -3.5 L7 -3.5 M9.2 0 L7 0 M9.2 3.5 L7 3.5" />
      </g>
      <rect x="-7" y="-7" width="14" height="14" rx="2" fill="currentColor" />
      <path d="M1.5 -5 L-3.2 1 L-0.2 1 L-1.5 5.2 L3.2 -0.8 L0.2 -0.8 Z" fill={DARK} />
    </g>
  ),
  mine: (
    <g>
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        {Array.from({ length: 8 }, (_, i) => {
          const a = (Math.PI / 4) * i;
          return <line key={i} x1={Math.cos(a) * 5} y1={Math.sin(a) * 5} x2={Math.cos(a) * 8.2} y2={Math.sin(a) * 8.2} />;
        })}
      </g>
      <circle r="6" fill="currentColor" />
      <circle r="2.2" fill={DARK} />
      <circle cx="-2" cy="-2.2" r="1" fill="#fff" opacity="0.5" />
    </g>
  ),
  hologram: (
    <g fill="none" stroke="currentColor" strokeWidth="1.5">
      <g className="holo-flicker">
        <circle cx="0" cy="-5.5" r="3.4" strokeDasharray="2 1.5" />
        <path d="M-6.5 6 Q-6.5 -1 0 -1 Q6.5 -1 6.5 6" strokeDasharray="2 1.5" />
        <path d="M-5.5 2 L5.5 2 M-6 4.5 L6 4.5" strokeWidth="0.6" opacity="0.6" />
      </g>
      <ellipse cx="0" cy="8.5" rx="6.5" ry="1.8" fill="currentColor" stroke="none" />
    </g>
  ),
};

export function UnitIcon({ type, scale = 1 }: { type: UnitType; scale?: number }) {
  return <g className="unit-icon" transform={`scale(${scale})`}>{ICONS[type]}</g>;
}

/** Emblema mostrato sulle unità coperte. */
export function FactionEmblem({ owner, scale = 1 }: { owner: Player; scale?: number }) {
  return (
    <g className="unit-icon emblem" transform={`scale(${scale})`} fill="currentColor">
      {owner === 'blue' ? (
        <>
          <path d="M-8 -1 L0 -8 L8 -1 L8 2.5 L0 -4.2 L-8 2.5 Z" />
          <path d="M-8 5 L0 -2 L8 5 L8 8.5 L0 1.8 L-8 8.5 Z" opacity="0.7" />
        </>
      ) : (
        <>
          <path d="M-9 -7 L9 -7 L0 9 Z M-5.3 -4.8 L0 4.6 L5.3 -4.8 Z" fillRule="evenodd" />
          <circle cx="0" cy="-2.6" r="1.8" />
        </>
      )}
    </g>
  );
}
