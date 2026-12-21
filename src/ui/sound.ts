import type { Action, GameState, Player } from '../engine/types';
import { exposedToEnemy } from '../engine/beacon';

// Effetti sonori: pochi eventi, scelti per non martellare il giocatore.
// I file sono in public/sfx; provenienza e licenze in docs/CREDITI.md.

export type Sfx =
  | 'select'
  | 'move'
  | 'clash'
  | 'destroyed'
  | 'mine'
  | 'railgun'
  | 'ping'
  | 'exposed'
  | 'turn'
  | 'victory'
  | 'defeat';

const FILES: Record<Sfx, string[]> = {
  select: ['select'],
  move: ['move1', 'move2'],
  clash: ['clash'],
  destroyed: ['destroyed'],
  mine: ['mine'],
  railgun: ['railgun'],
  ping: ['ping'],
  exposed: ['exposed'],
  turn: ['turn'],
  victory: ['victory'],
  defeat: ['defeat'],
};

// Il volume relativo è già calibrato nei file (vedi docs/CREDITI.md): distruzione, mina,
// vittoria e sconfitta sono circa 8-10 LUFS più forti dei suoni di contorno.
const VOLUME: Record<Sfx, number> = {
  select: 0.8,
  move: 0.8,
  clash: 0.8,
  destroyed: 1,
  mine: 1,
  railgun: 0.8,
  ping: 0.8,
  exposed: 0.8,
  turn: 0.8,
  victory: 1,
  defeat: 1,
};

const MUTE_KEY = 'commando.muted';
const storage = typeof localStorage === 'undefined' ? null : localStorage; // assente nei test
let muted = storage?.getItem(MUTE_KEY) === '1';
const cache = new Map<string, HTMLAudioElement>();

export function isMuted(): boolean {
  return muted;
}

export function setMuted(m: boolean): void {
  muted = m;
  storage?.setItem(MUTE_KEY, m ? '1' : '0');
}

/** Suona un effetto; `soft` lo attenua (es. le mosse dell'avversario). */
export function play(sfx: Sfx, soft = false): void {
  if (muted) return;
  const names = FILES[sfx];
  const name = names[Math.floor(Math.random() * names.length)];
  let base = cache.get(name);
  if (!base) {
    base = new Audio(`${import.meta.env.BASE_URL}sfx/${name}.mp3`);
    cache.set(name, base);
  }
  const a = base.cloneNode() as HTMLAudioElement;
  a.volume = VOLUME[sfx] * (soft ? 0.6 : 1);
  a.play().catch(() => {}); // il browser può bloccare l'audio prima di un'interazione
}

/**
 * Suoni da riprodurre dopo un'azione, dal punto di vista di `viewer`.
 * Al massimo un suono principale (l'azione) e uno secondario (le sue conseguenze).
 */
export function soundsFor(prev: GameState, next: GameState, action: Action, viewer: Player): Sfx[] {
  if (next.phase === 'over') return [next.winner === viewer ? 'victory' : 'defeat'];

  const out: Sfx[] = [];
  if (action.kind === 'shoot') out.push('railgun');
  if (action.kind === 'move') {
    const target = prev.units.find((u) => u.pos.col === action.to.col && u.pos.row === action.to.row);
    const mover = prev.units.find((u) => u.id === action.unitId);
    if (!target) out.push('move');
    else if (target.type === 'mine' && mover?.type !== 'hacker') out.push('mine');
    else out.push('clash');
  }

  // Conseguenze, in ordine di importanza: una sola. La distruzione di un'unità ha la precedenza
  // (la Mina è già un'esplosione).
  const destroyed = next.fallen.length > prev.fallen.length && out[0] !== 'mine';
  const droneLog = next.log.slice(prev.log.length).some((e) => e.text.startsWith('Un Drone rileva'));
  const exposedBefore = prev.units.filter((u) => u.owner === viewer && exposedToEnemy(prev, u)).length;
  const exposedNow = next.units.filter((u) => u.owner === viewer && exposedToEnemy(next, u)).length;
  const combat = out.length > 0 && out[0] !== 'move'; // lo scontro rivela già, e si sente
  if (destroyed) out.push('destroyed');
  else if (droneLog) out.push('ping');
  else if (exposedNow > exposedBefore && !combat) out.push('exposed');
  else if (action.kind === 'endTurn' && next.current === viewer) out.push('turn');

  return out.slice(0, 2);
}
