/**
 * Pile of Fame - Application Configuration and Utilities
 * This file contains app-wide constants, configuration, and utility functions
 */

// Application configuration
const APP_CONFIG = {
    name: 'Pile of Fame',
    version: '1.0.0',
    description: 'Track your entertainment media with customizable lists and columns',
    
    // API configuration
    api: {
        baseUrl: window.location.origin,
        endpoints: {
            lists: '/api/lists',
            columns: (listId) => `/api/lists/${listId}/columns`,
            items: (listId) => `/api/lists/${listId}/items`,
            item: (itemId) => `/api/items/${itemId}`,
            column: (columnId) => `/api/columns/${columnId}`,
            moveItem: (itemId) => `/api/items/${itemId}/move`
        }
    },
    
    // UI configuration
    ui: {
        notifications: {
            duration: 5000, // 5 seconds
            maxVisible: 3
        },
        debounce: {
            autoSave: 1000, // 1 second
            search: 300     // 300ms
        },
        maxLengths: {
            listName: 100,
            itemTitle: 200,
            columnName: 100
        }
    },
    
    // Column type definitions
    columnTypes: {
        rating: {
            name: 'Rating',
            icon: '⭐',
            description: 'Numerical rating (1-10 scale)',
            validation: (value) => {
                const num = parseInt(value);
                return num >= 1 && num <= 10;
            }
        },
        status: {
            name: 'Status',
            icon: '📋',
            description: 'Progress status',
            options: ['Not Started', 'In Progress', 'Completed', 'On Hold', 'Dropped'],
            validation: (value) => {
                return APP_CONFIG.columnTypes.status.options.includes(value) || value === '';
            }
        },
        playtime: {
            name: 'Playtime',
            icon: '⏱️',
            description: 'Time spent (e.g., "25 hours")',
            validation: (value) => {
                return typeof value === 'string' && value.length <= 50;
            }
        },
        date: {
            name: 'Date Completed',
            icon: '📅',
            description: 'Date when item was completed',
            validation: (value) => {
                if (!value) return true;
                const date = new Date(value);
                return !isNaN(date.getTime());
            }
        },
        comments: {
            name: 'Comments',
            icon: '💬',
            description: 'Personal notes and comments',
            validation: (value) => {
                return typeof value === 'string' && value.length <= 1000;
            }
        },
        custom: {
            name: 'Custom',
            icon: '✏️',
            description: 'Custom text field',
            validation: (value) => {
                return typeof value === 'string' && value.length <= 500;
            }
        }
    }
};

// Utility functions
const AppUtils = {
    /**
     * Debounce function to limit how often a function can be called
     */
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    /**
     * Format date for display
     */
    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        return date.toLocaleDateString();
    },

    /**
     * Format relative time (e.g., "2 days ago")
     */
    formatRelativeTime(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        
        const now = new Date();
        const diffMs = now - date;
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMinutes = Math.floor(diffMs / (1000 * 60));

        if (diffDays > 0) {
            return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
        } else if (diffHours > 0) {
            return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
        } else if (diffMinutes > 0) {
            return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
        } else {
            return 'Just now';
        }
    },

    /**
     * Validate input based on type and constraints
     */
    validateInput(value, type, constraints = {}) {
        if (constraints.required && (!value || value.trim() === '')) {
            return { valid: false, message: 'This field is required' };
        }

        if (constraints.maxLength && value.length > constraints.maxLength) {
            return { valid: false, message: `Maximum length is ${constraints.maxLength} characters` };
        }

        if (constraints.minLength && value.length < constraints.minLength) {
            return { valid: false, message: `Minimum length is ${constraints.minLength} characters` };
        }

        // Type-specific validation
        const columnType = APP_CONFIG.columnTypes[type];
        if (columnType && columnType.validation) {
            if (!columnType.validation(value)) {
                return { valid: false, message: `Invalid ${columnType.name.toLowerCase()} format` };
            }
        }

        return { valid: true };
    },

    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml(text) {
        if (typeof text !== 'string') return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    /**
     * Generate a simple hash for data integrity checks
     */
    simpleHash(str) {
        let hash = 0;
        if (str.length === 0) return hash;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash).toString(36);
    },

    /**
     * Local storage helpers with error handling
     */
    storage: {
        set(key, value) {
            try {
                localStorage.setItem(key, JSON.stringify(value));
                return true;
            } catch (error) {
                console.warn('Failed to save to localStorage:', error);
                return false;
            }
        },

        get(key, defaultValue = null) {
            try {
                const item = localStorage.getItem(key);
                return item ? JSON.parse(item) : defaultValue;
            } catch (error) {
                console.warn('Failed to read from localStorage:', error);
                return defaultValue;
            }
        },

        remove(key) {
            try {
                localStorage.removeItem(key);
                return true;
            } catch (error) {
                console.warn('Failed to remove from localStorage:', error);
                return false;
            }
        }
    },

    /**
     * Export data as JSON for backup
     */
    exportData(lists, columns, items) {
        const exportData = {
            version: APP_CONFIG.version,
            exportDate: new Date().toISOString(),
            data: {
                lists,
                columns,
                items
            }
        };
        return JSON.stringify(exportData, null, 2);
    },

    /**
     * Download data as a file
     */
    downloadAsFile(content, filename, mimeType = 'application/json') {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    },

    /**
     * Get column type information
     */
    getColumnTypeInfo(type) {
        return APP_CONFIG.columnTypes[type] || APP_CONFIG.columnTypes.custom;
    },

    /**
     * Generate a unique ID (simple implementation)
     */
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    /**
     * Check if the app is running in Electron
     */
    isElectron() {
        return typeof window !== 'undefined' && 
               window.process && 
               window.process.type === 'renderer';
    },

    /**
     * Get platform-specific keyboard shortcuts
     */
    getKeyboardShortcuts() {
        const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
        const modKey = isMac ? '⌘' : 'Ctrl';
        
        return {
            newItem: `${modKey}+N`,
            newColumn: `${modKey}+Shift+N`,
            save: `${modKey}+S`,
            delete: 'Delete',
            escape: 'Esc'
        };
    },

    /**
     * Format file size for display
     */
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
};

// Performance monitoring
const AppPerformance = {
    startTime: Date.now(),
    
    mark(label) {
        if (window.performance && window.performance.mark) {
            window.performance.mark(label);
        }
    },
    
    measure(name, startMark, endMark) {
        if (window.performance && window.performance.measure) {
            try {
                window.performance.measure(name, startMark, endMark);
            } catch (error) {
                console.warn('Performance measurement failed:', error);
            }
        }
    },
    
    getMetrics() {
        if (!window.performance) return null;
        
        return {
            loadTime: Date.now() - this.startTime,
            navigation: window.performance.getEntriesByType('navigation')[0],
            resources: window.performance.getEntriesByType('resource').length,
            memory: window.performance.memory ? {
                used: window.performance.memory.usedJSHeapSize,
                total: window.performance.memory.totalJSHeapSize,
                limit: window.performance.memory.jsHeapSizeLimit
            } : null
        };
    }
};

// Application state management
const AppState = {
    _state: {
        theme: 'default',
        lastActiveList: null,
        userPreferences: {
            autoSave: true,
            showNotifications: true,
            compactView: false
        }
    },
    
    get(key) {
        return this._state[key];
    },
    
    set(key, value) {
        this._state[key] = value;
        this.save();
    },
    
    update(updates) {
        Object.assign(this._state, updates);
        this.save();
    },
    
    save() {
        AppUtils.storage.set('pile-of-fame-state', this._state);
    },
    
    load() {
        const savedState = AppUtils.storage.get('pile-of-fame-state');
        if (savedState) {
            this._state = { ...this._state, ...savedState };
        }
    },
    
    reset() {
        this._state = {
            theme: 'default',
            lastActiveList: null,
            userPreferences: {
                autoSave: true,
                showNotifications: true,
                compactView: false
            }
        };
        this.save();
    }
};

// Initialize app state on load
document.addEventListener('DOMContentLoaded', () => {
    AppState.load();
    AppPerformance.mark('app-config-loaded');
    console.log('Pile of Fame configuration loaded');
});

// Export for use by other modules
if (typeof window !== 'undefined') {
    window.APP_CONFIG = APP_CONFIG;
    window.AppUtils = AppUtils;
    window.AppPerformance = AppPerformance;
    window.AppState = AppState;
}

// Console branding (complement to preload.js)
console.log('%cPile of Fame Configuration', 'color: #2c3e50; font-size: 14px; font-weight: bold;');
console.log('%cUtilities and configuration loaded successfully', 'color: #27ae60; font-size: 12px;');

