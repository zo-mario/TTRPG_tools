@echo off
setlocal
cd /d "%~dp0"

title Daggerheart Dual-Screen Table

set "PY_EXE="
if exist ".venv\Scripts\python.exe" set "PY_EXE=.venv\Scripts\python.exe"
if not defined PY_EXE if exist ".venv\bin\python.exe" set "PY_EXE=.venv\bin\python.exe"

if not defined PY_EXE (
    echo ==============================================================
    echo   Prima configurazione automatica di Daggerheart Table...
    echo   Creo l'ambiente virtuale .venv e installo le dipendenze.
    echo ==============================================================
    echo.

    set "SYS_PY="
    py -3 -c "import sys" >nul 2>&1
    if not errorlevel 1 (
        set "SYS_PY=py -3"
    ) else (
        python -c "import sys" >nul 2>&1
        if not errorlevel 1 set "SYS_PY=python"
    )

    if not defined SYS_PY (
        echo [ERRORE] Python 3 non trovato su questo PC.
        echo.
        echo Hai due opzioni semplici:
        echo   1. Scarica lo .zip portabile "DaggerheartTable-Windows.zip" dalla
        echo      pagina Releases su GitHub (NON richiede Python).
        echo   2. Oppure installa Python da https://www.python.org/downloads/
        echo      spuntando "Add Python to PATH", poi riapri questo file.
        echo.
        pause
        exit /b 1
    )

    echo [1/2] Creazione ambiente virtuale .venv...
    %SYS_PY% -m venv .venv
    if errorlevel 1 (
        echo [ERRORE] Impossibile creare .venv.
        pause
        exit /b 1
    )

    if exist ".venv\Scripts\python.exe" set "PY_EXE=.venv\Scripts\python.exe"
    if not defined PY_EXE if exist ".venv\bin\python.exe" set "PY_EXE=.venv\bin\python.exe"

    echo [2/2] Installazione dipendenze (requirements.txt)...
    "%PY_EXE%" -m pip install --upgrade pip >nul 2>&1
    "%PY_EXE%" -m pip install -r requirements.txt
    if errorlevel 1 (
        echo [ERRORE] Installazione dipendenze fallita. Controlla la connessione Internet.
        pause
        exit /b 1
    )
    echo.
    echo Configurazione completata!
    echo.
)

echo Avvio di Daggerheart Dual-Screen Table in corso...
"%PY_EXE%" run.py %*

if errorlevel 1 (
    echo.
    echo Il server si e' arrestato con un errore.
    pause
)
