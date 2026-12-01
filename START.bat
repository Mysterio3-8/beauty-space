@echo off
setlocal
cd /d "%~dp0"
set "PORT=8765"

where py >nul 2>nul
if %errorlevel%==0 goto PY
where python >nul 2>nul
if %errorlevel%==0 goto PYTHON

echo.
echo Python не найден. Открываю сайт напрямую...
start "" "index.html"
goto END

:PY
start "Beauty Space Server" /min cmd /c "py -m http.server %PORT%"
timeout /t 1 /nobreak >nul
start "" "http://localhost:%PORT%/index.html"
goto END

:PYTHON
start "Beauty Space Server" /min cmd /c "python -m http.server %PORT%"
timeout /t 1 /nobreak >nul
start "" "http://localhost:%PORT%/index.html"

goto END

:END
exit /b
