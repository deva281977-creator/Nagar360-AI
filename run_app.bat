@echo off
echo ========================================================
echo Starting Nagar360 - Smart Civic Complaint Management System
echo ========================================================
echo.
echo 1. Initializing Backend Database...
cd backend
if exist ".\venv\Scripts\activate.bat" (
    call .\venv\Scripts\activate.bat
) else if exist "D:\Nagar 360 AI\venv\Scripts\activate.bat" (
    call "D:\Nagar 360 AI\venv\Scripts\activate.bat"
)
python seed_data.py
start "Nagar360 Backend API" cmd /k "python run.py"
echo Backend starting on http://127.0.0.1:5000
echo.
echo 2. Starting Frontend Development Server...
cd ..\frontend
start "Nagar360 Frontend" cmd /k "npm run dev"
echo Frontend starting on http://localhost:5173
echo.
echo ========================================================
echo Application launching! Open http://localhost:5173 in your browser.
echo ========================================================
pause
