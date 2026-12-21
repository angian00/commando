# COMMANDO — Regole del gioco

*Anno 2087. Due squadre d'assalto si contendono una zona di confine. Ognuna protegge il proprio Comandante e la propria Radio di uplink. Il nemico vede dove sono le tue unità, ma non sa cosa sono.*

**Giocatori:** tu (Blu) contro il computer (Rosso) · **Durata:** 10–20 minuti

---

## 1. Obiettivo

Vinci in uno di questi due modi:

1. **Eliminazione:** distruggi il **Comandante** nemico.
2. **Uplink:** conquisti la **Radio** nemica.
   - Una tua unità entra nella Radio nemica e **ci resta fino all'inizio del tuo turno successivo**, quindi sopravvive a un intero turno dell'avversario.

Perdi anche se, nel tuo turno, non hai più nessuna azione possibile.

## 2. Il tavoliere

- Il tavoliere è esagonale, 15 × 10 caselle. Ogni giocatore schiera le unità nelle **3 file più vicine** a sé.
- **Rocce**: nessuno può entrarci, e bloccano la linea di tiro del Railgun.
- **Rovine**: ci si può entrare e danno **copertura**: chi difende da dentro le Rovine ha **+1 di Forza** (anche contro il tiro del Railgun). Bloccano la linea di tiro del Railgun.
- La tua **Radio** sta nella tua ultima fila ed è segnata da un bersaglio del tuo colore. È visibile a tutti, non si muove e non può essere distrutta. Le tue unità non possono entrarci.

## 3. Le unità

All'inizio della partita tutte le unità sono **coperte**: l'avversario vede la posizione, ma non il tipo.

Il gioco ti aiuta a dedurre: su ogni unità nemica coperta di cui hai qualche indizio compare un'etichetta (es. **3?**) con il numero di tipi ancora possibili, ricavati dal passo più lungo che le hai visto fare e dalle unità già scoperte. Passando il mouse vedi i tipi con le probabilità; **!** vuol dire che il tipo è certo. È la stessa informazione che usa l'AI, che non bara.

| Unità | Quante | Forza | Movimento | Abilità |
|---|---|---|---|---|
| ★ **Comandante** | 1 | 3 | 1 | Se viene distrutto, perdi. |
| ⬢ **Titano** (mech) | 1 | 6 | 1 | È l'unità più forte. |
| ▲ **Esotruppa** | 2 | 4 | 2 | — |
| ⌖ **Railgun** | 1 | 2 | 1 | **Tiro** a distanza 2–3 in linea retta, con forza 5. Quando spara si rivela. |
| ◈ **Drone** | 2 | 1 | 3 | **Sensori**: rivela automaticamente i nemici entro 2 caselle. |
| ⌁ **Hacker** | 1 | 2 | 2 | Disinnesca le Mine. **Disturbo**: a 2 caselle o meno dalla Radio nemica ne spegne il faro. |
| ✕ **Mina** | 2 | — | 0 | Distrugge chi la attacca, tranne l'Hacker. |
| ◌ **Ologramma** | 2 | 0 | 2 | È un'esca: se viene attaccato svanisce. Non può attaccare. |

## 4. Il turno: 3 Punti Comando

All'inizio del turno ricevi **3 Punti Comando (PC)**. Il Blu, che muove per primo, al suo primo turno ne riceve 1. Ogni azione costa **1 PC**, e **ogni unità può fare una sola azione per turno**. I PC che non usi vanno persi.

| Azione | Cosa fa |
|---|---|
| **Muovi / Attacca** | L'unità si sposta fino al suo valore di movimento, passando solo per caselle libere. Se entra in una casella nemica, attacca. |
| **Tiro** (solo Railgun) | Colpisce un nemico a distanza 2 o 3, in linea retta e senza ostacoli. |

Poi premi **Fine turno**.

## 5. Il combattimento

- Le due unità si **rivelano** e confronta la **Forza**: la più forte vince e la più debole viene distrutta. Se l'attaccante vince, occupa la casella.
- **Parità**: vengono distrutte tutte e due.
- **Mina**: l'attaccante viene distrutto, a meno che non sia l'Hacker, che invece disinnesca la Mina.
- **Ologramma**: svanisce, l'attaccante occupa la casella e **resta coperto**.
- **Copertura**: chi difende da dentro le Rovine ha +1 di Forza. Ad esempio un'Esotruppa (4) nelle Rovine respinge un'altra Esotruppa e resiste al Railgun.
- **Tiro del Railgun**: se la forza 5 supera quella del bersaglio, il bersaglio viene distrutto. In caso contrario non succede nulla, ma il bersaglio viene comunque rivelato.

Un'unità rivelata resta rivelata fino alla fine della partita.

## 6. ★ I fari delle basi

Ogni Radio ha un **faro** che illumina un **cono di 60°** fino a **4 caselle** di distanza.

- La luce rivela solo le unità **nemiche** che ci finiscono dentro, e solo finché restano illuminate.
- Un **Hacker** nemico a 2 caselle o meno dalla Radio spegne il faro.
- Le tue unità che il nemico vede in un dato momento sono segnate da un **occhio** rosso.
- A ogni turno, tuo e dell'avversario, i fari **ruotano** da soli di un settore: sinistra, centro, destra, centro, sinistra…
- La rotazione è regolare (sinistra, centro, destra, centro…): osservandola puoi prevedere dove punterà al turno successivo e scegliere il momento giusto per avvicinarti alla Radio nemica.

## 7. Prima della partita

Lo schieramento è automatico e uguale per i due giocatori: Mine accanto alla Radio, Titano di guardia, Comandante nelle retrovie, unità veloci ed esche in prima fila.

---

### Consigli rapidi

- Muovere un'unità per tante caselle rivela molto: le Mine non si muovono mai e solo i Droni fanno 3 passi.
- Proteggi la Radio: un Hacker nemico che ci arriva vicino spegne il tuo faro e apre la strada ai suoi compagni.
- Un Ologramma che avanza con decisione sembra un Titano. Approfittane.
- Il Drone è fragile (Forza 1): usalo da lontano, i sensori arrivano a 2 caselle.
- Le Rovine sono ottimi presidi: un'Esotruppa lì dentro tiene testa a un'altra Esotruppa.
- Tieni d'occhio i fari: non far passare il Comandante nella luce del faro nemico, e attacca la Radio quando guarda altrove.
