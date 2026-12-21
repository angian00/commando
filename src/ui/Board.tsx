import { useMemo, useState } from 'react';
import type { Coord, GameState, Player } from '../engine/types';
import { allCoords, COLS, ROWS, terrainAt } from '../engine/map';
import { hexCorners, key, sameCoord, toPixel } from '../engine/hex';
import { BEACON_RANGE, SECTOR_WIDTH_DEG, isLit, nextBeacon, sectorCenterDeg } from '../engine/beacon';
import { visibleType } from '../engine/view';
import { UNIT_DEFS } from '../engine/units';
import { RadioMarker, type RadioVariant } from './RadioMarker';
import { FACTION, TokenDefs, UnitToken, type TokenVariant } from './UnitToken';
import { HEX, TERRAIN_DEFS, terrainSvg } from './terrainArt';

const SIZE = HEX;
const W = SIZE * Math.sqrt(3);
const MARGIN = 34;
const MARGIN_TOP = 34;
const BOARD_W = W * (COLS + 0.5);
const BOARD_H = SIZE * 1.5 * (ROWS - 1) + SIZE * 2;
const BOUNDS = { x: -W / 2, y: -SIZE, w: BOARD_W, h: BOARD_H };
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

interface Props {
  game: GameState;
  viewer: Player;
  showAll: boolean;
  selectedId: string | null;
  moves: Coord[];
  attacks: Coord[];
  shots: Coord[];
  onCellClick: (c: Coord) => void;
  tokenVariant?: TokenVariant;
  radioVariant?: RadioVariant;
}

/** Cono di luce del faro di una base, con il proiettore; ruota con una transizione. */
function BeaconLight({ owner, game }: { owner: Player; game: GameState }) {
  const { x, y } = toPixel(game.radios[owner], SIZE);
  const r = (BEACON_RANGE + 0.55) * W;
  const half = (SECTOR_WIDTH_DEG / 2) * (Math.PI / 180);
  const wedge = `M0 0 L${r * Math.cos(-half)} ${r * Math.sin(-half)} A${r} ${r} 0 0 1 ${r * Math.cos(half)} ${r * Math.sin(half)} Z`;
  const angle = sectorCenterDeg(owner, game.beacons[owner].sector);
  const nextAngle = sectorCenterDeg(owner, nextBeacon(game.beacons[owner]).sector);
  return (
    <g transform={`translate(${x},${y})`} className="beacon">
      <g style={{ transform: `rotate(${nextAngle}deg)` }} className="beacon-next">
        <path d={wedge} />
      </g>
      <g style={{ transform: `rotate(${angle}deg)` }} className="beacon-rot">
        <path d={wedge} fill="url(#beam)" className="beam" />
        <g transform={`translate(${SIZE * 1.12},0)`}>
          <rect x="-7" y="-9" width="12" height="18" rx="2.5" fill="#565a52" stroke="#1d1b17" strokeWidth="1.5" />
          <rect x="4" y="-7.5" width="3.5" height="15" rx="1.5" fill="#f4ecc8" stroke="#8d866a" strokeWidth="1" />
        </g>
      </g>
    </g>
  );
}

const CARD_W = 290;
const CARD_H = 84;

/** Scheda con le statistiche dell'unità, sopra (o sotto, vicino al bordo) la casella. */
function UnitCard({ x, y, owner, type }: { x: number; y: number; owner: Player; type: NonNullable<ReturnType<typeof visibleType>> }) {
  const def = UNIT_DEFS[type];
  const above = y - SIZE - CARD_H - 8 > -SIZE - MARGIN_TOP;
  const left = Math.min(Math.max(x - CARD_W / 2, -W / 2), BOARD_W - W / 2 - CARD_W);
  const top = above ? y - SIZE * 0.85 - CARD_H : y + SIZE * 0.85;
  return (
    <g className="unit-card" transform={`translate(${left},${top})`}>
      <rect x="2" y="3" width={CARD_W} height={CARD_H} rx="4" fill="rgba(0,0,0,0.45)" filter="url(#token-shadow)" />
      <rect width={CARD_W} height={CARD_H} rx="4" fill="#efe7d2" stroke="#1d1b17" strokeWidth="1.2" />
      <rect width="8" height={CARD_H} rx="2" fill={FACTION[owner].main} />
      <text x="20" y="25" className="card-title">{def.name.toUpperCase()}</text>
      <text x={CARD_W - 14} y="25" textAnchor="end" className="card-stats">
        FORZA {def.strength ?? '—'} · MOV {def.move}
      </text>
      <line x1="20" y1="35" x2={CARD_W - 14} y2="35" stroke="#1d1b17" strokeOpacity="0.25" />
      <foreignObject x="20" y="40" width={CARD_W - 34} height={CARD_H - 44}>
        <div className="card-text">{def.ability}</div>
      </foreignObject>
    </g>
  );
}

export function Board({ game, viewer, showAll, selectedId, moves, attacks, shots, onCellClick, tokenVariant = 'v3', radioVariant = 'p2' }: Props) {
  const has = (list: Coord[], c: Coord) => list.some((x) => sameCoord(x, c));
  const coords = allCoords();
  const vb = `${-W / 2 - MARGIN} ${-SIZE - MARGIN_TOP} ${BOARD_W + MARGIN * 2} ${BOARD_H + MARGIN_TOP + MARGIN}`;

  const [hover, setHover] = useState<Coord | null>(null);

  // Il terreno è fisso: lo generiamo una volta sola.
  const terrain = useMemo(() => terrainSvg(BOUNDS, 'board-clip'), []);

  // Scheda dell'unità sotto il mouse, solo se il suo tipo è visibile.
  // Per l'unità selezionata la scheda è già nel pannello laterale: qui coprirebbe le caselle evidenziate.
  const hovered = hover ? game.units.find((u) => sameCoord(u.pos, hover) && u.id !== selectedId) : undefined;
  const hoveredType = hovered ? (showAll ? hovered.type : visibleType(game, hovered, viewer)) : null;

  return (
    <svg className="board" viewBox={vb} preserveAspectRatio="xMidYMid meet" onMouseLeave={() => setHover(null)}>
      <defs dangerouslySetInnerHTML={{ __html: TERRAIN_DEFS }} />
      <defs>
        <clipPath id="board-clip">
          {coords.map((c) => {
            const { x, y } = toPixel(c, SIZE);
            return <polygon key={key(c)} points={hexCorners(x, y, SIZE)} />;
          })}
        </clipPath>
        <radialGradient id="lit-cell" cx="0.5" cy="0.5" r="0.6">
          <stop offset="0" stopColor="rgba(255,246,215,0.42)" />
          <stop offset="1" stopColor="rgba(255,246,215,0.16)" />
        </radialGradient>
        <radialGradient id="beam" gradientUnits="userSpaceOnUse" cx="0" cy="0" r={(BEACON_RANGE + 0.55) * W}>
          <stop offset="0" stopColor="rgba(255,248,220,0.5)" />
          <stop offset="0.8" stopColor="rgba(255,248,220,0.18)" />
          <stop offset="1" stopColor="rgba(255,248,220,0)" />
        </radialGradient>
        <TokenDefs />
      </defs>

      {/* Cornice e coordinate */}
      <rect x={-W / 2 - 16} y={-SIZE - 16} width={BOARD_W + 32} height={BOARD_H + 32} rx="4" className="board-frame" />
      {Array.from({ length: COLS }, (_, i) => (
        <text key={`c${i}`} x={W * (i + 0.25)} y={BOARD_H - SIZE + 27} className="coord-label">{LETTERS[i]}</text>
      ))}
      {Array.from({ length: ROWS }, (_, i) => (
        <text key={`r${i}`} x={-W / 2 - 25} y={SIZE * 1.5 * i} dy="0.35em" className="coord-label">{i + 1}</text>
      ))}

      <g dangerouslySetInnerHTML={{ __html: terrain }} />

      {/* Fari delle basi */}
      <g clipPath="url(#board-clip)">
        <BeaconLight owner="blue" game={game} />
        <BeaconLight owner="red" game={game} />
      </g>
      {coords.filter((c) => isLit(game, c)).map((c) => {
        const { x, y } = toPixel(c, SIZE);
        return <polygon key={key(c)} points={hexCorners(x, y, SIZE)} fill="url(#lit-cell)" className="lit-cell" />;
      })}
      {coords.filter((c) => isLit(game, c, true) && !isLit(game, c)).map((c) => {
        const { x, y } = toPixel(c, SIZE);
        return <polygon key={key(c)} points={hexCorners(x, y, SIZE * 0.9)} className="next-lit" />;
      })}

      {/* Radio */}
      {(['blue', 'red'] as Player[]).map((p) => {
        const { x, y } = toPixel(game.radios[p], SIZE);
        return (
          <g key={p} transform={`translate(${x},${y})`}>
            <RadioMarker owner={p} size={SIZE} variant={radioVariant} />
          </g>
        );
      })}

      {/* Evidenziazioni */}
      {coords.map((c) => {
        const cls = has(attacks, c) ? 'can-attack' : has(shots, c) ? 'can-shoot' : has(moves, c) ? 'can-move' : null;
        if (!cls) return null;
        const { x, y } = toPixel(c, SIZE);
        return <polygon key={key(c)} points={hexCorners(x, y, SIZE * 0.9)} className={`hl ${cls}`} />;
      })}

      {/* Unità */}
      {game.units.map((u) => {
        const { x, y } = toPixel(u.pos, SIZE);
        return (
          <UnitToken
            key={u.id}
            x={x}
            y={y}
            size={SIZE}
            owner={u.owner}
            type={showAll ? u.type : visibleType(game, u, viewer)}
            selected={u.id === selectedId}
            acted={u.acted && u.owner === game.current}
            variant={tokenVariant}
          />
        );
      })}

      {hovered && hoveredType && <UnitCard x={toPixel(hovered.pos, SIZE).x} y={toPixel(hovered.pos, SIZE).y} owner={hovered.owner} type={hoveredType} />}

      {/* Livello dei click, sopra tutto */}
      {coords.map((c) => {
        const { x, y } = toPixel(c, SIZE);
        return (
          <polygon key={key(c)} points={hexCorners(x, y, SIZE)} className={`hit ${terrainAt(c)}`} onClick={() => onCellClick(c)} onMouseEnter={() => setHover(c)} />
        );
      })}
    </svg>
  );
}
