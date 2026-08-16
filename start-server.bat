@echo off
chcp 65001 >nul
title PaperFinder 局域网服务器
cd /d "%~dp0"

echo ============================================
echo   💻 PaperFinder 本地服务器（电脑当服务器）
echo   启动后，同一局域网内的手机/平板/其他电脑
echo   可通过 http://本机IP:4173 访问本网站
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [错误] 未检测到 Node.js！请先安装：https://nodejs.org/zh-cn
    pause
    exit /b 1
)

if not exist node_modules (
    echo 首次运行，正在安装依赖...
    call npm install
)

echo [1/2] 正在构建最新版本...
call npm run build
if errorlevel 1 (
    echo [错误] 构建失败。
    pause
    exit /b 1
)

echo [2/2] 正在启动服务器（监听 0.0.0.0:4173）...
echo.
echo 本机局域网 IP 地址（手机访问 http://这个IP:4173）：
ipconfig | findstr /i "IPv4"
echo.
echo 本机直接访问：http://localhost:4173
echo 首次启动时若弹出 Windows 防火墙提示，请点击「允许访问」。
echo 关闭本窗口即停止服务器。
echo.
start "" http://localhost:4173
call npm run preview -- --host 0.0.0.0 --port 4173
pause
