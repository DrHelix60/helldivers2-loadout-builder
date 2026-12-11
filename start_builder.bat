@echo off
start "" "http://127.0.0.1:8787/builder/"
powershell -NoLogo -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 8787
