@echo off
echo Starting Nagar360 Full Stack...

if exist "%~dp0venv\Scripts\python.exe" (
    set "PY_CMD=%~dp0venv\Scripts\python.exe"
) else if exist "%~dp0backend\venv\Scripts\python.exe" (
    set "PY_CMD=%~dp0backend\venv\Scripts\python.exe"
) else if exist "D:\Nagar 360 AI\venv\Scripts\python.exe" (
    set "PY_CMD=D:\Nagar 360 AI\venv\Scripts\python.exe"
) else (
    set "PY_CMD=python"
)

start "Nagar360 Backend (Flask)" cmd /k "cd /d %~dp0backend && "%PY_CMD%" run.py"
start "Nagar360 Frontend (React)" cmd /k "cd /d %~dp0frontend && npm run dev"
ping 127.0.0.1 -n 3 >nul
start http://localhost:5173
echo Nagar360 running at http://localhost:5173
