// AI euristica con memoria osservativa. Non bara: usa solo ciò che il suo giocatore vede
// (posizioni, tipi rivelati o illuminati, unità cadute) e ciò che ne deduce.
import type { Action, Coord, GameState, Player, Unit, UnitType } from '../engine/types';
import { opponent } from '../engine/types';
import { RAILGUN_SHOT_STRENGTH, UNIT_DEFS } from '../engine/units';
import { getLegalActions, getUnit, resolveCombat, unitAt } from '../engine/rules';
import { visibleType } from '../engine/view';
import { distance, neighbors, sameCoord } from '../engine/hex';
import { isJammed, litBy } from '../engine/beacon';

const ALL_TYPES = Object.keys(UNIT_DEFS) as UnitType[];

/** Valore materiale delle unità; il Comandante vale la partita. */
const VALUE: Record<UnitType, number> = {
  commander: 1000, titan: 9, trooper: 6, railgun: 5, drone: 3, hacker: 7, mine: 3, hologram: 1,
};

/** Quanto ogni tipo è spinto ad avanzare verso la Radio nemica. */
const AGGRESSION: Record<UnitType, number> = {
  commander: 0, titan: 0.9, trooper: 1, railgun: 0.4, drone: 0.7, hacker: 1.4, mine: 0, hologram: 0.8,
};

const WIN = 100_000;

interface Track {
  pos: Coord;
  known: UnitType | null;
  candidates: Set<UnitType>;
}

export type Distribution = Map<UnitType, number>;

export class AiBrain {
  private tracks = new Map<string, Track>();

  constructor(
    readonly me: Player,
    private rnd: () => number = Math.random,
    /** `defense: false` riproduce l'AI precedente: serve solo per i confronti nei test. */
    private opts: { defense?: boolean } = {},
  ) {}

  private get defense(): boolean {
    return this.opts.defense ?? true;
  }

  /** Probabilità che un'unità nemica possa muoversi (cioè che non sia una Mina). */
  private mobile(s: GameState, id: string): number {
    return 1 - (this.distribution(s, id).get('mine') ?? 0);
  }

  private get enemy(): Player {
    return opponent(this.me);
  }

  // ---------------------------------------------------------------- osservazione

  /** Aggiorna la memoria confrontando lo stato visibile con quello precedente. */
  observe(s: GameState): void {
    for (const u of s.units) {
      if (u.owner !== this.enemy) continue;
      let t = this.tracks.get(u.id);
      if (!t) {
        t = { pos: u.pos, known: null, candidates: new Set(ALL_TYPES) };
        this.tracks.set(u.id, t);
      }
      const d = distance(t.pos, u.pos);
      if (d > 0) {
        // Ha percorso almeno d caselle: esclude i tipi più lenti (e le Mine, che non si muovono).
        t.candidates = new Set([...t.candidates].filter((ty) => UNIT_DEFS[ty].move >= d));
        t.pos = u.pos;
      }
      const seen = visibleType(s, u, this.me);
      if (seen) t.known = seen;
      if (t.known) t.candidates = new Set([t.known]);
    }
    for (const id of [...this.tracks.keys()]) if (!s.units.some((u) => u.id === id)) this.tracks.delete(id);
  }

  /** Distribuzione di probabilità sul tipo di un'unità nemica. */
  distribution(s: GameState, id: string): Distribution {
    const t = this.tracks.get(id);
    if (t?.known) return new Map([[t.known, 1]]);
    // Quante unità di ogni tipo devono ancora comparire tra quelle sconosciute.
    const left = new Map(ALL_TYPES.map((ty) => [ty, UNIT_DEFS[ty].count]));
    for (const f of s.fallen) if (f.owner === this.enemy) left.set(f.type, (left.get(f.type) ?? 0) - 1);
    for (const tr of this.tracks.values()) if (tr.known) left.set(tr.known, (left.get(tr.known) ?? 0) - 1);
    const cands = t ? [...t.candidates] : ALL_TYPES;
    let weights = cands.map((ty) => Math.max(0, left.get(ty) ?? 0));
    if (weights.every((w) => w === 0)) weights = cands.map(() => 1);
    const sum = weights.reduce((a, b) => a + b, 0);
    return new Map(cands.map((ty, i) => [ty, weights[i] / sum]));
  }

  // ---------------------------------------------------------------- scelta

  choose(s: GameState): Action {
    this.observe(s);
    let best: Action = { kind: 'endTurn' };
    let bestScore = 0.05; // sotto questa soglia conviene non agire
    for (const a of getLegalActions(s)) {
      if (a.kind === 'endTurn') continue;
      const score = this.score(s, a) + this.rnd() * 0.25;
      if (score > bestScore) {
        best = a;
        bestScore = score;
      }
    }
    return best;
  }

  private fake(type: UnitType, owner: Player, pos: Coord): Unit {
    return { id: `?${type}`, owner, type, pos, revealed: true, acted: false };
  }

  private ownValue(u: Unit): number {
    return VALUE[u.type];
  }

  /** Perdita attesa se la mia unità `u` resta in `c` durante il turno nemico. */
  private threat(s: GameState, u: Unit, c: Coord): number {
    let risk = 0;
    for (const e of s.units) {
      if (e.owner !== this.enemy) continue;
      const d = distance(e.pos, c);
      if (d === 0 || d > 3) continue;
      let p = 0;
      for (const [ty, pr] of this.distribution(s, e.id)) {
        const def = UNIT_DEFS[ty];
        if (!def.canAttack || def.move < d) continue;
        if (resolveCombat(this.fake(ty, this.enemy, e.pos), u).defenderDies) p += pr;
      }
      risk = Math.max(risk, p); // conta la minaccia peggiore, non la somma
    }
    return risk * this.ownValue(u);
  }

  /** Valore della posizione `c` per la mia unità `u`. */
  private position(s: GameState, u: Unit, c: Coord): number {
    const myRadio = s.radios[this.me];
    const enemyRadio = s.radios[this.enemy];
    let v = -AGGRESSION[u.type] * distance(c, enemyRadio);

    if (u.type === 'commander') v -= 0.6 * distance(c, myRadio);

    // Difesa: se ci sono intrusi vicino alla mia Radio, le unità forti tornano indietro.
    const intruders = s.units.filter((e) => e.owner === this.enemy && distance(e.pos, myRadio) <= 3).length;
    if (intruders > 0 && (u.type === 'titan' || u.type === 'trooper')) v -= 0.9 * intruders * distance(c, myRadio);

    // Difesa attiva: le unità combattenti vanno incontro ai nemici che minacciano la mia Radio.
    if (this.defense && u.type !== 'commander' && u.type !== 'hologram' && UNIT_DEFS[u.type].canAttack) {
      const power = (UNIT_DEFS[u.type].strength ?? 0) / 6;
      for (const e of s.units) {
        if (e.owner !== this.enemy) continue;
        const dr = distance(e.pos, myRadio);
        if (dr > 4) continue;
        const urgency = ((5 - dr) / 4) * this.mobile(s, e.id);
        v -= 1.6 * power * urgency * Math.max(0, distance(c, e.pos) - 1);
      }
    }

    v -= this.threat(s, u, c);

    // Sbarramento: con nemici in avvicinamento, occupare le caselle attorno alla mia Radio
    // obbliga chi vuole l'uplink a combattere prima di arrivarci.
    if (this.defense && u.type !== 'commander' && distance(c, myRadio) === 1) {
      const pressure = s.units
        .filter((e) => e.owner === this.enemy && distance(e.pos, myRadio) <= 5)
        .reduce((sum, e) => sum + this.mobile(s, e.id) * ((6 - distance(e.pos, myRadio)) / 5), 0);
      v += 2.2 * Math.min(pressure, 3);
    }

    // Il Drone rivela i nemici adiacenti: vale la pena portarlo vicino a quelli ancora sconosciuti.
    if (u.type === 'drone') {
      const unknown = neighbors(c).filter((n) => {
        const e = unitAt(s, n);
        return e && e.owner === this.enemy && !this.tracks.get(e.id)?.known;
      }).length;
      v += 1.5 * unknown;
    }

    // Farsi illuminare dal faro nemico al prossimo turno rivela l'unità: costa di più per quelle preziose.
    if (litBy(s, c, this.enemy, true) && !u.revealed) v -= u.type === 'commander' ? 15 : u.type === 'hologram' ? 0.3 : 1;

    // L'Hacker vicino alla Radio nemica ne spegne il faro: vale come appoggio agli altri.
    if (u.type === 'hacker' && distance(c, enemyRadio) <= 2 && !isJammed(s, this.enemy)) v += 3;
    return v;
  }

  private score(s: GameState, a: Action): number {
    if (a.kind === 'shoot') {
      const target = unitAt(s, a.target)!;
      let ev = 1; // anche solo rivelare il bersaglio è utile
      for (const [ty, p] of this.distribution(s, target.id)) {
        const st = UNIT_DEFS[ty].strength;
        if (st !== null && RAILGUN_SHOT_STRENGTH > st) ev += p * (ty === 'commander' ? WIN : VALUE[ty]);
      }
      return ev - 0.5;
    }

    if (a.kind !== 'move') return 0;
    const u = getUnit(s, a.unitId);
    const target = unitAt(s, a.to);

    if (target) {
      // Attacco: valore atteso dello scontro.
      let ev = 0;
      for (const [ty, p] of this.distribution(s, target.id)) {
        const r = resolveCombat(u, this.fake(ty, this.enemy, target.pos));
        if (r.defenderDies) ev += p * (ty === 'commander' ? WIN : VALUE[ty] + 1);
        if (r.attackerDies) ev -= p * this.ownValue(u);
      }
      if (sameCoord(a.to, s.radios[this.me])) ev += 200; // scaccia chi sta facendo l'uplink
      // Colpisce chi è sulla soglia della mia Radio prima che possa entrarci.
      else if (this.defense && distance(a.to, s.radios[this.me]) === 1) ev += 12 * this.mobile(s, target.id);
      return ev + 0.5;
    }

    if (sameCoord(a.to, s.radios[this.enemy])) {
      // Uplink: vale tanto quanto è probabile sopravvivere un turno.
      const survive = 1 - this.threat(s, u, a.to) / this.ownValue(u);
      return 60 * survive;
    }

    return this.position(s, u, a.to) - this.position(s, u, u.pos);
  }
}

/** Azione casuale tra quelle legali: avversario di riferimento per i test. */
export function randomAction(s: GameState, rnd: () => number = Math.random): Action {
  const actions = getLegalActions(s).filter((a) => a.kind !== 'endTurn');
  if (actions.length === 0) return { kind: 'endTurn' };
  return actions[Math.floor(rnd() * actions.length)];
}
