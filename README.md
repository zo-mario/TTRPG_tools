# TTRPG Dual-Screen Table (Daggerheart & D&D 5e)

Applicazione locale per gestire sessioni di gioco di ruolo su doppio schermo (**Console Master** privata + **Schermo Giocatori** a tutto schermo), con supporto multi-sistema (**Daggerheart** e **Dungeons & Dragons 5e**) e sincronizzazione istantanea in tempo reale.

---

## Funzionalità principali

- **Multi-sistema GdR (Daggerheart e D&D 5e) e scelta Campagna all'avvio**:
  - All'apertura scegli subito una **campagna esistente** oppure creane una nuova selezionando il **sistema di gioco** (*Daggerheart* o *Dungeons & Dragons 5e*).
  - Ogni campagna salva automaticamente il proprio sistema, stato, token, oggetti, maschere e scenari, adattando sia la Console Master sia lo Schermo Giocatori.
- **Due viste sincronizzate in tempo reale**:
  - **Console Master (`/gm`)**: controlli privati per gestione scena, sfondi, mappa, token, ostacoli, aree mascherate, righello e **anteprima live** di ciò che vedono i giocatori.
  - **Schermo Giocatori (`/display`)**: finestra pulita priva di menu o pulsanti, pensata per il secondo monitor o proiettore (`F11`).
- **Strumenti specifici per sistema**:
  - **Daggerheart**: gestione **Punti Paura (Fear)** con segnalini visivi, dimensioni regolabili e opzione nascondi/mostra; righello con fasce narrative (*Mischia*, *Molto Vicino*, *Vicino*, *Lontano*, *Molto Lontano*); preset taglie e status Daggerheart.
  - **D&D 5e**:
    - **Tracker Iniziativa & Round** con avanzamento turni automatico, inserimento rapido **`+ Iniz.`** dai token sulla mappa (con tiro `1d20` automatico per i nemici), toggle **`Iniziativa su mappa`** per mostrarla ai giocatori in combattimento, filtro automatico dei nemici nascosti e anello dorato sul token di turno.
    - **PF, PF temporanei e CA privati per il DM** con pulsanti rapidi danno/cura e scelta per singolo token di cosa mostrare ai giocatori (*Nascosta*, *Solo stato: Illeso / Ferito / Sanguinante / Critico*, *Barra vita*, *Barra + numeri PF*).
    - **Taglie e Condizioni ufficiali 5e** (inclusa *Concentrazione*), **righello a quadretti da 5 ft**, **Griglia tattica 5 ft** opzionale e **Snap griglia** (aggancio preciso di token, oggetti, porte, maschere e righello; tieni premuto `Alt` per spostare a mano libera).
- **Modalità di vista rapide**:
  - *Solo Paura* / *Schermo Attesa*, *Sfondo Narrativo* e *Mappa Combattimento*.
- **Modalità Combattimento (Mappa, Token, Ostacoli e Maschere)**:
  - **Token** in scala reale rispetto alla mappa con immagine facciata, 20 icone vettoriali o iniziali, distinzione **PG** vs **Nemici**, toggle *Visibile / Nascosto* e mostra/nascondi nome sia globale sia per singolo elemento.
  - **Ostacoli e Oggetti interagibili**: muri, pilastri, rocce, alberi, casse, acqua/fosse, porte (*Chiusa ↔ Aperta*), forzieri (*Chiuso ↔ Aperto*), leve, trappole, fuochi e portali, ruotabili e trascinabili con lucchetto *Blocca oggetti*.
  - **Aree mascherate**: disegna **rettangoli** oppure **poligoni spigolosi** (stanze a L, corridoi, caverne) scegliendo tra **Nero pieno**, **Nebbia**, **Fumo / Ombra** e **Velo arcano**, modificabili anche dopo la creazione e rivelabili con 1 clic.
- **Asset di base già inclusi (`Base (inclusi)`)**:
  - Pack integrato subito pronto all'uso con **4 sfondi narrativi**, **4 mappe tattiche** allineate alla griglia da 5 ft (con scala preimpostata bloccata per evitare errori di proporzione), **8 facciate token** e **6 ostacoli/oggetti**.
- **Campagne salvate, Scenari e Sotto-sezioni asset**:
  - Salva più campagne e prepara **Scenari** riutilizzabili (con opzione *"Mantieni i PG attuali della campagna"*).
  - Organizza immagini e mappe in sottocartelle per campagna o capitolo.

---

## Avvio dell'applicazione

### Versione portabile Windows (consigliata, senza installazioni)
1. Estrai **tutta** la cartella `DaggerheartTable` sul PC.
2. Fai doppio clic su **`DaggerheartTable.exe`**:
   - se Windows SmartScreen chiede conferma alla prima apertura, clicca *"Ulteriori informazioni" → "Esegui comunque"*;
   - il server si avvia localmente e apre automaticamente la **Console Master** nel browser.

### Avvio da sorgente (richiede Python 3.11+)
- **Windows (avvio rapido):** fai doppio clic su **`Avvia_Daggerheart.bat`** (al primo avvio prepara automaticamente l'ambiente e le dipendenze; dalla seconda volta si apre subito). Per aggiungere un collegamento sul Desktop, esegui **`Crea_Shortcut_Desktop.ps1`** con PowerShell.
- **Avvio manuale da terminale (Windows / macOS / Linux):**
  ```powershell
  python -m venv .venv
  .\.venv\Scripts\Activate.ps1
  pip install -r requirements.txt
  python run.py
  ```
  *(Su macOS/Linux: `source .venv/bin/activate`.)*

Opzioni utili di `run.py`:
- `python run.py --no-browser` → avvia il server senza aprire il browser.
- `python run.py --port 8080` → utilizza una porta diversa dalla `8000`.
- `python run.py --open-display` → apre automaticamente sia la Console Master sia lo Schermo Giocatori.

---

## Uso su doppio schermo

1. Avvia l'app (si apre `http://127.0.0.1:8000/gm`) e seleziona o crea la tua campagna.
2. Clicca **"Apri Finestra Giocatori ↗"** nella barra in alto della Console Master.
3. Trascina la finestra giocatori sul **secondo monitor** (o proiettore/TV) e premi **`F11`** per metterla a schermo intero.
4. Verifica che nella barra in alto compaia **`Display: 1`** in verde.
5. A fine sessione clicca **"⏻ Termina sessione"** in alto a destra per salvare tutto, chiudere la finestra giocatori e spegnere il server.

---

## Gestione immagini, mappe e salvataggi

Puoi aggiungere le tue immagini (`PNG`, `JPG`, `JPEG`, `WEBP`, `GIF`, `AVIF`) **trascinandole direttamente nell'interfaccia** (o cliccando **+ Carica**), oppure copiandole nelle cartelle locali:

- **Sfondi narrativi** → `assets/backgrounds/` (o `assets/backgrounds/<campagna>/`)
- **Mappe di combattimento** → `assets/maps/` (o `assets/maps/<campagna>/`)
- **Immagini token** → `assets/tokens/` (o `assets/tokens/<campagna>/`)
- **Immagini ostacoli e oggetti** → `assets/props/` (o `assets/props/<campagna>/`)

Non serve riavviare l'applicazione: i nuovi file compaiono automaticamente (oppure clicca **"↻ Aggiorna file"**).  
Lo stato della sessione, le campagne e gli scenari vengono salvati automaticamente nella cartella locale `data/` (`session_state.json` e `campaigns.json`).
