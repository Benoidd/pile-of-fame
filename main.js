const { app, BrowserWindow, shell, dialog } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const { setupPythonDependencies } = require('./setup-dependencies');

let mainWindow;
let flaskProcess;
let isSettingUp = false;

async function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        },
        titleBarStyle: 'default',
        show: false,
        icon: path.join(__dirname, 'assets/icon.ico') // Optional icon
    });

    // Show loading message
    mainWindow.loadURL(`data:text/html,<html><body style="display:flex;align-items:center;justify-content:center;height:100vh;margin:0;font-family:system-ui,-apple-system,sans-serif;background:#f5f5f5;"><div style="text-align:center;"><h1 style="color:#333;margin-bottom:20px;">Pile of Fame</h1><p style="color:#666;font-size:18px;">Setting up dependencies...</p><p style="color:#999;margin-top:10px;">This may take a minute on first launch</p></div></body></html>`);
    
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    // Setup Python dependencies before starting Flask
    try {
        if (!isSettingUp) {
            isSettingUp = true;
            await setupPythonDependencies();
            isSettingUp = false;
        }
        
        // Start Flask server
        startFlaskServer();

        // Wait for Flask to start, then load the page
        setTimeout(() => {
            mainWindow.loadURL('http://localhost:5000');
        }, 3000);
    } catch (error) {
        console.error('Setup error:', error);
        dialog.showErrorBox(
            'Setup Error',
            `Failed to setup Python dependencies:\n\n${error.message}\n\nPlease ensure Python 3.11+ is installed and in your PATH.\nYou can also manually run: pip install -r requirements.txt`
        );
        app.quit();
        return;
    }

    mainWindow.on('closed', () => {
        mainWindow = null;
        if (flaskProcess) {
            flaskProcess.kill('SIGTERM');
        }
    });

    // Handle external links
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        shell.openExternal(url);
        return { action: 'deny' };
    });

    // Development tools
    if (process.env.NODE_ENV === 'development') {
        mainWindow.webContents.openDevTools();
    }
}

function startFlaskServer() {
    const fs = require('fs');
    
    // Detect if we're in a packaged app (check if path contains app.asar)
    const isPackaged = __dirname.includes('app.asar');
    let pythonScript;
    let workingDir;
    
    if (isPackaged) {
        // Always use unpacked path in packaged builds
        const unpackedPath = __dirname.replace('app.asar', 'app.asar.unpacked');
        pythonScript = path.join(unpackedPath, 'app.py');
        workingDir = unpackedPath;
        console.log('Running in packaged mode, using unpacked path');
    } else {
        // Development mode - use regular path
        pythonScript = path.join(__dirname, 'app.py');
        workingDir = __dirname;
        console.log('Running in development mode');
    }
    
    console.log(`Starting Flask from: ${pythonScript}`);
    console.log(`Working directory: ${workingDir}`);
    
    // Try different Python commands
    const pythonCommands = ['python3', 'python', 'py'];
    
    for (const cmd of pythonCommands) {
        try {
            flaskProcess = spawn(cmd, [pythonScript], {
                cwd: workingDir,
                stdio: ['pipe', 'pipe', 'pipe'],
                env: { ...process.env, PYTHONUNBUFFERED: '1' }
            });
            
            flaskProcess.stdout.on('data', (data) => {
                console.log(`Flask: ${data.toString().trim()}`);
            });
            
            flaskProcess.stderr.on('data', (data) => {
                const errorMsg = data.toString().trim();
                if (errorMsg.includes('Address already in use')) {
                    console.log('Flask server already running on port 5000');
                } else {
                    console.error(`Flask Error: ${errorMsg}`);
                }
            });
            
            flaskProcess.on('error', (err) => {
                console.error(`Failed to start Flask with ${cmd}:`, err.message);
            });

            flaskProcess.on('exit', (code, signal) => {
                if (code !== null) {
                    console.log(`Flask process exited with code ${code}`);
                }
                if (signal !== null) {
                    console.log(`Flask process killed with signal ${signal}`);
                }
            });
            
            console.log(`Starting Flask server with ${cmd}...`);
            break;
        } catch (error) {
            console.error(`Failed to start with ${cmd}:`, error);
            continue;
        }
    }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    if (flaskProcess) {
        flaskProcess.kill('SIGTERM');
    }
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

app.on('before-quit', () => {
    if (flaskProcess) {
        flaskProcess.kill('SIGTERM');
    }
});

// Handle app quit
app.on('will-quit', (event) => {
    if (flaskProcess) {
        flaskProcess.kill('SIGTERM');
    }
});
