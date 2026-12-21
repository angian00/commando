import { useMemo, useState } from 'react';
import type { Coord, GameState, Player } from '../engine/types';
import { allCoords, COLS, ROWS, terrainAt } from '../engine/map';
import { hexCorners, key, sameCoord, toPixel } from '../engine/hex';
import { isLit, nextSearchlightCol } from '../engine/rules';
import { visibleType } from '../engine/view';
import { UNIT_DEFS } from '../engine/units';
import { RadioMarker, type RadioVariant } from './RadioMarker';
import { FACTION, TokenDefs, UnitToken, type TokenVariant } from './UnitToken';
import { HEX, TERRAIN_DEFS, terrainSvg } from './terrainArt';

const SIZE = HEX;
const W = SIZE * Math.sqrt(3);
const MARGIN = 34;
const MARGIN_TOP = 78; // spazio per il proiettore del Riflettore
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

function Searchlight({ col, nextCol }: { col: number; nextCol: number }) {
  const cx = W * (col + 0.25);
  const nx = W * (nextCol + 0.25);
  const lampY = -SIZE - 46;
  return (
    <>
      <g className="beam-ghost" style={{ transform: `translateX(${nx}px)` }}>
        <path d={`M0 ${lampY + 12} L0 ${BOARD_H - SIZE}`} />
      </g>
      <g className="searchlight" style={{ transform: `translateX(${cx}px)` }}>
        <polygon
          points={`-8,${lampY + 10} 8,${lampY + 10} ${W * 0.8},${-SIZE} ${W * 0.8},${BOARD_H - SIZE} ${-W * 0.8},${BOARD_H - SIZE} ${-W * 0.8},${-SIZE}`}
          fill="url(#beam)"
          filter="url(#soft)"
          className="beam"
        />
        <g transform={`translate(0,${lampY})`}>
          <rect x="-4" y="-16" width="8" height="9" fill="#3b3e38" />
          <rect x="-14" y="-8" width="28" height="16" rx="3" fill="#565a52" stroke="#262823" strokeWidth="1.5" />
          <rect x="-14" y="-3" width="28" height="2" fill="#3b3e38" />
          <ellipse cy="9" rx="11" ry="3.4" fill="#f4ecc8" stroke="#8d866a" strokeWidth="1" />
        </g>
      </g>
    </>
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
  const nextLit = nextSearchlightCol(game);
  const coords = allCoords();
  const vb = `${-W / 2 - MARGIN} ${-SIZE - MARGIN_TOP} ${BOARD_W + MARGIN * 2} ${BOARD_H + MARGIN_TOP + MARGIN}`;

  const [hover, setHover] = useState<Coord | null>(null);

  // Il terreno è fisso: lo generiamo una volta sola.
  const terrain = useMemo(() => terrainSvg(BOUNDS, 'board-clip'), []);

  // Scheda dell'unità sotto il mouse, solo se il suo tipo è visibile.
  const hovered = hover ? game.units.find((u) => sameCoord(u.pos, hover)) : undefined;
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
        <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="rgba(255,248,220,0.38)" />
          <stop offset="1" stopColor="rgba(255,248,220,0.04)" />
        </linearGradient>
        <filter id="soft" x="-50%" y="-10%" width="200%" height="120%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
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

      {/* Riflettore */}
      {coords.filter((c) => isLit(game, c)).map((c) => {
        const { x, y } = toPixel(c, SIZE);
        return <polygon key={key(c)} points={hexCorners(x, y, SIZE)} fill="url(#lit-cell)" className="lit-cell" />;
      })}
      {coords.filter((c) => c.col === nextLit).map((c) => {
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

      <Searchlight col={game.searchlight.col} nextCol={nextLit} />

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
