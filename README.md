# Daggerheart Dual-Screen Table

Applicazione web locale, minimale e ad alto contrasto per gestire sessioni del TTRPG **Daggerheart** su doppio schermo (Console Master privata + Schermo Giocatori a tutto schermo), con sincronizzazione istantanea via **WebSocket**.

---

## Funzionalità principali

- **Avvio e spegnimento rapidi**:
  - `Avvia_Daggerheart.bat` avvia il server locale e apre automaticamente la **Console Master (`/gm`)** nel browser.
  - Script `Crea_Shortcut_Desktop.ps1` incluso per creare un collegamento diretto sul Desktop di Windows.
  - Pulsante **"Apri Finestra Giocatori ↗"** direttamente nella Console Master per aprire `/display` in una finestra dedicata pronta da spostare sul secondo monitor (`F11`).
  - Pulsante **"⏻ Termina sessione"** nella barra in alto della Console Master per salvare lo stato, chiudere la finestra giocatori e spegnere automaticamente il server locale e tutti i suoi processi.
- **Due viste sincronizzate in tempo reale** (senza ricaricare la pagina):
  - **Console Master (`/gm`)**: controlli privati per Paura, cambio scena, sfondi, mappa, modifica token, misurazione distanze e **anteprima live** di ciò che vedono i giocatori.
  - **Schermo Giocatori (`/display`)**: finestra completamente pulita (nessun menu o pulsante).
- **Gestione Punti Paura (Fear)**:
  - Incremento (`+1`), decremento (`-1`), azzeramento e impostazione numerica diretta.
  - Opzioni per **mostrare/nascondere** l'indicatore ai giocatori, **ridimensionarlo** (`Piccolo`, `Medio`, `Grande`) e attivare/disattivare i segnalini visivi.
- **Cambio rapido di vista**:
  - *Solo Paura*, *Sfondo Narrativo* e *Mappa Combattimento*.
- **Modalità Narrativa**:
  - Legge automaticamente le immagini (`PNG`, `JPG`, `JPEG`, `WEBP`) da `assets/backgrounds/` senza riavviare il server, oppure mostra uno sfondo neutro scuro.
- **Modalità Combattimento (Mappa, Token e Righello)**:
  - Mappe da `assets/maps/` e immagini token opzionali da `assets/tokens/`, oppure token personalizzati con **disegni/icone vettoriali SVG** (20 icone fantasy: spada, scudo, arco, magia, pugnale, bardo, foglia, sole, teschio, drago, artigli, ragno, spettro, corona, ascia, occhio, falò, forziere, stella, torre) o iniziali con distinzione **PG** vs **Nemici**.
  - Spostamento fluido con **drag-and-drop** (o clic sulla mappa dopo aver selezionato un token).
  - **Modifica dei token esistenti e proporzione reale con la mappa**: clicca un token sulla mappa o nell'elenco per cambiarne al volo la **taglia fisica** (*Piccolo* `3.5 ft / 1 m`, *Medio* `5 ft / 1.5 m`, *Grande* `10 ft / 3 m`, *Enorme* `15 ft / 4.5 m`, *Colossale* `20 ft / 6 m` o slider continuo), nome, tipo, colore, immagine e **status** (preset Daggerheart + status personalizzati). I token si ridimensionano automaticamente in proporzione esatta alla **Larghezza mappa** configurata (un token Medio misura sempre `1.5 m` / `5 ft` anche con il righello!).
  - Toggle **Visibile / Nascosto** per singolo token (i token nascosti restano visibili semi-trasparenti solo al Master e non vengono nemmeno inviati allo schermo giocatori).
  - **Strumento Misura Distanze (Righello)**: attiva `Misura distanza`, trascina tra due punti sulla mappa per leggere la distanza in `ft`, `m` o `quadretti` insieme alla fascia di portata **Daggerheart** (*Mischia*, *Molto Vicino*, *Vicino*, *Lontano*, *Molto Lontano*), con opzione per mostrarla ai giocatori o tenerla privata.
  - **Coordinate normalizzate (`0.0`–`1.0`)**: token e misurazioni restano allineati su monitor con risoluzioni o proporzioni diverse.
- **Persistenza automatica locale**:
  - Lo stato della sessione (inclusi status, dimensioni token e scala mappa) viene salvato automaticamente in `data/session_state.json`.

---

## Stack tecnologico

- **Python 3.11+** con **FastAPI**, **Uvicorn**, **WebSocket nativi** e **Jinja2**: tutta la logica (stato, validazione coordinate/status, scansione cartelle, salvataggio JSON) è in Python.
- **HTML / CSS / Vanilla JavaScript** essenziali, separati e commentati in italiano, senza framework JS, bundler o toolchain Node/npm.
- **Nessun modulo in C**: il server gestisce stato JSON leggero e messaggi WebSocket di pochi byte, mentre il rendering delle immagini è gestito dal browser con accelerazione hardware.

---

## Installazione (una sola volta)

### 1. Crea e attiva il virtual environment

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```
> Su macOS/Linux (o MSYS2/Git Bash): `source .venv/bin/activate`.

### 2. Installa le dipendenze minime

```powershell
pip install -r requirements.txt
```

*(Opzionale, solo per eseguire i test automatici)*:
```powershell
pip install -r requirements-dev.txt
```

---

## Avvio semplice (Shortcut / Doppio clic)

### Metodo 1 — Doppio clic (consigliato su Windows)
Fai doppio clic su **`Avvia_Daggerheart.bat`**:
- avvia automaticamente il server locale usando `.venv`;
- apre subito la **Console Master** nel browser (se il server è già avviato in background, riapre semplicemente la Console senza errori).

### Creare la shortcut sul Desktop
Per mettere il collegamento **"Daggerheart Table"** direttamente sul Desktop:
- fai tasto destro su **`Crea_Shortcut_Desktop.ps1`** → **"Esegui con PowerShell"**, oppure esegui:
```powershell
powershell -ExecutionPolicy Bypass -File .\Crea_Shortcut_Desktop.ps1
```

### Metodo 2 — Da terminale (Windows / macOS / Linux)
```powershell
python run.py
```
Opzioni utili:
- `python run.py --no-browser` → avvia il server senza aprire il browser.
- `python run.py --port 8080` → usa una porta diversa dalla `8000`.
- `python run.py --open-display` → apre automaticamente sia `/gm` sia `/display`.

---

## Come usare le due finestre (Doppio Schermo)

1. Avvia l'app (si apre automaticamente `http://127.0.0.1:8000/gm`).
2. Nella barra in alto della Console Master clicca **"Apri Finestra Giocatori ↗"**: si aprirà una finestra dedicata pulita (`/display`).
3. Trascina la finestra giocatori sul **secondo monitor** (o proiettore/TV) e premi **`F11`** per metterla a schermo intero.
4. Verifica che nella barra in alto compaia **`Display: 1`** in verde.

---

## Dove inserire immagini, mappe e token

Copia i tuoi file (`PNG`, `JPG`, `JPEG`, `WEBP`) nelle cartelle locali dedicate:

- **Sfondi narrativi** → `assets/backgrounds/`
- **Mappe di combattimento** → `assets/maps/`
- **Immagini opzionali dei token** → `assets/tokens/`

Non serve riavviare il server: la Console Master rileva automaticamente i nuovi file ogni pochi secondi (oppure clicca **"↻ Aggiorna file"**).

> **Nota privacy/copyright:** i contenuti di `assets/` e `data/session_state.json` sono esclusi automaticamente da `.gitignore`.

---

## Verifica e test automatici

```powershell
pytest
```

Endpoint di controllo stato: `http://127.0.0.1:8000/health`.

---

## Struttura del progetto

```text
TTRPG_tools/
├── Avvia_Daggerheart.bat        # Avvio rapido Windows con doppio clic (apre /gm)
├── Crea_Shortcut_Desktop.ps1    # Crea collegamento "Daggerheart Table" sul Desktop
├── run.py                       # Avvio Python con apertura automatica Console Master
├── app/
│   ├── main.py                  # Route FastAPI, API REST, WebSocket e servizio asset
│   ├── models.py                # Modelli Pydantic (token, status, scala mappa, righello)
│   ├── state.py                 # Gestione stato in memoria e salvataggio atomico JSON
│   ├── assets.py                # Scansione sicura delle cartelle assets/
│   ├── ws_manager.py            # Gestione connessioni WebSocket GM / Display
│   ├── templates/               # gm.html e display.html
│   └── static/                  # style.css, gm.js e display.js
├── assets/
│   ├── backgrounds/             # Sfondi narrativi locali
│   ├── maps/                    # Mappe combattimento locali
│   └── tokens/                  # Immagini token locali
├── data/                        # Salvataggio locale session_state.json (ignorato da Git)
├── tests/                       # Test automatici pytest
├── requirements.txt             # Dipendenze runtime minime e fissate
└── requirements-dev.txt         # Dipendenze opzionali per i test (pytest, httpx)
```

---

## Collegare e caricare il repository su GitHub

```powershell
git remote add origin https://github.com/<TUO-UTENTE>/<NOME-REPO>.git
git branch -M main
git push -u origin main
```
