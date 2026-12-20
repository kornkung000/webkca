@echo off
chcp 65001 >nul
title KCA Audit Office - Admin Setup
cd /d "%~dp0"
node backend\setup.mjs
pause
