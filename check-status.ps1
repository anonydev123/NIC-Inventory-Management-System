# Quick Status Check Script for NIC Inventory Management System
# Run this script to check if both backend and frontend are running

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  NIC Inventory Management System" -ForegroundColor Cyan
Write-Host "  Status Check" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check Backend (Port 8000)
Write-Host "Checking Backend Server (Port 8000)..." -ForegroundColor Yellow
$backendStatus = netstat -ano | findstr :8000
if ($backendStatus) {
    Write-Host "  ✅ Backend is RUNNING on port 8000" -ForegroundColor Green
    Write-Host "  📍 Access at: http://localhost:8000" -ForegroundColor Gray
    Write-Host "  📍 Admin at: http://localhost:8000/admin" -ForegroundColor Gray
} else {
    Write-Host "  ❌ Backend is NOT running" -ForegroundColor Red
    Write-Host "  💡 Start it with: cd backend && python manage.py runserver" -ForegroundColor Yellow
}
Write-Host ""

# Check Frontend (Port 4200)
Write-Host "Checking Frontend Server (Port 4200)..." -ForegroundColor Yellow
$frontendStatus = netstat -ano | findstr :4200
if ($frontendStatus) {
    Write-Host "  ✅ Frontend is RUNNING on port 4200" -ForegroundColor Green
    Write-Host "  📍 Access at: http://localhost:4200" -ForegroundColor Gray
} else {
    Write-Host "  ❌ Frontend is NOT running" -ForegroundColor Red
    Write-Host "  💡 Start it with: cd frontend && npm start" -ForegroundColor Yellow
}
Write-Host ""

# Check Database Connection (if backend is running)
if ($backendStatus) {
    Write-Host "Checking Database Connection..." -ForegroundColor Yellow
    $env:PYTHONPATH = "$PWD\backend"
    $dbCheck = python -c "import os; os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'inventory_system.settings'); import django; django.setup(); from accounts.models import User; print('OK')" 2>&1
    if ($dbCheck -match "OK") {
        $userCount = python -c "import os; os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'inventory_system.settings'); import django; django.setup(); from accounts.models import User; print(User.objects.count())" 2>&1
        Write-Host "  ✅ Database connection successful" -ForegroundColor Green
        Write-Host "  👥 Users in database: $userCount" -ForegroundColor Gray
    } else {
        Write-Host "  ⚠️  Could not verify database connection" -ForegroundColor Yellow
    }
    Write-Host ""
}

# Summary
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Summary:" -ForegroundColor Cyan
if ($backendStatus -and $frontendStatus) {
    Write-Host "  ✅ Both servers are running!" -ForegroundColor Green
    Write-Host ""
    Write-Host "  🌐 Open your browser to:" -ForegroundColor Cyan
    Write-Host "     http://localhost:4200" -ForegroundColor White
} elseif ($backendStatus) {
    Write-Host "  ⚠️  Only Backend is running" -ForegroundColor Yellow
    Write-Host "  💡 Start Frontend: cd frontend && npm start" -ForegroundColor Yellow
} elseif ($frontendStatus) {
    Write-Host "  ⚠️  Only Frontend is running" -ForegroundColor Yellow
    Write-Host "  💡 Start Backend: cd backend && venv\Scripts\Activate.ps1 && python manage.py runserver" -ForegroundColor Yellow
} else {
    Write-Host "  ❌ Neither server is running" -ForegroundColor Red
    Write-Host ""
    Write-Host "  To start both servers:" -ForegroundColor Yellow
    Write-Host "  1. Terminal 1: cd backend && venv\Scripts\Activate.ps1 && python manage.py runserver" -ForegroundColor Gray
    Write-Host "  2. Terminal 2: cd frontend && npm start" -ForegroundColor Gray
}
Write-Host "========================================" -ForegroundColor Cyan
