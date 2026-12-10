@echo off
title Video Editor bridge
set EDITOR_ORIGINS=http://localhost:3004,http://127.0.0.1:3004,https://work.18startup.com
node "%~dp0server.mjs"
pause
