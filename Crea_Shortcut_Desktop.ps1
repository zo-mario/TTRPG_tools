# Crea un collegamento cliccabile "Daggerheart Table" sul Desktop di Windows.
# Uso: tasto destro sul file -> "Esegui con PowerShell", oppure da terminale:
#   powershell -ExecutionPolicy Bypass -File .\Crea_Shortcut_Desktop.ps1

$ErrorActionPreference = "Stop"

$projectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$launcherPath = Join-Path $projectDir "Avvia_Daggerheart.bat"

if (-not (Test-Path $launcherPath)) {
    Write-Error "File Avvia_Daggerheart.bat non trovato in $projectDir"
    exit 1
}

$desktopDir = [Environment]::GetFolderPath("Desktop")
$shortcutPath = Join-Path $desktopDir "Daggerheart Table.lnk"

$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = $launcherPath
$shortcut.WorkingDirectory = $projectDir
$shortcut.Description = "Avvia Daggerheart Dual-Screen Table e apre la Console Master"
$shortcut.WindowStyle = 1
$shortcut.Save()

Write-Host "Collegamento creato sul Desktop: $shortcutPath" -ForegroundColor Green
