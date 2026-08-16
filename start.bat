@echo off
chcp 65001 >nul
title PaperFinder 启动器
cd /d "%~dp0"

echo ============================================
echo   📚 PaperFinder 一键启动
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [错误] 未检测到 Node.js！
    echo 请先安装 Node.js 18+：https://nodejs.org/zh-cn
    echo.
    pause
    exit /b 1
)

if not exist node_modules (
    echo 首次运行，正在安装依赖（约 1~2 分钟）...
    call npm install
    if errorlevel 1 (
        echo [错误] 依赖安装失败，请检查网络后重试。
        pause
        exit /b 1
    )
)

echo 正在启动本地服务器...
start "PaperFinder Dev Server" cmd /k "npm run dev"
timeout /t 3 /nobreak >nul
start "" http://localhost:5173

echo.
echo 已打开浏览器（http://localhost:5173）。
echo 关闭弹出的黑色窗口即可停止服务器。
echo.
pause
