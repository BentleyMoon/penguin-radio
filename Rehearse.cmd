@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo See the optional agent setup in README.md. Opening the standalone game instead.
  if exist "%ProgramFiles%\Mozilla Firefox\firefox.exe" (
    start "" "%ProgramFiles%\Mozilla Firefox\firefox.exe" "%CD%\Penguin-Radio-Sandbox.html"
  ) else (
    echo Open Penguin-Radio-Sandbox.html in this folder.
    pause
  )
  exit /b 0
)
echo Local rehearsal only. Close this window or press Ctrl+C to stop.
".venv\Scripts\python.exe" -B bridge.py --open
if errorlevel 1 pause
