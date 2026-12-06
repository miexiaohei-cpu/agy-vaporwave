@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  python -B -X utf8 scripts\patch.py status %*
  echo.
  python -B -X utf8 scripts\patch.py dry-run %*
) else (
  py -3 -B -X utf8 scripts\patch.py status %*
  echo.
  py -3 -B -X utf8 scripts\patch.py dry-run %*
)
set "result=%errorlevel%"
echo.
pause
exit /b %result%
