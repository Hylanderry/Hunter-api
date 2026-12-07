@echo off
title Hunter B2B - Localhost Launcher
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\hunter-launcher.ps1"
if errorlevel 1 (
  echo.
  echo Ocorreu um erro ao executar o Hunter Launcher.
  pause
)
