# Daggerheart Dual-Screen Table

Applicazione web locale, minimale e ad alto contrasto per gestire sessioni del TTRPG **Daggerheart** su doppio schermo (Console Master privata + Schermo Giocatori a tutto schermo), con sincronizzazione istantanea via **WebSocket**.

---

## Funzionalità principali

- **Due viste sincronizzate in tempo reale** (senza ricaricare la pagina):
  - **Console Master (`/gm`)**: controlli privati per Paura, cambio scena, sfondi, mappa, token e una **anteprima live** di ciò che vedono i giocatori.
  - **Schermo Giocatori (`/display`)**: finestra completamente pulita (nessun menu o pulsante), pensata per il secondo monitor a schermo intero (`F11`).
- **Gestione Punti Paura (Fear)**:
  - Incremento (`+1`), decremento (`-1`), azzeramento e impostazione numerica diretta.
  - Opzioni per **mostrare/nascondere** l'indicatore ai giocatori, **ridimensionarlo** (`Piccolo`, `Medio`, `Grande`) e attivare/disattivare i segnalini visivi.
- **Cambio rapido di vista**:
  - *Solo Paura*, *Sfondo Narrativo* e *Mappa Combattimento*.
- **Modalità Narrativa**:
  - Legge automaticamente le immagini (`PNG`, `JPG`, `JPEG`, `WEBP`) da `assets/backgrounds/` senza riavviare il server, oppure mostra uno sfondo neutro scuro.
- **Modalità Combattimento (Mappa e Token)**:
  - Mappe da `assets/maps/` e immagini token opzionali da `assets/tokens/` (oppure token colorati/testuali con distinzione **PG** vs **Nemici**).
  - Spostamento fluido con **drag-and-drop** (o clic sulla mappa dopo aver selezionato un token).
  - Toggle **Visibile / Nascosto** per singolo token (i token nascosti restano visibili semi-trasparenti solo al Master e non vengono nemmeno inviati allo schermo giocatori).
  - **Coordinate normalizzate (`0.0`–`1.0`)**: le posizioni sono relative al riquadro reale della mappa, quindi restano allineate anche su schermi con risoluzioni o proporzioni diverse.
- **Persistenza automatica locale**:
  - Lo stato della sessione viene salvato automaticamente in `data/session_state.json` ad ogni modifica, così un refresh del browser o un riavvio del server non fa perdere nulla.

---

## Stack tecnologico

- **Python 3.11+** con **FastAPI**, **Uvicorn**, **WebSocket nativi** e **Jinja2**: tutta la logica (stato, validazione coordinate, scansione cartelle, salvataggio JSON) è in Python.
- **HTML / CSS / Vanilla JavaScript** essenziali, separati e commentati in italiano, senza framework JS, bundler o toolchain Node/npm.
- **Nessun modulo in C**: il collo di bottiglia non è lato server (stato JSON leggero e messaggi WebSocket di pochi byte) e il rendering delle immagini è gestito nativamente dal browser con accelerazione hardware.

---

## Installazione (passo-passo)

### 1. Crea e attiva il virtual environment

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```
> Se usi MSYS2 / Git Bash o macOS/Linux, il percorso di attivazione è `.venv/bin/activate` (`source .venv/bin/activate`).

### 2. Installa le dipendenze minime

```powershell
pip install -r requirements.txt
```

*(Opzionale, solo per eseguire i test automatici)*:
```powershell
pip install -r requirements-dev.txt
```

---

## Avvio dell'applicazione

Con il virtual environment attivo, avvia il server con un singolo comando:

```powershell
python run.py
```

Per cambiare porta o indirizzo (opzionale):
```powershell
$env:DH_PORT="8080"
python run.py
```

---

## Come aprire le due finestre (Doppio Schermo)

1. Apri il browser sul **tuo schermo (Master)** e vai su:
   `http://127.0.0.1:8000/gm`
2. Clicca sul pulsante **"Apri Schermo Giocatori ↗"** nella barra in alto (oppure apri in una nuova finestra `http://127.0.0.1:8000/display`).
3. Trascina la finestra `/display` sul **secondo monitor** (o proiettore/TV) e premi **`F11`** per metterla a schermo intero.
4. Controlla nella barra in alto della Console Master che compaia **`Display: 1`** in verde: da quel momento ogni modifica appare istantaneamente ai giocatori.

---

## Dove inserire immagini, mappe e token

Copia i tuoi file (`PNG`, `JPG`, `JPEG`, `WEBP`) nelle cartelle locali dedicate:

- **Sfondi narrativi** → `assets/backgrounds/`
- **Mappe di combattimento** → `assets/maps/`
- **Immagini opzionali dei token** → `assets/tokens/`

Non serve riavviare il server: la Console Master rileva automaticamente i nuovi file ogni pochi secondi (oppure clicca **"↻ Aggiorna file"** nella barra in alto per aggiornare subito).

> **Nota privacy/copyright:** i file inseriti dentro `assets/` e il salvataggio `data/session_state.json` sono esclusi automaticamente da `.gitignore` per evitare di caricare per sbaglio immagini coperte da copyright o dati personali su GitHub.

---

## Verifica e test automatici

Per verificare API, validazione coordinate, filtro visibilità WebSocket e persistenza JSON:

```powershell
pytest
```

Puoi anche controllare rapidamente che il server risponda aprendo `http://127.0.0.1:8000/health` (risponde `{"status":"ok","app":"daggerheart-table"}`).

---

## Struttura del progetto

```text
TTRPG_tools/
├── app/
│   ├── main.py              # Route FastAPI, API REST, WebSocket e servizio asset
│   ├── models.py            # Modelli Pydantic e validazione coordinate (0.0 - 1.0)
│   ├── state.py             # Gestione stato in memoria e salvataggio atomico JSON
│   ├── assets.py            # Scansione sicura delle cartelle assets/
│   ├── ws_manager.py        # Gestione connessioni WebSocket GM / Display
│   ├── templates/           # gm.html e display.html
│   └── static/              # style.css, gm.js e display.js
├── assets/
│   ├── backgrounds/         # Sfondi narrativi locali
│   ├── maps/                # Mappe combattimento locali
│   └── tokens/              # Immagini token locali
├── data/                    # Salvataggio locale session_state.json (ignorato da Git)
├── tests/                   # Test automatici pytest
├── run.py                   # Avvio rapido con un singolo comando
├── requirements.txt         # Dipendenze runtime minime e fissate
└── requirements-dev.txt     # Dipendenze opzionali per i test (pytest, httpx)
```

---

## Collegare e caricare il repository su GitHub

Il progetto è già inizializzato come repository Git sul branch `main`. Per pubblicarlo su GitHub:

1. Crea un nuovo repository vuoto su GitHub (senza README o `.gitignore`, perché esistono già qui).
2. Collega il repository remoto e invia i commit:

```powershell
git remote add origin https://github.com/<TUO-UTENTE>/<NOME-REPO>.git
git branch -M main
git push -u origin main
```
