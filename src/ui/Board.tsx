import { useMemo, useState } from 'react';
import type { Coord, GameState, Player } from '../engine/types';
import { allCoords, COLS, ROWS, terrainAt } from '../engine/map';
import { hexCorners, key, sameCoord, toPixel } from '../engine/hex';
import { BEACON_RANGE, SECTOR_WIDTH_DEG, exposedToEnemy, isJammed, isLit, litBy, sectorCenterDeg } from '../engine/beacon';
import { visibleType } from '../engine/view';
import { COVER_BONUS, UNIT_DEFS } from '../engine/units';
import type { Intel } from '../ai/intel';
import { RadioMarker, type RadioVariant } from './RadioMarker';
import { FACTION, TokenDefs, UnitToken, type TokenVariant } from './UnitToken';
import { HEX, TERRAIN_DEFS, terrainSvg } from './terrainArt';

const SIZE = HEX;
const W = SIZE * Math.sqrt(3);
const MARGIN = 22;
const MARGIN_TOP = 22;
const BOARD_W = W * (COLS + 0.5);
const BOARD_H = SIZE * 1.5 * (ROWS - 1) + SIZE * 2;
const BOUNDS = { x: -W / 2, y: -SIZE, w: BOARD_W, h: BOARD_H };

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
  /** Ultimo movimento dell'avversario, mostrato con una freccia che svanisce. */
  lastMove?: { from: Coord; to: Coord; id: number } | null;
  /** Deduzioni del giocatore sulle unità nemiche coperte. */
  intel?: Intel;
}

/** Cono di luce del faro di una base, con il proiettore; ruota con una transizione. */
function BeaconLight({ owner, game }: { owner: Player; game: GameState }) {
  const { x, y } = toPixel(game.radios[owner], SIZE);
  const r = (BEACON_RANGE + 0.55) * W;
  const half = (SECTOR_WIDTH_DEG / 2) * (Math.PI / 180);
  const wedge = `M0 0 L${r * Math.cos(-half)} ${r * Math.sin(-half)} A${r} ${r} 0 0 1 ${r * Math.cos(half)} ${r * Math.sin(half)} Z`;
  const angle = sectorCenterDeg(owner, game.beacons[owner].sector);
  const jammed = isJammed(game, owner);
  // Il cono è ritagliato sulle caselle davvero illuminate: in verticale la portata è più corta che in diagonale.
  const clipId = `beam-clip-${owner}`;
  const litCells = allCoords().filter((c) => litBy(game, c, owner));
  return (
    <g transform={`translate(${x},${y})`} className={`beacon ${jammed ? 'jammed' : ''}`}>
      <clipPath id={clipId}>
        {litCells.map((c) => {
          const p = toPixel(c, SIZE);
          return <polygon key={key(c)} points={hexCorners(p.x - x, p.y - y, SIZE)} />;
        })}
      </clipPath>
      {!jammed && (
        <g clipPath={`url(#${clipId})`}>
          <g style={{ transform: `rotate(${angle}deg)` }} className="beacon-rot">
            <path d={wedge} fill="url(#beam)" className="beam" />
          </g>
        </g>
      )}
      {/* Proiettore stilizzato: una piccola lente sul bordo del bersaglio. */}
      <g style={{ transform: `rotate(${angle}deg)` }} className="beacon-rot">
        <path d={`M${SIZE * 0.93} -6 A6 6 0 0 1 ${SIZE * 0.93} 6 Z`} className="lamp" />
      </g>
    </g>
  );
}

const CARD_W = 290;
const CARD_H = 84;

const TERRAIN_INFO = {
  ruins: { title: 'ROVINE', text: `Copertura: chi difende qui ha +${COVER_BONUS} di forza. Bloccano il tiro del Railgun.` },
  rock: { title: 'ROCCE', text: 'Impraticabili: non ci si entra, e bloccano il tiro del Railgun.' },
} as const;

interface CardInfo {
  accent: string;
  title: string;
  stats?: string;
  text: string;
}

/** Riquadro informativo sopra (o sotto, vicino al bordo) la casella: unità, deduzioni o terreno. */
function InfoCard({ x, y, info }: { x: number; y: number; info: CardInfo }) {
  const above = y - SIZE - CARD_H - 8 > -SIZE - MARGIN_TOP;
  const left = Math.min(Math.max(x - CARD_W / 2, -W / 2), BOARD_W - W / 2 - CARD_W);
  const top = above ? y - SIZE * 0.85 - CARD_H : y + SIZE * 0.85;
  return (
    <g className="unit-card" transform={`translate(${left},${top})`}>
      <rect x="2" y="3" width={CARD_W} height={CARD_H} rx="4" fill="rgba(0,0,0,0.45)" filter="url(#token-shadow)" />
      <rect width={CARD_W} height={CARD_H} rx="4" fill="#efe7d2" stroke="#1d1b17" strokeWidth="1.2" />
      <rect width="8" height={CARD_H} rx="2" fill={info.accent} />
      <text x="20" y="25" className="card-title">{info.title}</text>
      {info.stats && (
        <text x={CARD_W - 14} y="25" textAnchor="end" className="card-stats">{info.stats}</text>
      )}
      <line x1="20" y1="35" x2={CARD_W - 14} y2="35" stroke="#1d1b17" strokeOpacity="0.25" />
      <foreignObject x="20" y="40" width={CARD_W - 34} height={CARD_H - 44}>
        <div className="card-text">{info.text}</div>
      </foreignObject>
    </g>
  );
}

const pct = (p: number) => `${Math.round(p * 100)}%`;

/** Contenuto del riquadro per la casella `c`, oppure null se non c'è niente da dire. */
function cardFor(c: Coord, game: GameState, viewer: Player, showAll: boolean, intel: Intel | undefined, selectedId: string | null): CardInfo | null {
  const terrain = terrainAt(c);
  const cover = terrain === 'ruins' ? ` In copertura nelle Rovine: +${COVER_BONUS} in difesa.` : '';
  const u = game.units.find((x) => sameCoord(x.pos, c));
  // Per l'unità selezionata la scheda è già nel pannello laterale: qui coprirebbe le caselle evidenziate.
  if (u && u.id === selectedId) return null;
  if (!u) return terrain === 'open' ? null : { accent: '#6b5a3a', ...TERRAIN_INFO[terrain] };

  const type = showAll ? u.type : visibleType(game, u, viewer);
  if (type) {
    const def = UNIT_DEFS[type];
    const bonus = cover && def.strength !== null ? `+${COVER_BONUS}` : '';
    return {
      accent: FACTION[u.owner].main,
      title: def.name.toUpperCase(),
      stats: `FORZA ${def.strength ?? '—'}${bonus} · MOV ${def.move}`,
      text: def.ability + (bonus ? cover : ''),
    };
  }

  // Unità nemica coperta: ciò che si può dedurre dai suoi movimenti e dalle unità già viste.
  if (!intel) return null;
  const dist = [...intel.distribution(game, u.id)].sort((a, b) => b[1] - a[1]);
  const step = intel.maxStep(u.id);
  const names = dist.map(([t, p]) => `${UNIT_DEFS[t].name} ${pct(p)}`);
  const text =
    dist.length === 1
      ? `Dedotta dai movimenti e dalle unità già viste: ${UNIT_DEFS[dist[0][0]].name}.`
      : `Possibili: ${names.slice(0, 4).join(' · ')}${names.length > 4 ? ` · altre ${names.length - 4}` : ''}.`;
  return {
    accent: FACTION[u.owner].main,
    title: 'COPERTA',
    stats: step > 0 ? `PASSO MAX ${step}` : 'MAI MOSSA',
    text: text + cover,
  };
}

export function Board({ game, viewer, showAll, selectedId, moves, attacks, shots, onCellClick, tokenVariant = 'v3', radioVariant = 'p2', lastMove = null, intel }: Props) {
  const has = (list: Coord[], c: Coord) => list.some((x) => sameCoord(x, c));
  const coords = allCoords();
  const vb = `${-W / 2 - MARGIN} ${-SIZE - MARGIN_TOP} ${BOARD_W + MARGIN * 2} ${BOARD_H + MARGIN_TOP + MARGIN}`;

  const [hover, setHover] = useState<Coord | null>(null);

  // Il terreno è fisso: lo generiamo una volta sola.
  const terrain = useMemo(() => terrainSvg(BOUNDS, 'board-clip'), []);

  const card = hover ? cardFor(hover, game, viewer, showAll, intel, selectedId) : null;
  // Quanti tipi restano possibili per un'unità nemica di cui non si sa nulla: oltre non c'è indizio.
  const baseline = intel ? intel.distribution(game, '').size : 0;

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
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 Z" fill="#8e3b24" />
        </marker>
      </defs>

      {/* Niente cornice né coordinate: il terreno si stacca dal fondo crema con un'ombra */}
      <g className="board-terrain" dangerouslySetInnerHTML={{ __html: terrain }} />

      {/* Fari delle basi */}
      <g clipPath="url(#board-clip)">
        <BeaconLight owner="blue" game={game} />
        <BeaconLight owner="red" game={game} />
      </g>
      {coords.filter((c) => isLit(game, c)).map((c) => {
        const { x, y } = toPixel(c, SIZE);
        return <polygon key={key(c)} points={hexCorners(x, y, SIZE)} fill="url(#lit-cell)" className="lit-cell" />;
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

      {/* Freccia dell'ultimo movimento avversario */}
      {lastMove && (() => {
        const a = toPixel(lastMove.from, SIZE);
        const b = toPixel(lastMove.to, SIZE);
        return (
          <g key={lastMove.id} className="last-move">
            <circle cx={a.x} cy={a.y} r={SIZE * 0.3} />
            <line x1={a.x} y1={a.y} x2={b.x - (b.x - a.x) * Math.min(0.9, (SIZE * 0.8) / Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)))} y2={b.y - (b.y - a.y) * Math.min(0.9, (SIZE * 0.8) / Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)))} markerEnd="url(#arrow)" />
          </g>
        );
      })()}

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
            exposed={u.owner === viewer && game.phase === 'play' && exposedToEnemy(game, u)}
            variant={tokenVariant}
          />
        );
      })}

      {/* Indizi sulle unità nemiche coperte: quanti tipi restano possibili */}
      {intel && !showAll && game.units.map((u) => {
        if (u.owner === viewer || visibleType(game, u, viewer)) return null;
        const n = intel.distribution(game, u.id).size;
        if (n >= baseline) return null;
        const { x, y } = toPixel(u.pos, SIZE);
        return (
          <g key={`intel-${u.id}`} transform={`translate(${x + SIZE * 0.42},${y + SIZE * 0.5})`} className="intel-badge">
            <rect x="-13" y="-9" width="26" height="18" rx="9" />
            <text y="0.5" dy="0.35em">{n === 1 ? '!' : `${n}?`}</text>
          </g>
        );
      })}

      {hover && card && <InfoCard x={toPixel(hover, SIZE).x} y={toPixel(hover, SIZE).y} info={card} />}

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
