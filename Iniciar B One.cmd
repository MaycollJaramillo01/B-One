@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Instala Node.js 24 o superior.
 pause
 exit /b 1
)
if not exist node_modules call npm ci
if errorlevel 1 goto fallo
if not exist dist\index.html call npm run build
if errorlevel 1 goto fallo
node server/launcher.js
if errorlevel 1 goto fallo
exit /b
:fallo
echo No se pudo iniciar B One.
pause
