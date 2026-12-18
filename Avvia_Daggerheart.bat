@echo off
setlocal
cd /d "%~dp0"

title Daggerheart Dual-Screen Table

if exist ".venv\Scripts\python.exe" (
    set "PY_EXE=.venv\Scripts\python.exe"
) else if exist ".venv\bin\python.exe" (
    set "PY_EXE=.venv\bin\python.exe"
) else (
    echo [ERRORE] Ambiente virtuale .venv non trovato in questa cartella.
    echo Esegui prima:
    echo   python -m venv .venv
    echo   .venv\Scripts\pip install -r requirements.txt
    echo.
    pause
    exit /b 1
)

echo Avvio di Daggerheart Dual-Screen Table in corso...
"%PY_EXE%" run.py %*

if errorlevel 1 (
    echo.
    echo Il server si e' arrestato con un errore.
    pause
)
