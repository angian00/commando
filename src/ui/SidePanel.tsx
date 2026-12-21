import type { GameState, Unit } from '../engine/types';
import { UNIT_DEFS, COMMAND_POINTS } from '../engine/units';
import { MiniToken } from './Rules';
import { exposedToEnemy } from '../engine/beacon';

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
        <div className="hud-row">
          <span>TURNO</span>
          <span className={`turn ${game.current} ${myTurn ? '' : 'waiting'}`}>
            {game.phase === 'over' ? 'Fine partita' : myTurn ? 'Blu · tocca a te' : 'Rosso · in azione'}
          </span>
        </div>
        <div className="hud-row" title="Tue unità che il nemico vede in questo momento (rivelate o nella luce del suo faro)">
          <span>SCOPERTE AL NEMICO</span>
          <strong className="exposed-count">
            {game.units.filter((u) => u.owner === 'blue' && exposedToEnemy(game, u)).length}
            <small> / {game.units.filter((u) => u.owner === 'blue').length}</small>
          </strong>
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
            <div className="unit-head">
              <MiniToken type={selected.type} size={64} />
              <div>
                <h3>{def.name}</h3>
                <div className="stat"><span>FORZA</span><b>{def.strength ?? '—'}</b></div>
                <div className="stat"><span>MOVIMENTO</span><b>{def.move}</b></div>
              </div>
            </div>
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
