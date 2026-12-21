# COMMANDO — Documento di architettura

## 1. Obiettivi e vincoli

| Vincolo | Come lo rispettiamo |
|---|---|
| Pubblicato su web (GitHub Pages) | App statica senza backend: Vite produce `dist/`, che viene pubblicata con una GitHub Action |
| Partita contro il computer | AI in TypeScript nel browser, che lavora solo sull'informazione visibile al Rosso |
| Durata 10–20 minuti, regole in 2 minuti | 3 PC per turno, 12 unità per lato, tavoliere 15×10 |
| Almeno una meccanica originale | Fari delle basi (coni di luce che ruotano da soli a ogni turno e rivelano le unità vicino alle Radio), economia a Punti Comando, Uplink con una conquista che richiede di sopravvivere un turno, Ologramma |
| Qualità tecnica | Motore di gioco puro, deterministico e testato con Vitest, separato dalla UI |

## 2. Stack

- **Vite 5 + React 18 + TypeScript** (modalità strict)
- **Rendering in SVG**: il tavoliere esagonale è un `<svg>` con `viewBox`, quindi scala su ogni schermo. Le animazioni usano CSS (`transform`, `transition`).
- **Vitest** per i test del motore.
- Nessuna libreria di stato: un solo `useState<GameState>` più la funzione pura `applyAction`.

## 3. Struttura del repository

```
docs/                 documentazione (questo file, REGOLE.md)
src/
  engine/             logica di gioco pura: niente React, niente DOM
    types.ts          tipi: Coord, Unit, GameState, Action
    hex.ts            matematica esagonale (offset odd-r ↔ cube, vicini, distanza, linea)
    units.ts          tabella delle unità (forza, movimento, quantità, abilità)
    map.ts            mappa 15×10 a simmetria rotazionale: dimensioni, terreni, zone di schieramento
    rng.ts            PRNG con seed (mulberry32) per partite riproducibili
    setup.ts          creazione dello stato iniziale e schieramento automatico
    rules.ts          azioni legali, applyAction, combattimento, vittoria
    beacon.ts         fari delle basi: geometria del cono e rotazione
    view.ts           vista di un giocatore (nasconde le unità coperte avversarie)
  ai/
    brain.ts          AI: memoria osservativa, probabilità sui tipi nascosti, valutazione delle azioni
    (engine/rules.test.ts)     test del motore, comprese 50 partite AI contro AI
  ui/
    Board.tsx         tavoliere SVG, caselle, evidenziazioni
    UnitToken.tsx     segnalino dell'unità (coperta / rivelata), 4 varianti grafiche
    terrainArt.ts     terreno "pittorico": suolo, rocce, rovine, radio (SVG generato una volta)
    icons.tsx         icone vettoriali delle unità ed emblemi di fazione
    SidePanel.tsx     HUD: turno, PC, unità selezionata, azioni, log
    MainMenu.tsx      menu iniziale
  App.tsx             orchestrazione: stato, input del giocatore, turno dell'AI
  styles.css          tema grafico militare-sci-fi
```

## 4. Modello dati

```ts
type Player = 'blue' | 'red';              // blue = umano, red = AI
type Coord = { col: number; row: number }; // offset odd-r, righe di esagoni a punta in su

interface Unit {
  id: string; owner: Player; type: UnitType;
  pos: Coord; revealed: boolean; acted: boolean;
}

interface GameState {
  phase: 'setup' | 'play' | 'over';
  current: Player; round: number; commandPoints: number;
  beacons: Record<Player, { sector: -1 | 0 | 1; dir: 1 | -1 }>; // settore illuminato da ogni faro
  units: Unit[];
  radios: Record<Player, Coord>;
  winner: Player | 'draw' | null; winReason: string | null;
  log: LogEntry[];      // eventi leggibili: alimentano la UI e le animazioni
}
```

`Action` è un'unione discriminata: `move` (che comprende l'attacco), `shoot`, `scan`, `endTurn`.

## 5. Il motore (`engine/`)

- **`applyAction(state, action) → GameState`** è una funzione pura: clona lo stato, verifica che l'azione sia legale e la applica. Un'azione illegale lancia un'eccezione, e i test la verificano.
- **`getLegalActions(state)`** è l'unica fonte di verità per i movimenti possibili: la UI la usa per evidenziare le caselle e l'AI per generare le mosse.
- **Movimento**: BFS sulle caselle libere fino al valore di movimento dell'unità. Le caselle nemiche raggiunte diventano bersagli d'attacco, ma il percorso non le attraversa. La Radio nemica è una casella d'arrivo, non di passaggio.
- **Combattimento** (`resolveCombat`): è deterministico, con i casi speciali della Mina e dell'Ologramma.
- **Fari** (`beacon.ts`): ogni faro illumina un settore di 60° attorno alla direzione del campo nemico, fino a `BEACON_RANGE` caselle. A ogni cambio di turno entrambi i fari ruotano di un settore e rimbalzano tra sinistra e destra. La funzione `isLit(state, coord)` è usata da `view.ts` e dalla UI.
- **Vittoria**: si controlla dopo ogni azione (morte del Comandante, Hacker sulla Radio) e all'inizio di ogni turno (uplink mantenuto, nessuna azione disponibile).
- **Determinismo**: il motore non usa `Math.random`. L'unica casualità sta nello schieramento iniziale, che usa un seed. Ogni partita si può riprodurre dal seed più la lista delle azioni, e da qui vengono replay e debriefing.

### Informazione nascosta

`view.ts` produce una `PlayerView`, in cui le unità avversarie coperte e non illuminate dai fari hanno `type: null`. La UI e l'AI non leggono mai lo stato completo dell'avversario: **l'AI non bara**, e questo è un punto da mostrare in demo.

## 6. AI (`ai/`)

Si sviluppa per livelli, così da avere sempre qualcosa che funziona:

1. **Casuale** (scheletro attuale): azioni legali casuali.
2. **Euristica greedy**: ogni azione legale riceve un punteggio da una funzione di valutazione: materiale, minaccia al Comandante, distanza dalla Radio nemica, unità esposte, rischio di colpire una Mina.
3. **Belief tracking** (`ai/intel.ts`, condiviso con l'interfaccia del giocatore): per ogni unità nemica coperta l'AI tiene una distribuzione sui tipi possibili, vincolata alle quantità note. Si aggiorna con quello che osserva:
   - l'unità si è mossa → non è una Mina;
   - ha fatto 3 passi → è un Drone;
   - ha attaccato → non è un Ologramma;
   - c'è stato un combattimento, l'unità è finita entro 2 caselle da un Drone, oppure l'unità è passata nella luce di un faro → il tipo è certo, e l'AI continua a tracciarlo anche quando torna al buio.
4. **Determinizzazione** (se avanza tempo): l'AI campiona N assegnazioni plausibili dei tipi nascosti, valuta le sequenze di azioni del turno su ciascuna e sceglie quella con il punteggio medio più alto (ISMCTS leggero). Il calcolo gira in un Web Worker per non bloccare la UI.

**Deduzioni per il giocatore**: la stessa classe `Intel` gira anche per il Blu. Sulle unità nemiche coperte compare un'etichetta con il numero di tipi ancora possibili, e il riquadro al passaggio del mouse ne mostra le probabilità.

**Idea per la demo** (non ancora fatta): un pannello che mostra, sulle unità del giocatore, le probabilità stimate dall'AI ("Rosso pensa: 62% Titano").

## 7. UI

- **App.tsx** ha in mano lo stato. Il giocatore seleziona un'unità, l'app calcola le azioni legali di quell'unità, le caselle vengono evidenziate e il click su una casella esegue l'azione.
- **Turno dell'AI**: quando tocca al Rosso, un `useEffect` chiama l'AI e applica le sue azioni una alla volta, con 600 ms tra l'una e l'altra, così il giocatore vede cosa succede.
- **Stile**: tavoliere 2D in stile pittorico, vista dall'alto: prato a chiazze, massi ombreggiati, rovine in mattoni. I segnalini sono stilizzati (esagono con icona), a colori pieni e senza bagliori. I provini delle scelte grafiche sono in `provini/`.
- **Feedback**: animazioni di movimento, "flip" quando un'unità si rivela, effetti di combattimento e suoni radio (Web Audio, da fare).
- **Debriefing finale**: si rivelano tutte le unità, si mostrano le statistiche e si riproduce la partita.

## 8. Build e deploy

- `npm run dev` per lo sviluppo, `npm test` per i test del motore, `npm run build` produce `dist/`.
- `vite.config.ts` usa `base: './'`, così la build funziona in qualunque sottocartella di GitHub Pages.
- `.github/workflows/deploy.yml` compila e pubblica su Pages a ogni push su `main`.

## 9. Roadmap (24 ore)

| Fase | Contenuto | Stato |
|---|---|---|
| 1 | Scheletro: tavoliere, schieramento casuale, movimento, attacco, Tiro, sensori dei Droni, fari, Uplink, vittoria, AI casuale | ✅ |
| 2 | Feedback visivo (animazioni, rivelazioni, effetti dei fari), regole in-app | 🟨 |
| 3 | AI euristica e belief tracking (fatto), pannello Intel | 🟨 |
| 4 | Schieramento manuale, tutorial interattivo, animazioni, audio | ⬜ |
| 5 | Debriefing e replay, bilanciamento, deploy, demo | ⬜ |

## 10. Rischi

- **Bilanciamento**: si gestisce con partite AI contro AI in modalità headless (un test di Vitest gioca 200 partite e confronta le percentuali di vittoria).
- **AI troppo lenta**: si limita il numero di determinizzazioni e il calcolo va nel Web Worker.
- **Somiglianza con Stratego**: in demo si mettono in primo piano le meccaniche che lo distinguono (fari delle basi, PC, Uplink, AI con belief tracking).
