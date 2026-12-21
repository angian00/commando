import { useEffect, useMemo, useRef, useState } from 'react';
import type { Action, Coord, GameState } from './engine/types';
import { createGame } from './engine/setup';
import { applyAction, getLegalActions, moveTargets, shootTargets, unitAt } from './engine/rules';
import { sameCoord } from './engine/hex';
import { AiBrain } from './ai/brain';
import { Intel } from './ai/intel';
import { Board } from './ui/Board';
import { SidePanel } from './ui/SidePanel';
import { MainMenu } from './ui/MainMenu';
import { RulesModal } from './ui/Rules';
import { TOKEN_VARIANTS, type TokenVariant } from './ui/UnitToken';
import { RADIO_VARIANTS, type RadioVariant } from './ui/RadioMarker';
import { isMuted, play, setMuted, soundsFor } from './ui/sound';

const HUMAN = 'blue';
const AI_DELAY_MS = 1300; // pausa tra le azioni dell'AI, per seguirle a occhio
const AUTO_END_DELAY_MS = 900; // pausa per vedere l'esito dell'ultima azione
const SECOND_SOUND_DELAY_MS = 280; // il suono delle conseguenze segue quello dell'azione

// Varianti grafiche scelte da URL (?tokens=v2&radio=p3), utili per confrontare i provini.
const params = new URLSearchParams(window.location.search);
const urlVariant = params.get('tokens') as TokenVariant | null;
const urlRadio = params.get('radio') as RadioVariant | null;
const RADIO_VARIANT: RadioVariant = urlRadio && RADIO_VARIANTS.includes(urlRadio) ? urlRadio : 'p2';
const TOKEN_VARIANT: TokenVariant = urlVariant && TOKEN_VARIANTS.includes(urlVariant) ? urlVariant : 'v3';

export default function App() {
  const [game, setGame] = useState<GameState | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false); // debug: mostra le unità nemiche
  const [showRules, setShowRules] = useState(false);
  const [lastMove, setLastMove] = useState<{ from: Coord; to: Coord; id: number } | null>(null);
  const rules = showRules && <RulesModal onClose={() => setShowRules(false)} />;

  const [muted, setMutedState] = useState(isMuted());
  const toggleMute = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };

  // Stato corrente anche per i timer dell'AI, che lo leggono dopo una pausa.
  const gameRef = useRef(game);
  gameRef.current = game;

  const dispatch = (a: Action) => {
    const s = gameRef.current;
    if (!s) return;
    let next: GameState;
    try {
      next = applyAction(s, a);
    } catch (e) {
      console.warn((e as Error).message); // azione non valida: lo stato non cambia
      return;
    }
    gameRef.current = next;
    setGame(next);
    setSelectedId(null);
    const soft = s.current !== HUMAN; // le mosse dell'AI suonano attenuate
    soundsFor(s, next, a, HUMAN).forEach((sfx, i) =>
      i === 0 ? play(sfx, soft) : setTimeout(() => play(sfx), SECOND_SOUND_DELAY_MS),
    );
  };

  // L'AI osserva ogni stato della partita, anche durante il turno del giocatore.
  // Il giocatore ha la stessa memoria dell'AI: le deduzioni compaiono sulla mappa.
  const brain = useRef(new AiBrain('red'));
  const intel = useRef(new Intel(HUMAN));
  useEffect(() => {
    if (!game) return;
    brain.current.observe(game);
  }, [game]);
  if (game) intel.current.observe(game); // prima del render, così gli indizi sono subito aggiornati

  const newGame = () => {
    brain.current = new AiBrain('red');
    intel.current = new Intel(HUMAN);
    setLastMove(null);
    setGame(createGame());
    setSelectedId(null);
  };

  // Turno dell'AI: un'azione alla volta, con una pausa per renderla leggibile.
  useEffect(() => {
    if (!game || game.phase !== 'play' || game.current === HUMAN) return;
    const t = setTimeout(() => {
      const action = game.commandPoints > 0 ? brain.current.choose(game) : ({ kind: 'endTurn' } as const);
      if (action.kind === 'move') {
        const from = game.units.find((u) => u.id === action.unitId)!.pos;
        setLastMove({ from, to: action.to, id: Date.now() });
      }
      dispatch(action);
    }, AI_DELAY_MS);
    return () => clearTimeout(t);
  }, [game]);

  // Fine turno automatica: quando i Punti Comando finiscono o nessuna unità può più agire.
  useEffect(() => {
    if (!game || game.phase !== 'play' || game.current !== HUMAN) return;
    if (game.commandPoints > 0 && getLegalActions(game).length > 1) return;
    const t = setTimeout(() => dispatch({ kind: 'endTurn' }), AUTO_END_DELAY_MS);
    return () => clearTimeout(t);
  }, [game]);

  const selected = game && selectedId ? game.units.find((u) => u.id === selectedId) ?? null : null;

  const targets = useMemo(() => {
    if (!game || !selected) return { moves: [], attacks: [], shots: [] as Coord[] };
    return { ...moveTargets(game, selected), shots: shootTargets(game, selected) };
  }, [game, selected]);

  if (!game)
    return (
      <>
        <MainMenu onStart={newGame} onRules={() => setShowRules(true)} />
        {rules}
      </>
    );

  const myTurn = game.phase === 'play' && game.current === HUMAN;

  const onCellClick = (c: Coord) => {
    if (!myTurn) return;
    if (selected) {
      if (targets.moves.some((m) => sameCoord(m, c)) || targets.attacks.some((m) => sameCoord(m, c)))
        return dispatch({ kind: 'move', unitId: selected.id, to: c });
      if (targets.shots.some((m) => sameCoord(m, c)))
        return dispatch({ kind: 'shoot', unitId: selected.id, target: c });
    }
    const u = unitAt(game, c);
    const id = u && u.owner === HUMAN ? u.id : null;
    if (id && id !== selectedId) play('select');
    setSelectedId(id);
  };

  return (
    <div className="app">
      <header className="topbar">
        <h1 className="stencil">COMMANDO</h1>
        <span className="subtitle">Settore 2087</span>
        <button className="link" onClick={() => setShowRules(true)}>Regole</button>
        <button className="link" onClick={toggleMute} title="Effetti sonori">
          {muted ? 'Audio: off' : 'Audio: on'}
        </button>
        <label className="debug">
          <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> debug: mostra tutto
        </label>
      </header>
      <main className="layout">
        <Board
          game={game}
          viewer={HUMAN}
          showAll={showAll}
          selectedId={selectedId}
          moves={targets.moves}
          attacks={targets.attacks}
          shots={targets.shots}
          onCellClick={onCellClick}
          tokenVariant={TOKEN_VARIANT}
          radioVariant={RADIO_VARIANT}
          lastMove={lastMove}
          intel={intel.current}
        />
        <SidePanel
          game={game}
          selected={selected}
          myTurn={myTurn}
          onEndTurn={() => dispatch({ kind: 'endTurn' })}
          onNewGame={newGame}
        />
      </main>
      {rules}
    </div>
  );
}
