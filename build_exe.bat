@echo off
cd /d "%~dp0"
python -m PyInstaller ^
  --noconfirm ^
  --clean ^
  --onefile ^
  --noconsole ^
  --name DigitRecognizer ^
  --add-data "index.html;." ^
  --add-data "app.js;." ^
  --add-data "styles.css;." ^
  --add-data "my_model;my_model" ^
  --add-data "vendor;vendor" ^
  desktop_app.py
echo.
echo EXE: %CD%\dist\DigitRecognizer.exe
pause
