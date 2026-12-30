@echo off
chcp 65001 >nul
title PhotoEdu VN - Khoi dong May chu Hoc & Cham bai Photoshop
cd /d "%~dp0"

echo ========================================================
echo   PhotoEdu VN - Thuc hanh Photoshop THCS & On thi ACP
echo ========================================================
echo.

if not exist "node_modules" (
  echo [1/4] Dang cai dat goi thu vien goc...
  call npm install
)
if not exist "server\node_modules" (
  echo [2/4] Dang cai dat goi Server...
  call npm install --prefix server
)
if not exist "client\node_modules" (
  echo [3/4] Dang cai dat goi Client...
  call npm install --prefix client
)
if not exist "client\dist\index.html" (
  echo [4/4] Dang dong goi Giao dien Frontend...
  call npm run build --prefix client
)

echo.
echo Dang khoi dong may chu tai http://localhost:3001 ...
start "" http://localhost:3001
node server\src\index.js
pause
