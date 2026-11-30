@echo off
REM WordMaster 启动器（分支 work/worlds-arena 用）
REM 优先系统 Node，缺失回退内置 runtime；已在运行则直接开浏览器。
setlocal
cd /d "%~dp0"
title WordMaster

set "NODE=node"
where node >nul 2>nul
if errorlevel 1 (
  if exist "%~dp0runtime\node.exe" (
    set "NODE=%~dp0runtime\node.exe"
  ) else (
    echo [ERROR] 未找到 Node.js，且 runtime\node.exe 不存在。
    echo         请安装 Node.js LTS: https://nodejs.org/
    echo.
    pause
    exit /b 1
  )
)

REM 已在运行则复用，不启动第二个实例
call :server_ready
if not errorlevel 1 goto open_browser

REM 依赖缺失时自动安装
if not exist "node_modules\express" (
  echo 首次运行：正在安装依赖...
  if "%NODE%"=="node" (
    call npm install --no-audit --no-fund
  ) else (
    echo [ERROR] 内置 runtime 不含 npm，请先安装项目依赖。
    echo.
    pause
    exit /b 1
  )
)
if not exist "node_modules\express" (
  echo [ERROR] 依赖安装失败，请检查网络后重试。
  echo.
  pause
  exit /b 1
)

echo 正在启动 WordMaster...
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%NODE%' -ArgumentList 'app\main.js' -WorkingDirectory '%~dp0' -WindowStyle Hidden -RedirectStandardOutput '%~dp0server.log' -RedirectStandardError '%~dp0server.err.log'" >nul 2>&1

for /l %%i in (1,1,40) do (
  call :server_ready
  if not errorlevel 1 goto open_browser
  timeout /t 1 /nobreak >nul
)

echo [ERROR] WordMaster 未能在端口 3456 启动。
if exist "%~dp0server.err.log" (
  echo ---- 错误日志 ----
  type "%~dp0server.err.log"
)
echo.
pause
exit /b 1

:open_browser
start "" "http://localhost:3456"
exit /b 0

:server_ready
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference='SilentlyContinue'; try { $r=Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:3456/' -TimeoutSec 1; if ($r.StatusCode -eq 200) { exit 0 } } catch { }; exit 1" >nul 2>&1
exit /b %errorlevel%
