@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Video Lens - Local speech recognition
set "VL_HOME=%LOCALAPPDATA%\VideoLens"
set "VENV=%VL_HOME%\asr-venv"
set "VPY=%VENV%\Scripts\python.exe"
set "PYTHONUTF8=1"
if exist "%VPY%" goto check_deps
where py >nul 2>nul
if errorlevel 1 goto try_python
py -3.11 -c "import sys; assert (3,10) <= sys.version_info[:2] <= (3,13)" >nul 2>nul
if not errorlevel 1 goto create_py311
py -3.12 -c "import sys; assert (3,10) <= sys.version_info[:2] <= (3,13)" >nul 2>nul
if not errorlevel 1 goto create_py312
py -3.10 -c "import sys; assert (3,10) <= sys.version_info[:2] <= (3,13)" >nul 2>nul
if not errorlevel 1 goto create_py310
:try_python
python -c "import sys; assert (3,10) <= sys.version_info[:2] <= (3,13)" >nul 2>nul
if errorlevel 1 goto no_python
python -m venv "%VENV%"
goto created
:create_py311
py -3.11 -m venv "%VENV%"
goto created
:create_py312
py -3.12 -m venv "%VENV%"
goto created
:create_py310
py -3.10 -m venv "%VENV%"
:created
if errorlevel 1 goto failed
:check_deps
"%VPY%" -c "from faster_whisper import WhisperModel; from importlib.metadata import version; assert version('faster-whisper') == '1.2.1'" >nul 2>nul
if not errorlevel 1 goto launch
echo First-time setup: installing dependencies. Internet required.
"%VPY%" -m pip install --disable-pip-version-check -r "%~dp0local-asr\requirements.txt"
if errorlevel 1 goto failed
:launch
if /i "%~1"=="--setup-only" exit /b 0
echo Starting Video Lens local service...
"%VPY%" -u "%~dp0local-asr\server.py"
if errorlevel 1 goto failed
exit /b 0
:no_python
echo Install 64-bit Python 3.11 or 3.12 first: https://www.python.org/downloads/
echo During installation, enable the Python launcher or Add Python to PATH.
pause
exit /b 1
:failed
echo Setup or service failed. See the error above. If port 8765 is busy, close the old service first.
pause
exit /b 1
