# Windows Local Deployment Assessment

## Objective
Evaluate how the current desktop build behaves when installed on a Windows PC, with emphasis on keeping user data intact across upgrades.

## Key Findings

### Database location is tied to the application directory
- The Flask app always looks for `pile_of_fame.db` in the current working directory (`os.getcwd()`), so in production the SQLite file ends up inside the packaged resources folder. 【F:app.py†L11-L13】
- The Electron build pipeline explicitly ships an actual database file alongside the application code, so every installer includes a fresh copy that can overwrite an existing database. 【F:package.json†L33-L45】

**Impact:** Windows installers typically live under `Program Files`, which is not writable without elevation, and auto-updaters replace the entire application directory. Both behaviors either break writes to the database or reset it during updates, causing data loss.

### First-run setup always mutates dependencies
- `setup-dependencies.js` triggers `pip install -r requirements.txt` whenever Python packages are missing. In the packaged app it resolves the requirements file from `app.asar.unpacked`, so pip installs into the application directory by default. 【F:setup-dependencies.js†L8-L89】
- The `start.bat` helper repeats `pip install` and `npm install` on every launch, reinforcing the assumption that the app directory is writable. 【F:start.bat†L1-L13】

**Impact:** On Windows this layout only works when the app resides in a user-writable folder (portable build). The installed build will struggle to install dependencies and may require elevation, complicating updates.

### Flask server is launched without a configurable data path
- `main.js` spawns the Python backend without passing a custom data directory, so Flask cannot distinguish between “app resources” and “user data.” 【F:main.js†L41-L144】

**Impact:** Even if you relocate the database manually, updates will still recreate `pile_of_fame.db` inside the program files because the backend always uses the working directory.

## Recommendations

1. **Move persistent data into the Electron user data directory**
   - Use `app.getPath('userData')` in `main.js` to compute a writable per-user folder (e.g., `%APPDATA%/Pile of Fame`). Pass that location to the Flask process via an environment variable or CLI flag.
   - Update `app.py` and `database.py` to respect the injected path (default to current behavior when the variable is missing for development compatibility).
   - On first launch, copy a template schema (without user data) into the user data folder if the database does not exist.

2. **Stop shipping a mutable database in the installer**
   - Replace the real `pile_of_fame.db` entry in `package.json` with either a template file that gets copied on first run or generate the schema dynamically.
   - Ensure the build excludes user-generated files so future updates do not delete the user’s data folder.

3. **Isolate dependency bootstrapping from the installation directory**
   - When running pip during setup, direct installs to a user-writable virtual environment under the same user data directory instead of the application folder.
   - In `start.bat`, detect whether dependencies are already installed (or leverage the same virtual environment) to avoid reinstalling on every launch.

4. **Plan for migration of existing users**
   - During the first run after implementing the new data path, detect an old database in the app directory. If present and writable, move it to the new user data location and confirm the migration before deleting the source file.
   - Provide documentation instructing users of portable builds to back up `pile_of_fame.db` and copy it into the new location manually if needed.

Implementing the steps above will align the desktop build with Windows conventions, allowing automatic updates and reinstallations without sacrificing user data.
