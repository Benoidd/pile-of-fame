@echo off
echo ========================================
echo   Starting Pile of Fame
echo ========================================
echo.
echo Installing Python dependencies...
pip install -r requirements.txt
echo.
echo Installing Node dependencies...
call npm install
echo.
echo Starting application...
npm start
