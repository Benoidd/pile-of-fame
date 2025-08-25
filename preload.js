const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
    // Platform information
    platform: process.platform,
    versions: process.versions,
    
    // App information
    getAppVersion: () => {
        return process.env.npm_package_version || '1.0.0';
    },
    
    // Window controls (if needed in the future)
    minimizeWindow: () => ipcRenderer.invoke('minimize-window'),
    maximizeWindow: () => ipcRenderer.invoke('maximize-window'),
    closeWindow: () => ipcRenderer.invoke('close-window'),
    
    // File system access (if needed in the future)
    openFile: () => ipcRenderer.invoke('open-file'),
    saveFile: (data) => ipcRenderer.invoke('save-file', data)
});

// Prevent new window opening and other security measures
window.addEventListener('DOMContentLoaded', () => {
    // Override window.open to prevent popup windows
    const originalOpen = window.open;
    window.open = (...args) => {
        console.log('Blocked window.open attempt:', args);
        return null;
    };
    
    // Prevent navigation away from the app
    window.addEventListener('beforeunload', (event) => {
        // Only prevent if it's not an intentional app close
        if (!window.isAppClosing) {
            event.preventDefault();
            event.returnValue = '';
        }
    });
    
    // Add custom styling for desktop feel
    document.body.classList.add('electron-app');
    
    // Handle keyboard shortcuts
    document.addEventListener('keydown', (event) => {
        // Disable F12 (DevTools) in production
        if (event.key === 'F12' && process.env.NODE_ENV !== 'development') {
            event.preventDefault();
        }
        
        // Disable Ctrl+R/F5 refresh
        if ((event.ctrlKey && event.key === 'r') || event.key === 'F5') {
            event.preventDefault();
        }
        
        // Handle Ctrl+Q for quit (on supported platforms)
        if (event.ctrlKey && event.key === 'q') {
            window.isAppClosing = true;
        }
    });
});

// Console branding
console.log('%cPile of Fame', 'color: #3498db; font-size: 24px; font-weight: bold;');
console.log('%cDesktop Application v1.0.0', 'color: #7f8c8d; font-size: 12px;');
