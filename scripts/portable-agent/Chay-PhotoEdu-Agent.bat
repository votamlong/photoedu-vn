@echo off
chcp 65001 >nul
title PhotoEdu VN - Local Agent (Ket noi Adobe Photoshop)
cd /d "%~dp0"
echo ============================================================
echo   PhotoEdu VN - Local Agent cho may tinh hoc sinh (Windows)
echo   Khong can cai Node.js - Ket noi truc tiep workers.dev!
echo ============================================================
echo.
echo Dang khoi dong Local Agent tai http://127.0.0.1:3001 ...
echo (Giu cua so nay mo trong luc lam bai thi ICDL/ACP Photoshop)
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -STA -File "%~dp0PhotoEdu-Agent.ps1"
pause
