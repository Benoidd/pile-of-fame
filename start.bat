@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   Starting Pile of Fame
echo ========================================
echo.

set "DATA_DIR=%APPDATA%\PileOfFame"
set "PYTHON_ENV=%DATA_DIR%\python-env"
set "PYTHON_BIN=%PYTHON_ENV%\Scripts\python.exe"

if not exist "%DATA_DIR%" (
    echo Creating data directory at %DATA_DIR%
    mkdir "%DATA_DIR%"
)

if not exist "%PYTHON_ENV%" (
    echo Creating Python virtual environment...
    python -m venv "%PYTHON_ENV%"
    if errorlevel 1 (
        echo Failed to create virtual environment in %PYTHON_ENV%.
        exit /b 1
    )
)

if exist "%PYTHON_BIN%" (
    "%PYTHON_BIN%" -m pip show flask >nul 2>&1
    if errorlevel 1 (
        echo Installing Python dependencies...
        "%PYTHON_BIN%" -m pip install -r requirements.txt
        if errorlevel 1 (
            echo Failed to install Python dependencies.
            exit /b 1
        )
    ) else (
        echo Python dependencies already installed.
    )
) else (
    echo Failed to locate Python in %PYTHON_ENV%.
    echo Ensure Python 3.11+ is installed and rerun this script.
    exit /b 1
)

if not exist node_modules (
    echo Installing Node dependencies...
    call npm install
    if errorlevel 1 (
        echo Failed to install Node dependencies.
        exit /b 1
    )
) else (
    echo Node dependencies already present.
)

echo.
echo Starting application...
set "PILE_OF_FAME_DATA_DIR=%DATA_DIR%"
set "VIRTUAL_ENV=%PYTHON_ENV%"
set "PATH=%PYTHON_ENV%\Scripts;%PATH%"
npm start
