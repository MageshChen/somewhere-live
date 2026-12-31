@echo off
cd /d "%~dp0"
echo Starting Somewhere Live at http://localhost:8000
start "" "http://localhost:8000"
python -m http.server 8000
