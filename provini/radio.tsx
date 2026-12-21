// Pagina di confronto delle proposte per la Radio, con i componenti reali del gioco.
import { createRoot } from 'react-dom/client';
import type { Coord, Player, UnitType } from '../src/engine/types';
import { toPixel } from '../src/engine/hex';
import { HEX, TERRAIN_DEFS, terrainSvg } from '../src/ui/terrainArt';
import { RadioMarker, RADIO_VARIANTS, type RadioVariant } from '../src/ui/RadioMarker';
import { TokenDefs, UnitToken } from '../src/ui/UnitToken';
import '../src/styles.css';

const NAMES: Record<RadioVariant, [string, string]> = {
  p1: ['Antenna su rombo', 'Placca a rombo color osso con bordo di fazione: forma diversa da tutte le unità. Le punte spuntano sopra e sotto un segnalino.'],
  p2: ['Bersaglio', 'Anelli concentrici da “obiettivo”: richiama il capture-the-flag. L’anello esterno resta visibile attorno all’unità.'],
  p3: ['Base con bandierina', 'La casella intera diventa la base, tinta e bordata. Una bandierina svetta oltre il bordo, anche con un’unità sopra.'],
  p4: ['Parabola su piazzola', 'Piazzola ottagonale con bordo a strisce di sicurezza e una parabola. La più “tecnologica”.'],
};

const W = HEX * Math.sqrt(3);
const CELLS: Coord[] = [0, 1, 2, 3].map((col) => ({ col, row: 0 }));
const SCENES: { owner: Player; unit: [UnitType | null, Player] | null }[] = [
  { owner: 'blue', unit: null },
  { owner: 'blue', unit: [null, 'red'] },
  { owner: 'red', unit: null },
  { owner: 'red', unit: ['trooper', 'blue'] },
];

function Patch({ variant }: { variant: RadioVariant }) {
  const bounds = { x: -W / 2, y: -HEX, w: W * 4, h: HEX * 2 };
  const clipId = `clip-${variant}`;
  return (
    <svg viewBox={`${-W / 2 - 10} ${-HEX - 40} ${W * 4 + 20} ${HEX * 2 + 60}`} style={{ marginTop: 12 }}>
      <defs dangerouslySetInnerHTML={{ __html: TERRAIN_DEFS }} />
      <defs>
        <clipPath id={clipId}>
          {CELLS.map((c) => {
            const { x, y } = toPixel(c, HEX);
            const pts = Array.from({ length: 6 }, (_, i) => {
              const a = (Math.PI / 180) * (60 * i - 30);
              return `${x + HEX * Math.cos(a)},${y + HEX * Math.sin(a)}`;
            }).join(' ');
            return <polygon key={c.col} points={pts} />;
          })}
        </clipPath>
        <TokenDefs />
      </defs>
      <g dangerouslySetInnerHTML={{ __html: terrainSvg(bounds, clipId, CELLS) }} />
      {CELLS.map((c, i) => {
        const { x, y } = toPixel(c, HEX);
        const sc = SCENES[i];
        return (
          <g key={i}>
            <g transform={`translate(${x},${y})`}><RadioMarker owner={sc.owner} size={HEX} variant={variant} /></g>
            {sc.unit && <UnitToken x={x} y={y} size={HEX} owner={sc.unit[1]} type={sc.unit[0]} selected={false} acted={false} />}
          </g>
        );
      })}
    </svg>
  );
}

createRoot(document.getElementById('root')!).render(
  <div className="grid">
    {RADIO_VARIANTS.map((v) => (
      <div className="card" key={v}>
        <h2><b>{v.toUpperCase()}</b>{NAMES[v][0]}</h2>
        <Patch variant={v} />
        <p>{NAMES[v][1]}</p>
      </div>
    ))}
  </div>,
);
