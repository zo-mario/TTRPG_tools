# TTRPG Dual-Screen Table (Daggerheart & D&D 5e)

Applicazione web locale, minimale e ad alto contrasto per gestire sessioni TTRPG su doppio schermo (Console Master privata + Schermo Giocatori a tutto schermo), con supporto multi-sistema (**Daggerheart** e **Dungeons & Dragons 5e**) e sincronizzazione istantanea via **WebSocket**.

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
- **Multi-sistema GdR (Daggerheart + D&D 5e) e Launcher Campagne**:
  - All'avvio scegli subito una **campagna esistente** oppure creane una nuova scegliendo il **sistema di gioco** (*Daggerheart* o *Dungeons & Dragons 5e*): ogni campagna ricorda automaticamente il proprio sistema e adatta Console Master e Schermo Giocatori.
  - **Daggerheart**: gestione **Punti Paura (Fear)** con segnalini visivi, righello con fasce narrative (*Mischia*, *Molto Vicino*, *Vicino*, *Lontano*, *Molto Lontano*) e preset taglie/status Daggerheart.
  - **D&D 5e**: **Tracker Iniziativa & Round** sincronizzato su `/display` (nasconde automaticamente i nemici non ancora rivelati ed evidenzia con un anello dorato il token di turno sulla mappa), **Condizioni ufficiali 5e** (inclusa *Concentrazione*), **PF / PF temporanei / CA privati** per il DM con scelta di cosa mostrare ai giocatori (*Nascosto* / *Stato narrativo Sanguinante* / *Barra vita* / *Numeri PF*), righello a **quadretti da 5 ft** e **Griglia tattica 5 ft** opzionale.
- **Cambio rapido di vista**:
  - *Solo Paura*, *Sfondo Narrativo* e *Mappa Combattimento*.
- **Modalità Narrativa**:
  - Legge automaticamente le immagini (`PNG`, `JPG`, `JPEG`, `WEBP`, `GIF`, `AVIF`) da `assets/backgrounds/` senza riavviare il server, oppure mostra uno sfondo neutro scuro.
- **Modalità Combattimento (Mappa, Token, Ostacoli, Maschere e Righello)**:
  - Mappe da `assets/maps/` e **selettore visivo con anteprime circolari** per le immagini facciata token da `assets/tokens/`, oppure token personalizzati con **disegni/icone vettoriali SVG** (20 icone fantasy) o iniziali con distinzione **PG** vs **Nemici**.
  - **Ostacoli e Oggetti interagibili** (`assets/props/`): muri, pilastri, rocce, alberi, casse, acqua/fosse, porte (*Chiusa ↔ Aperta*), forzieri (*Chiuso ↔ Aperto*), leve (*Spenta ↔ Attiva*), trappole (*Armata ↔ Scattata*), fuochi/bracieri e portali — in scala reale con la mappa, ruotabili, trascinabili (con lucchetto *Blocca oggetti* durante il combattimento), con immagini opzionali da `assets/props/` e toggle *Visibile / Nascosto*.
  - **Aree mascherate (stanze e corridoi oscurati)**: disegna **rettangoli** oppure **poligoni spigolosi** (stanze a L, corridoi, caverne a spigoli vivi) scegliendo tra 4 tipi di oscurazione (**Nero pieno**, **Nebbia**, **Fumo / Ombra**, **Velo arcano**), modificabili anche dopo la creazione e rivelabili ai giocatori con 1 clic.
  - Spostamento fluido con **drag-and-drop** (streaming WebSocket + GPU `translate3d` su `/display`) e modifica al volo di **taglia fisica**, immagine, icona e **status** Daggerheart.
  - Toggle **Visibile / Nascosto** per singolo token e **Strumento Misura Distanze (Righello)** con fasce Daggerheart (*Mischia*, *Molto Vicino*, *Vicino*, *Lontano*, *Molto Lontano*).
- **Asset di base già inclusi (`Base (inclusi)`)**:
  - L'app arriva già pronta all'uso (anche dentro `DaggerheartTable.exe`) con un pack iniziale di **22 asset vettoriali SVG** protetti da sola lettura: **4 sfondi narrativi** (*Taverna notturna*, *Foresta nebbiosa*, *Rovine antiche*, *Montagne tempesta*), **4 mappe tattiche** (*Radura bosco*, *Sala dungeon*, *Ponte fiume*, *Griglia tattica*), **8 facciate token** (4 PG + 4 Nemici) e **6 ostacoli/oggetti** (muro, porta, forziere, albero, masso, falò).
- **Campagne salvate, Scenari e Sotto-sezioni asset**:
  - Gestisci più **Campagne** (ciascuna con i propri Punti Paura, token, oggetti, maschere e scenari salvati in `data/campaigns.json`) e crea sottocartelle dedicate dentro `assets/` (`assets/maps/<campagna>/`, `assets/backgrounds/<campagna>/`, `assets/tokens/<campagna>/`, `assets/props/<campagna>/`).
  - Salva e ricarica **Scenari** (singole scene/incontri preparati in anticipo) con opzione *"Mantieni i PG attuali della campagna"*.

---

## Stack tecnologico

- **Python 3.11+** con **FastAPI**, **Uvicorn**, **WebSocket nativi** e **Jinja2**: tutta la logica (stato, validazione coordinate/status, scansione cartelle, salvataggio JSON) è in Python.
- **HTML / CSS / Vanilla JavaScript** essenziali, separati e commentati in italiano, senza framework JS, bundler o toolchain Node/npm.
- **Nessun modulo in C**: il server gestisce stato JSON leggero e messaggi WebSocket di pochi byte, mentre il rendering delle immagini è gestito dal browser con accelerazione hardware.

---

## Installazione e avvio (scegli il metodo più comodo)

### Opzione A — Versione portabile Windows (ZERO dipendenze, consigliata)
Perfetta per chi non vuole installare né Python né Docker:

1. Scarica **`DaggerheartTable-Windows.zip`** dalla sezione **Releases** del repository su GitHub (oppure dalla scheda **Actions → Build Portable Release → Artifacts**).
2. Estrai **tutta** la cartella `DaggerheartTable` sul PC.
3. Fai doppio clic su **`DaggerheartTable.exe`**:
   - la prima volta Windows SmartScreen potrebbe chiedere conferma (*"Ulteriori informazioni" → "Esegui comunque"*);
   - il server parte subito e apre automaticamente la **Console Master** nel browser.
4. Copia sfondi, mappe e token nelle cartelle `assets/backgrounds/`, `assets/maps/` e `assets/tokens/` accanto all'eseguibile.

### Opzione B — Avvio automatico dal codice sorgente (Windows, richiede solo Python)
Se hai scaricato/clonato il repository:
- Fai direttamente doppio clic su **`Avvia_Daggerheart.bat`**: alla prima esecuzione crea automaticamente `.venv`, installa `requirements.txt` e apre la Console Master (dalla seconda volta si avvia in 1 secondo).
- Per aggiungere la shortcut **"Daggerheart Table"** sul Desktop: tasto destro su **`Crea_Shortcut_Desktop.ps1`** → **"Esegui con PowerShell"**.

### Opzione C — Setup manuale da terminale (Windows / macOS / Linux)

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python run.py
```
> Su macOS/Linux (o MSYS2/Git Bash): `source .venv/bin/activate`.

*(Opzionale, per test automatici e compilazione `.exe` locale)*:
```powershell
pip install -r requirements-dev.txt
```

Opzioni utili di `run.py`:
- `python run.py --no-browser` → avvia il server senza aprire il browser.
- `python run.py --port 8080` → usa una porta diversa dalla `8000`.
- `python run.py --open-display` → apre automaticamente sia `/gm` sia `/display`.

---

## Creare una nuova versione portabile (`.zip` / Release GitHub)

- **Automaticamente su GitHub (consigliato):**
  - Vai su **Actions → Build Portable Release (Windows) → Run workflow** per generare subito lo `.zip` scaricabile come artifact;
  - oppure pubblica una Release ufficiale creando un tag `v*`:
    ```powershell
    git tag v1.0.0
    git push origin v1.0.0
    ```
    GitHub eseguirà i test `pytest`, compilerà `DaggerheartTable.exe`, lo verificherà dal vivo e pubblicherà **`DaggerheartTable-Windows.zip`** nella pagina Releases.
- **In locale sul tuo PC Windows:**
  ```powershell
  pip install -r requirements-dev.txt
  python scripts/build_release.py
  ```
  Troverai il pacchetto pronto in `dist/DaggerheartTable-Windows.zip`.

---

## Come usare le due finestre (Doppio Schermo)

1. Avvia l'app (si apre automaticamente `http://127.0.0.1:8000/gm`).
2. Nella barra in alto della Console Master clicca **"Apri Finestra Giocatori ↗"**: si aprirà una finestra dedicata pulita (`/display`).
3. Trascina la finestra giocatori sul **secondo monitor** (o proiettore/TV) e premi **`F11`** per metterla a schermo intero.
4. Verifica che nella barra in alto compaia **`Display: 1`** in verde.

---

## Dove inserire immagini, mappe e token

Copia i tuoi file (`PNG`, `JPG`, `JPEG`, `WEBP`, `GIF`, `AVIF`) nelle cartelle locali dedicate **oppure trascinali/caricali direttamente dall'interfaccia** (ogni sezione ha una zona drag-and-drop e il pulsante **+ Carica**). In ogni categoria trovi comunque sempre disponibile il filtro **`Base (inclusi)`** con gli asset integrati pronti all'uso:

- **Sfondi narrativi** → `assets/backgrounds/` (o `assets/backgrounds/<campagna>/`)
- **Mappe di combattimento** → `assets/maps/` (o `assets/maps/<campagna>/`)
- **Immagini opzionali dei token** → `assets/tokens/` (o `assets/tokens/<campagna>/`)
- **Immagini ostacoli e oggetti** → `assets/props/` (o `assets/props/<campagna>/`)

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
├── .github/workflows/
│   └── build-release.yml        # GitHub Action: test, build .exe e Release .zip
├── Avvia_Daggerheart.bat        # Avvio Windows one-click con auto-setup .venv
├── Crea_Shortcut_Desktop.ps1    # Crea collegamento "Daggerheart Table" sul Desktop
├── DaggerheartTable.spec        # Configurazione PyInstaller per l'eseguibile Windows
├── run.py                       # Avvio Python con apertura automatica Console Master
├── scripts/
│   └── build_release.py         # Compila dist/DaggerheartTable-Windows.zip
├── app/
│   ├── main.py                  # Route FastAPI, API REST, WebSocket e servizio asset
│   ├── systems.py               # Registro multi-sistema GdR (Daggerheart, D&D 5e, estensibile)
│   ├── models.py                # Modelli Pydantic (token, iniziativa, oggetti, maschere, campagne)
│   ├── campaigns.py             # Gestione e salvataggio atomico Campagne e Scenari
│   ├── state.py                 # Gestione stato in memoria e salvataggio atomico JSON
│   ├── assets.py                # Scansione sicura assets/ + pack integrato builtin_assets/
│   ├── ws_manager.py            # Gestione connessioni WebSocket GM / Display
│   ├── builtin_assets/          # Pack iniziale SVG incluso (sfondi, mappe, token, ostacoli)
│   ├── templates/               # gm.html e display.html
│   └── static/                  # style.css, token_icons.js, gm.js e display.js
├── assets/
│   ├── backgrounds/             # Sfondi narrativi locali (+ sottocartelle campagna)
│   ├── maps/                    # Mappe combattimento locali (+ sottocartelle campagna)
│   ├── tokens/                  # Immagini facciata token (+ sottocartelle campagna)
│   └── props/                   # Immagini ostacoli e oggetti (+ sottocartelle campagna)
├── data/                        # Salvataggi locali session_state.json e campaigns.json (ignorati da Git)
├── tests/                       # Test automatici pytest
├── pytest.ini                   # Configurazione pytest (pythonpath)
├── requirements.txt             # Dipendenze runtime minime e fissate
└── requirements-dev.txt         # Dipendenze per test e build (pytest, httpx, pyinstaller)
```
