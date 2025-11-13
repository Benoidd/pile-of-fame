const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');

function setupPythonDependencies(options = {}) {
    const resolved = resolvePaths(options);

    return {
        pythonExecutable: resolved.pythonExecutable,
        pythonEnvPath: resolved.pythonEnvPath,
        ensureInstalled: () => ensurePythonDependencies(resolved)
    };
}

async function ensurePythonDependencies(resolved) {
    fs.mkdirSync(resolved.userDataPath, { recursive: true });
    fs.mkdirSync(resolved.pythonEnvPath, { recursive: true });

    const pythonExecutable = await ensureVirtualEnvironment(resolved);

    const currentRequirementsHash = await calculateFileHash(resolved.requirementsPath);
    const previousRequirementsHash = readStoredHash(resolved.requirementsHashFile);

    let dependenciesReady = false;
    if (previousRequirementsHash && previousRequirementsHash === currentRequirementsHash) {
        dependenciesReady = await checkDependencyAvailability(pythonExecutable);
    }

    if (!dependenciesReady) {
        await installDependencies(pythonExecutable, resolved.requirementsPath);
        writeHash(resolved.requirementsHashFile, currentRequirementsHash);
    }

    return pythonExecutable;
}

function resolvePaths(options) {
    const userDataPath = options.userDataPath || path.join(os.homedir(), '.pile-of-fame');
    const pythonEnvPath = options.pythonEnvPath || path.join(userDataPath, 'python-env');
    const pythonExecutable = getVenvPythonPath(pythonEnvPath);

    const appRoot = __dirname.includes('app.asar')
        ? __dirname.replace('app.asar', 'app.asar.unpacked')
        : __dirname;
    const requirementsPath = path.join(appRoot, 'requirements.txt');
    const requirementsHashFile = path.join(pythonEnvPath, '.requirements-hash');

    return {
        userDataPath,
        pythonEnvPath,
        pythonExecutable,
        requirementsPath,
        requirementsHashFile
    };
}

async function ensureVirtualEnvironment(resolved) {
    const pythonExecutable = getVenvPythonPath(resolved.pythonEnvPath);
    if (fs.existsSync(pythonExecutable)) {
        return pythonExecutable;
    }

    const candidate = await findSystemPython();
    const args = [...candidate.args, '-m', 'venv', resolved.pythonEnvPath];
    await runCommand(candidate.command, args, {
        cwd: __dirname,
        label: 'python -m venv'
    });

    return pythonExecutable;
}

async function checkDependencyAvailability(pythonExecutable) {
    try {
        await runCommand(pythonExecutable, ['-c', 'import flask'], {
            cwd: __dirname,
            label: 'dependency check'
        });
        return true;
    } catch (error) {
        return false;
    }
}

async function installDependencies(pythonExecutable, requirementsPath) {
    if (!fs.existsSync(requirementsPath)) {
        throw new Error(`requirements.txt not found at: ${requirementsPath}`);
    }

    await runCommand(pythonExecutable, ['-m', 'pip', 'install', '--upgrade', 'pip'], {
        cwd: path.dirname(requirementsPath),
        label: 'pip upgrade'
    });

    await runCommand(pythonExecutable, ['-m', 'pip', 'install', '-r', requirementsPath], {
        cwd: path.dirname(requirementsPath),
        label: 'pip install'
    });
}

async function calculateFileHash(filePath) {
    if (!fs.existsSync(filePath)) {
        throw new Error(`requirements.txt not found at: ${filePath}`);
    }

    return new Promise((resolve, reject) => {
        const hash = crypto.createHash('sha256');
        const stream = fs.createReadStream(filePath);

        stream.on('error', (error) => reject(error));
        stream.on('data', (chunk) => hash.update(chunk));
        stream.on('end', () => resolve(hash.digest('hex')));
    });
}

function readStoredHash(hashFile) {
    try {
        return fs.readFileSync(hashFile, 'utf8').trim();
    } catch (error) {
        return null;
    }
}

function writeHash(hashFile, hashValue) {
    try {
        fs.writeFileSync(hashFile, hashValue, 'utf8');
    } catch (error) {
        console.error(`Failed to persist requirements hash: ${error.message}`);
    }
}

function getVenvPythonPath(pythonEnvPath) {
    const executable = process.platform === 'win32'
        ? path.join(pythonEnvPath, 'Scripts', 'python.exe')
        : path.join(pythonEnvPath, 'bin', 'python');
    return executable;
}

async function findSystemPython() {
    const candidates = [
        { command: 'python', args: [] },
        { command: 'python3', args: [] },
        { command: 'py', args: ['-3'] }
    ];

    for (const candidate of candidates) {
        const available = await commandSucceeds(candidate.command, [...candidate.args, '--version']);
        if (available) {
            return candidate;
        }
    }

    throw new Error('Python not found. Please install Python 3.11 or higher from python.org and ensure it is on your PATH.');
}

async function commandSucceeds(command, args) {
    try {
        await runCommand(command, args, { cwd: __dirname, label: `${command} ${args.join(' ')}` });
        return true;
    } catch (error) {
        return false;
    }
}

function runCommand(command, args, options = {}) {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, {
            cwd: options.cwd,
            stdio: ['ignore', 'pipe', 'pipe']
        });

        let stderr = '';
        child.stdout.on('data', (data) => {
            console.log(`${options.label || command}: ${data.toString().trim()}`);
        });

        child.stderr.on('data', (data) => {
            const message = data.toString().trim();
            stderr += `${message}\n`;
            console.error(`${options.label || command} error: ${message}`);
        });

        child.on('error', (error) => {
            reject(error);
        });

        child.on('close', (code) => {
            if (code === 0) {
                resolve();
            } else {
                const error = new Error(`${options.label || command} exited with code ${code}`);
                error.stderr = stderr.trim();
                reject(error);
            }
        });
    });
}

module.exports = { setupPythonDependencies };
