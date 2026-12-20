@echo off
chcp 65001 >nul
title KCA Audit Office - Web Server
cd /d "%~dp0"
rem Node permission model: the server may read only this folder, write only storage,
rem and cannot start other programs. A break-in cannot reach the rest of this PC.
set "ROOT=%~dp0"
set "ROOT=%ROOT:~0,-1%"
node --env-file-if-exists=.env --permission --allow-fs-read="%ROOT%" --allow-fs-write="%ROOT%\storage" backend\server.mjs
pause
