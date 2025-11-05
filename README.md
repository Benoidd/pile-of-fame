# Pile of Fame - Entertainment Media Tracker

A desktop application for tracking your entertainment media like games, movies, books, and TV shows. Create customizable lists with various column types including ratings, completion status, playtime, dates, and comments.

## Features

- 📝 **Customizable Lists** - Create lists for any type of media
- 📊 **Flexible Columns** - Add ratings, status, dates, custom fields, and more
- 📱 **Mobile-Friendly** - Responsive design works on desktop and mobile
- 🎨 **Color Themes** - Personalize each list with different colors
- 📈 **Analytics Widgets** - Track completion rates, playtime, rating distributions
- 🔍 **Sub Lists** - Create filtered views of your lists
- 💾 **Local Storage** - All data stored locally in SQLite database
- 🔒 **Offline-First** - No internet connection required

## Quick Start (Windows)

### Option 1: Run Directly (Easiest)

1. **Download this project** (all files)
2. **Install Prerequisites**:
   - [Python 3.11+](https://www.python.org/downloads/) - **IMPORTANT:** Check "Add Python to PATH" during installation
   - [Node.js 18+](https://nodejs.org/) - Download and install
3. **Run the app**:
   - Double-click `start.bat`
   - OR open Command Prompt in the project folder and run: `start.bat`
   
The app will automatically install Python dependencies (Flask, SQLAlchemy) on first run!

### Option 2: Use Built Installer/Portable Version

1. **Install Python 3.11+** - **IMPORTANT:** Check "Add Python to PATH" during installation
2. **Download the installer**:
   - `Pile of Fame Setup.exe` - Full installer with shortcuts
   - `PileOfFame-Portable.exe` - Portable version (no installation)
3. **Run it**:
   - Double-click the .exe file
   - On first run, the app will automatically install required Python packages (Flask, SQLAlchemy)
   - This takes about 30-60 seconds on first launch
   
**Note**: Python must be installed and in your PATH for the app to work!

### Option 3: Build Your Own Installer

1. **Install Prerequisites** (same as above)
2. **Open Command Prompt** in the project folder
3. **Install Node dependencies**:
   ```batch
   npm install
   ```
4. **Build the installer**:
   ```batch
   npm run build
   ```
5. **Find your installer** in the `dist` folder:
   - `Pile of Fame Setup.exe` - Full installer
   - `PileOfFame-Portable.exe` - No installation needed

## Manual Setup (All Platforms)

### Prerequisites

- **Python 3.11 or higher**
- **Node.js 18 or higher**
- **pip** (comes with Python)
- **npm** (comes with Node.js)

### Installation Steps

1. **Clone or download this repository**

2. **Install Python dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Install Node.js dependencies**:
   ```bash
   npm install
   ```

4. **Run the application**:
   ```bash
   npm start
   ```

## Building for Distribution

### Windows Installer

```bash
npm run build
```

This creates:
- `dist/Pile of Fame Setup.exe` - NSIS installer with desktop/start menu shortcuts
- `dist/PileOfFame-Portable.exe` - Portable version (no installation)

### Test Build (Without Packaging)

```bash
npm run build:dir
```

This creates an unpacked application in `dist/win-unpacked` for testing.

## Project Structure

```
pile-of-fame/
├── main.js              # Electron main process
├── preload.js           # Electron preload script
├── app.py               # Flask backend server
├── models.py            # Database models
├── database.py          # Database initialization
├── templates/           # HTML templates
│   └── index.html       # Main app interface
├── static/              # Frontend assets
│   ├── css/            # Stylesheets
│   ├── js/             # JavaScript
│   └── logo.png        # App icon
├── pile_of_fame.db     # SQLite database (created on first run)
├── requirements.txt    # Python dependencies
├── package.json        # Node.js configuration
└── start.bat           # Windows quick start script
```

## Usage Guide

### Creating a List

1. Click **➕ New List** in the sidebar
2. Enter a name and choose a color theme
3. Click **Create List**

### Adding Columns

1. Select a list
2. Click **📊 Add Column**
3. Choose column type:
   - **Rating** - 1-5 stars or 1-10 scale
   - **Status** - Completion status (Not Started, In Progress, Completed, etc.)
   - **Playtime** - Track hours/days spent
   - **Date** - Start/finish dates
   - **Comments** - Free-form text
   - **Custom** - Custom field with text, number, or date picker

### Adding Items

1. Select a list
2. Click **➕ Add Item**
3. Enter item title and fill in column values
4. Click **Add Item**

### Analytics Widgets

Click **📊 Widgets** to view:
- Combined playtime across all items
- Status distribution
- Rating distribution
- Completion timeline

### Sub Lists (Filtered Views)

1. Click **📋 Sub Lists**
2. Click **➕ Create New Sub List**
3. Follow the wizard:
   - Select parent list
   - Choose filter criteria
   - Select columns to display

Sub lists automatically update when the parent list changes!

### Copying Lists

1. Select any list
2. Click **⚡ Features**
3. Click **Copy List**
4. Enter a new name
5. The entire list (columns + items) is duplicated

## Data Storage

All data is stored locally in `pile_of_fame.db` (SQLite database). Your data never leaves your computer.

**Backup**: Simply copy the `pile_of_fame.db` file to back up all your lists and items.

## Troubleshooting

### App won't start

- Make sure Python and Node.js are installed and in your PATH
- Run `python --version` and `node --version` to verify
- Try running `pip install -r requirements.txt` again

### "Port 5000 already in use"

Another program is using port 5000. Either:
- Close other programs using port 5000
- Or modify `app.py` to use a different port (and update `main.js` accordingly)

### Build fails

- Make sure you have all dependencies: `npm install`
- Try running `npm run build:dir` first to test
- Check that you have write permissions in the project folder

### Database errors

- Delete `pile_of_fame.db` to start fresh (you'll lose your data)
- Make sure the file isn't locked by another process

## Development

### Running in Development Mode

```bash
# Terminal 1: Start Flask server
python app.py

# Terminal 2: Start Electron
npm start
```

### Database Schema

The app uses SQLite with the following tables:
- `lists` - User-created lists
- `columns` - Column definitions for each list
- `items` - Individual media items
- `item_values` - Values for each item/column combination
- `sublists` - Sublist metadata and filters

## Technology Stack

- **Electron** - Desktop application framework
- **Flask** - Python web framework for local API
- **SQLite** - Embedded database
- **SQLAlchemy** - Database ORM
- **Vanilla JavaScript** - Frontend interactions
- **CSS3** - Modern styling

## License

MIT License - Feel free to use and modify!

## Support

For issues or questions, please check the troubleshooting section above.

---

**Enjoy tracking your entertainment media!** 🎮 📚 🎬 📺
