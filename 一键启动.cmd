@echo off
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
title 形构 FORM Studio
pushd "%~dp0" || exit /b 1
set "ELECTRON_RUN_AS_NODE="

if not exist "package-lock.json" (
    echo 请先解压完整的项目源码，再从项目根目录运行此脚本。
    goto failed
)

where.exe node.exe >nul 2>&1 || goto need_node
where.exe npm.cmd >nul 2>&1 || goto need_node
node -e "const [major,minor]=process.versions.node.split('.').map(Number); process.exit(major>22 || major===22 && minor>=12 ? 0 : 1)"
if errorlevel 1 goto need_node

echo 正在检查项目依赖…
if not exist "node_modules\.bin\vite.cmd" goto install
if not exist "node_modules\.bin\tsc.cmd" goto install
call npm.cmd ls --depth=0 --include=dev >nul 2>&1
if not errorlevel 1 goto launch

:install
echo 正在安装项目依赖，请保持联网…
call npm.cmd ci --include=dev --no-audit --no-fund
if errorlevel 1 goto failed

:launch
if /i "%~1"=="web" goto web
echo 正在构建桌面版…
call npm.cmd run build
if errorlevel 1 goto failed
echo 正在启动形构，首次运行可能需要下载 Electron…
node -e "require('node:child_process').spawn(require('electron'), ['.'], {detached:true, stdio:'ignore'}).unref()"
if errorlevel 1 goto failed
goto done

:web
echo 正在打开网页端，请保留此窗口。按 Ctrl+C 可停止服务。
call npm.cmd run dev -- --open
if errorlevel 1 goto failed

:done
popd
exit /b 0

:need_node
echo 请先安装 Node.js 22.12 或更高版本和 npm，再重新打开此脚本。
echo https://nodejs.org/
echo 也可以直接下载 Windows 便携版，无需安装 Node.js。
echo https://github.com/ZARADEE/form-studio/releases/latest

:failed
echo 启动失败，请查看上方提示。
popd
pause
exit /b 1
