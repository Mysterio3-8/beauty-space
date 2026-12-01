@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo.
echo   Beauty Space - загрузка фотографий
echo   ----------------------------------
echo.
echo   Скрипт скачает все фото с внешнего сервера в папку img\
echo   и пропишет в коде локальные пути вместо ссылок.
echo   После этого сайт будет работать без интернета.
echo.

where py >nul 2>nul
if %errorlevel%==0 goto PY
where python >nul 2>nul
if %errorlevel%==0 goto PYTHON

echo   Python не найден. Установите его с python.org
echo   (при установке отметьте галочку "Add Python to PATH").
echo.
pause
exit /b 1

:PY
py "tools\fetch-images.py" %*
goto DONE

:PYTHON
python "tools\fetch-images.py" %*
goto DONE

:DONE
echo.
pause