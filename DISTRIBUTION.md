# How to Share Pile of Fame with Friends

This guide explains how to package and share the Pile of Fame app with friends who want to use it on their Windows PCs.

## 🚀 Quick Distribution Guide

### Option 1: Share the Portable Executable (Easiest for Friends)

**Best for**: Friends who just want to run the app without installation

1. **Build the portable version**:
   ```batch
   npm run build
   ```

2. **Share the file**:
   - Find `dist/PileOfFame-Portable.exe` (around 150-200 MB)
   - Upload to Google Drive, Dropbox, or send directly
   - Tell your friend to download and double-click to run!

3. **What your friend needs**:
   - Python 3.11+ installed ([python.org](https://www.python.org/downloads/))
   - **IMPORTANT:** They must check "Add Python to PATH" during Python installation
   - That's it! The app will automatically install Flask and SQLAlchemy on first run

4. **First run**:
   - When your friend first runs the app, it will show a "Setting up dependencies..." screen
   - This automatically installs required Python packages (Flask, SQLAlchemy)
   - Takes about 30-60 seconds on first launch
   - Subsequent launches are instant!

### Option 2: Share the Installer

**Best for**: Friends who want a proper installation with shortcuts

1. **Build the installer**:
   ```batch
   npm run build
   ```

2. **Share the installer**:
   - Find `dist/Pile of Fame Setup.exe` in the `dist` folder
   - Upload and share with your friend

3. **Your friend runs the installer**:
   - Double-click the Setup.exe
   - Choose installation location
   - Creates desktop and start menu shortcuts

4. **What your friend needs**:
   - Python 3.11+ installed ([python.org](https://www.python.org/downloads/))
   - **IMPORTANT:** They must check "Add Python to PATH" during Python installation

5. **First run**:
   - When your friend first runs the app, it will show a "Setting up dependencies..." screen
   - This automatically installs required Python packages (Flask, SQLAlchemy)
   - Takes about 30-60 seconds on first launch
   - Subsequent launches are instant!

### Option 3: Share the Entire Project (For Tech-Savvy Friends)

**Best for**: Friends who want to customize or develop

1. **Package the project**:
   - Zip the entire project folder
   - OR push to GitHub and share the repository link

2. **Share instructions**:
   - Point them to the README.md file
   - They can use `start.bat` for quick start
   - Or build their own version with `npm run build`

## 📋 Pre-Built Package Checklist

Before sharing your build, make sure:

- ✅ The app works on your computer
- ✅ You've tested the portable/installer version
- ✅ Python is listed as a requirement in your sharing message
- ✅ You've included these instructions or the README.md

## 💬 Message Template for Friends

Here's a template message you can use:

```
Hi! I've built an app called "Pile of Fame" for tracking games, movies, books, and TV shows.

📥 Download: [Your shared link]

🔧 You'll need Python first:
1. Download Python 3.11+ from python.org
2. During installation, CHECK THE BOX "Add Python to PATH" ✓
   (This is important!)

▶️ To run the app:
1. Download and double-click the .exe file
2. First launch will show "Setting up dependencies..." (takes ~30 seconds)
3. The app auto-installs required packages
4. After that, launches are instant!

💾 Your data is stored locally on your computer - no cloud, no internet needed.

Let me know if you have any issues!
```

## 🔄 Updating the App

When you release a new version:

1. Update the version in `package.json`
2. Rebuild: `npm run build`
3. Share the new executable
4. Your friend can install over the old version (data is preserved)

## 🛠️ Advanced: Building for Others Without Python

If you want your friends to NOT need Python installed, you'll need to bundle Python with the app using tools like:

- **PyInstaller** - Bundle Python app into executable
- **py2exe** - Convert Python scripts to Windows executables
- **Nuitka** - Compile Python to native code

This is more complex but creates a truly standalone executable.

### Quick PyInstaller Method

1. Install PyInstaller:
   ```batch
   pip install pyinstaller
   ```

2. Create standalone Flask executable:
   ```batch
   pyinstaller --onefile --add-data "templates;templates" --add-data "static;static" app.py
   ```

3. Modify `main.js` to look for the bundled exe
4. Rebuild with electron-builder

This creates a larger but fully standalone app (~300-400 MB).

## 📊 File Sizes Reference

Typical build sizes:
- **Portable Version**: ~150-200 MB
- **Installer**: ~150-200 MB
- **With Python Bundled**: ~300-400 MB

## 🔐 Security Note

When sharing executables:
- Friends might see Windows SmartScreen warnings (normal for unsigned apps)
- To avoid this, you'd need to sign the executable (costs money for a code signing certificate)
- Tell friends it's safe to click "More Info" → "Run Anyway"

## 📝 Data Backup

Remind your friends that their data is in `pile_of_fame.db`:
- They can back it up by copying this file
- Moving the file to a new computer moves all their data
- Located in the app's installation/running directory

## 🎯 Distribution Platforms

You can also share on:
- **GitHub Releases** - Free hosting for open-source
- **itch.io** - Free distribution for apps/games
- **Your own website** - Direct download
- **Cloud storage** - Google Drive, Dropbox, OneDrive

---

**Happy sharing! 🎉**
