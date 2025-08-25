const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

let mainWindow;
let flaskProcess;

function createWindow() {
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

    // Start Flask server
    startFlaskServer();

    // Wait a bit for Flask to start, then load the page
    setTimeout(() => {
        mainWindow.loadURL('http://localhost:5000');
    }, 3000);

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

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
    const pythonScript = path.join(__dirname, 'app.py');
    
    // Try different Python commands
    const pythonCommands = ['python3', 'python', 'py'];
    
    for (const cmd of pythonCommands) {
        try {
            flaskProcess = spawn(cmd, [pythonScript], {
                cwd: __dirname,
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
