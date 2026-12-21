// Pagina di confronto delle varianti dei segnalini, con i componenti reali del gioco.
import { createRoot } from 'react-dom/client';
import { createGame } from '../src/engine/setup';
import { Board } from '../src/ui/Board';
import { TokenDefs, UnitToken, TOKEN_VARIANTS, type TokenVariant } from '../src/ui/UnitToken';
import type { UnitType } from '../src/engine/types';
import '../src/styles.css';

const NAMES: Record<TokenVariant, [string, string]> = {
  v1: ['Chip opaco', 'La versione originale, con colori pieni e opachi, bordo interno sottile e icona color crema. Forza in un badge chiaro.'],
  v2: ['Disco con anello', 'Faccia chiara con icona scura, anello del colore di fazione. Le unità coperte hanno la faccia scura.'],
  v3: ['Placca chiara', 'Esagono color osso con bordo di fazione: molto contrasto sul verde. Le coperte sono a colore pieno.'],
  v4: ['Chip con barra', 'Come il chip opaco, con una barra in basso che riporta forza · movimento. Più informazioni a colpo d’occhio.'],
};
const TYPES: (UnitType | null)[] = ['commander', 'titan', 'trooper', 'railgun', 'drone', 'hacker', 'mine', 'hologram', null];

// Partita di esempio: fari al centro e una unità rossa rivelata.
const game = createGame(7);
game.beacons = { blue: { sector: 0, dir: 1 }, red: { sector: 0, dir: 1 } };
game.units.find((u) => u.owner === 'red' && u.type === 'titan')!.revealed = true;

function Strip({ variant }: { variant: TokenVariant }) {
  return (
    <svg viewBox="-40 -40 720 160" style={{ background: '#6f7d40', marginTop: 8 }}>
      <defs><TokenDefs /></defs>
      {(['blue', 'red'] as const).map((o, row) =>
        TYPES.map((t, i) => (
          <UnitToken key={`${o}${i}`} x={i * 78} y={row * 80} size={40} owner={o} type={t} selected={false} acted={false} variant={variant} />
        )),
      )}
    </svg>
  );
}

function Page() {
  return (
    <div className="grid">
      {TOKEN_VARIANTS.map((v) => (
        <div className="card" key={v}>
          <h2><b>{v.toUpperCase()}</b>{NAMES[v][0]}</h2>
          <Board game={game} viewer="blue" showAll={false} selectedId={null} moves={[]} attacks={[]} shots={[]} onCellClick={() => {}} tokenVariant={v} />
          <Strip variant={v} />
          <p>{NAMES[v][1]}</p>
        </div>
      ))}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Page />);
