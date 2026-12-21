import type { Coord, GameState, Player } from '../engine/types';
import { allCoords, COLS, ROWS, terrainAt } from '../engine/map';
import { hexCorners, key, sameCoord, toPixel } from '../engine/hex';
import { isLit, nextSearchlightCol } from '../engine/rules';
import { visibleType } from '../engine/view';
import { UnitToken } from './UnitToken';

const SIZE = 30;
const PAD = SIZE * 1.2;

interface Props {
  game: GameState;
  viewer: Player;
  showAll: boolean;
  selectedId: string | null;
  moves: Coord[];
  attacks: Coord[];
  shots: Coord[];
  onCellClick: (c: Coord) => void;
}

export function Board({ game, viewer, showAll, selectedId, moves, attacks, shots, onCellClick }: Props) {
  const width = SIZE * Math.sqrt(3) * (COLS + 0.5) + PAD * 2;
  const height = SIZE * 1.5 * (ROWS - 1) + SIZE * 2 + PAD * 2;
  const has = (list: Coord[], c: Coord) => list.some((x) => sameCoord(x, c));
  const nextLit = nextSearchlightCol(game);

  return (
    <svg className="board" viewBox={`${-PAD} ${-PAD} ${width} ${height}`}>
      <g transform={`translate(${(SIZE * Math.sqrt(3)) / 2},${SIZE})`}>
        {allCoords().map((c) => {
          const { x, y } = toPixel(c, SIZE);
          const terrain = terrainAt(c);
          const radioOf = (['blue', 'red'] as Player[]).find((p) => sameCoord(game.radios[p], c));
          const cls = [
            'cell',
            terrain,
            isLit(game, c) ? 'lit' : '',
            c.col === nextLit ? 'next-lit' : '',
            has(moves, c) ? 'can-move' : '',
            has(attacks, c) ? 'can-attack' : '',
            has(shots, c) ? 'can-shoot' : '',
          ].join(' ');
          return (
            <g key={key(c)} onClick={() => onCellClick(c)}>
              <polygon points={hexCorners(x, y, SIZE * 0.96)} className={cls} />
              {radioOf && (
                <text x={x} y={y} dy="0.35em" className={`radio ${radioOf}`}>⟟</text>
              )}
              {terrain === 'rock' && <text x={x} y={y} dy="0.35em" className="terrain-glyph">▲</text>}
              {terrain === 'ruins' && <text x={x} y={y} dy="0.35em" className="terrain-glyph">▦</text>}
            </g>
          );
        })}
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
            />
          );
        })}
      </g>
    </svg>
  );
}
