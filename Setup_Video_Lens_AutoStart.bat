@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Video Lens - one-time auto-start setup
echo Close the Video Lens side panel and any old ASR window before setup.
echo This installs only local Python dependencies and registers a Chrome native host for your user.
call "%~dp0Start_Video_Lens_ASR.bat" --setup-only
if errorlevel 1 goto failed
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0local-asr\Register_NativeHost.ps1"
if errorlevel 1 goto failed
echo Done. No need to run this again unless the extension ID changes or the host is updated.
pause
exit /b 0
:failed
echo Setup failed. See the message above.
pause
exit /b 1
