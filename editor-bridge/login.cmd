@echo off
rem Signs in the copy of Claude Code that the Video Editor bridge uses (once).
setlocal enabledelayedexpansion
set "EXE="
for /f "delims=" %%F in ('dir /b /s /o:d "%APPDATA%\Claude\claude-code\claude.exe" 2^>nul') do set "EXE=%%F"
if "%EXE%"=="" set "EXE=claude"
echo Using %EXE%
echo Type /login, sign in, then type /exit.
cd /d "%~dp0.."
"%EXE%"
pause
