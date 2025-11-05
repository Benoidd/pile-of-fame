const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

/**
 * Check if Python dependencies are installed and install them if not
 */
function setupPythonDependencies() {
    return new Promise((resolve, reject) => {
        console.log('Checking Python dependencies...');
        
        // Try to import Flask to check if it's installed
        const checkProcess = spawn('python', ['-c', 'import flask'], {
            cwd: __dirname,
            stdio: ['pipe', 'pipe', 'pipe']
        });
        
        checkProcess.on('close', (code) => {
            if (code === 0) {
                console.log('Python dependencies already installed');
                resolve(true);
            } else {
                console.log('Installing Python dependencies...');
                installDependencies()
                    .then(() => resolve(true))
                    .catch((err) => reject(err));
            }
        });
        
        checkProcess.on('error', (err) => {
            // Python might not be in PATH, try python3
            const checkProcess3 = spawn('python3', ['-c', 'import flask'], {
                cwd: __dirname,
                stdio: ['pipe', 'pipe', 'pipe']
            });
            
            checkProcess3.on('close', (code) => {
                if (code === 0) {
                    console.log('Python dependencies already installed');
                    resolve(true);
                } else {
                    console.log('Installing Python dependencies...');
                    installDependencies()
                        .then(() => resolve(true))
                        .catch((err) => reject(err));
                }
            });
            
            checkProcess3.on('error', (err) => {
                reject(new Error('Python not found. Please install Python 3.11 or higher from python.org'));
            });
        });
    });
}

function installDependencies() {
    return new Promise((resolve, reject) => {
        // Detect if we're in a packaged app (check if path contains app.asar)
        const isPackaged = __dirname.includes('app.asar');
        let requirementsPath;
        
        if (isPackaged) {
            // Always use unpacked path in packaged builds
            const unpackedPath = __dirname.replace('app.asar', 'app.asar.unpacked');
            requirementsPath = path.join(unpackedPath, 'requirements.txt');
            console.log('Running in packaged mode, using unpacked path');
        } else {
            // Development mode - use regular path
            requirementsPath = path.join(__dirname, 'requirements.txt');
            console.log('Running in development mode');
        }
        
        if (!fs.existsSync(requirementsPath)) {
            reject(new Error(`requirements.txt not found at: ${requirementsPath}`));
            return;
        }
        
        console.log(`Using requirements.txt from: ${requirementsPath}`);
        
        // Try pip with python -m pip (most reliable)
        const pythonCommands = [
            ['python', ['-m', 'pip', 'install', '-r', requirementsPath]],
            ['python3', ['-m', 'pip', 'install', '-r', requirementsPath]],
            ['pip', ['install', '-r', requirementsPath]],
            ['pip3', ['install', '-r', requirementsPath]]
        ];
        
        tryInstall(pythonCommands, 0, resolve, reject);
    });
}

function tryInstall(commands, index, resolve, reject) {
    if (index >= commands.length) {
        reject(new Error('Failed to install Python dependencies. Please run: pip install -r requirements.txt'));
        return;
    }
    
    const [cmd, args] = commands[index];
    console.log(`Trying: ${cmd} ${args.join(' ')}`);
    
    const installProcess = spawn(cmd, args, {
        cwd: __dirname,
        stdio: ['pipe', 'pipe', 'pipe']
    });
    
    let output = '';
    installProcess.stdout.on('data', (data) => {
        output += data.toString();
        console.log(data.toString().trim());
    });
    
    installProcess.stderr.on('data', (data) => {
        output += data.toString();
        console.error(data.toString().trim());
    });
    
    installProcess.on('close', (code) => {
        if (code === 0) {
            console.log('Python dependencies installed successfully!');
            resolve(true);
        } else {
            console.log(`Command failed with code ${code}, trying next method...`);
            tryInstall(commands, index + 1, resolve, reject);
        }
    });
    
    installProcess.on('error', (err) => {
        console.log(`Command ${cmd} failed:`, err.message);
        tryInstall(commands, index + 1, resolve, reject);
    });
}

module.exports = { setupPythonDependencies };
