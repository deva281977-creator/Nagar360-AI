Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "Starting Nagar360 - Smart Civic Complaint Management System" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

$root = $PSScriptRoot
if (-not $root) { $root = Get-Location }

$pyPath = "python"
if (Test-Path "$root\backend\venv\Scripts\python.exe") {
    $pyPath = "$root\backend\venv\Scripts\python.exe"
} elseif (Test-Path "D:\Nagar 360 AI\venv\Scripts\python.exe") {
    $pyPath = "D:\Nagar 360 AI\venv\Scripts\python.exe"
}

Write-Host "1. Initializing Nagar360 Database..." -ForegroundColor Green
Set-Location "$root\backend"
& $pyPath seed_data.py
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\backend'; & '$pyPath' run.py" -WindowStyle Normal

Write-Host "2. Launching Frontend Server..." -ForegroundColor Green
Set-Location "$root\frontend"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\frontend'; npm run dev" -WindowStyle Normal

Set-Location $root

Write-Host ""
Write-Host "Nagar360 is starting up:" -ForegroundColor Yellow
Write-Host "• Frontend: http://localhost:5173" -ForegroundColor White
Write-Host "• Backend:  http://127.0.0.1:5000" -ForegroundColor White
Write-Host "========================================================" -ForegroundColor Cyan
