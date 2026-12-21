import type { GameState, Unit } from '../engine/types';
import { UNIT_DEFS, COMMAND_POINTS } from '../engine/units';

interface Props {
  game: GameState;
  selected: Unit | null;
  myTurn: boolean;
  onEndTurn: () => void;
  onScan: () => void;
  onNewGame: () => void;
}

export function SidePanel({ game, selected, myTurn, onEndTurn, onScan, onNewGame }: Props) {
  const def = selected ? UNIT_DEFS[selected.type] : null;
  return (
    <aside className="panel">
      <section className="hud">
        <div className="hud-row">
          <span>ROUND</span>
          <strong>{game.round}</strong>
        </div>
        <div className={`turn ${game.current}`}>
          {game.phase === 'over' ? 'FINE PARTITA' : myTurn ? 'IL TUO TURNO' : 'TURNO NEMICO…'}
        </div>
        <div className="hud-row">
          <span>PUNTI COMANDO</span>
          <span className="pips">
            {Array.from({ length: COMMAND_POINTS }, (_, i) => (
              <i key={i} className={i < game.commandPoints ? 'on' : ''} />
            ))}
          </span>
        </div>
      </section>

      {game.phase === 'over' && (
        <section className={`result ${game.winner}`}>
          <h2>{game.winner === 'blue' ? 'MISSIONE COMPIUTA' : game.winner === 'red' ? 'MISSIONE FALLITA' : 'PAREGGIO'}</h2>
          <p>{game.winReason}</p>
          <button className="btn primary" onClick={onNewGame}>Nuova partita</button>
        </section>
      )}

      <section className="unit-info">
        {def && selected ? (
          <>
            <h3>{def.glyph} {def.name}</h3>
            <p>Forza {def.strength ?? '—'} · Movimento {def.move}</p>
            <p className="ability">{def.ability}</p>
            {selected.type === 'drone' && myTurn && !selected.acted && (
              <button className="btn" onClick={onScan}>◈ Scansione (1 PC)</button>
            )}
          </>
        ) : (
          <p className="hint">Seleziona una tua unità.</p>
        )}
      </section>

      <button className="btn primary end-turn" disabled={!myTurn} onClick={onEndTurn}>Fine turno ⏎</button>

      <section className="log">
        {game.log.slice(-12).reverse().map((e, i) => (
          <div key={i} className={`log-entry ${e.player}`}>
            <span className="log-round">R{e.round}</span> {e.text}
          </div>
        ))}
      </section>
    </aside>
  );
}
