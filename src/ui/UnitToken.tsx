import type { Player, UnitType } from '../engine/types';
import { UNIT_DEFS } from '../engine/units';

interface Props {
  x: number;
  y: number;
  size: number;
  owner: Player;
  type: UnitType | null; // null = coperta
  selected: boolean;
  acted: boolean;
}

export function UnitToken({ x, y, size, owner, type, selected, acted }: Props) {
  const r = size * 0.62;
  return (
    <g
      className={`token ${owner} ${type ? 'shown' : 'covered'} ${selected ? 'selected' : ''} ${acted ? 'acted' : ''}`}
      transform={`translate(${x},${y})`}
    >
      <circle r={r} className="token-body" />
      {type ? (
        <text className="token-glyph" dy="0.35em">{UNIT_DEFS[type].glyph}</text>
      ) : (
        <text className="token-glyph" dy="0.35em">?</text>
      )}
    </g>
  );
}
