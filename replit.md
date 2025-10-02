# Pile of Fame - Media Tracker

## Overview

Pile of Fame is a desktop application for tracking entertainment media like games, movies, books, and TV shows. It allows users to create customizable lists with various column types including ratings, completion status, playtime, dates, and comments. The application provides a local, offline-first experience for organizing and managing personal media collections with a modern, desktop-friendly interface.

**Latest Features**:
- **Persistent Widgets System**: Features like combined playtime, status overviews, rating distributions, and completion timelines are now persistent widgets displayed in a toggleable right-side panel. Widgets auto-update when data changes and provide real-time analytics.
- **Sub Lists (Filtered Views)**: Create filtered views of parent lists based on column values. Sub lists automatically sync when parent data changes, perfect for viewing completed items, assigned tasks, or any filtered subset. Features multi-step wizard for easy creation, visual indicators, and manual refresh options.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Desktop Application Framework
- **Electron-based desktop application** with proper window management and native OS integration
- **Flask backend server** running locally on port 5000 to handle API requests
- **Single-page application (SPA)** frontend with vanilla JavaScript for responsive interactions
- **Preload script** for secure communication between Electron and web content with context isolation enabled

### Data Layer
- **SQLite local database** for offline storage of all user data
- **SQLAlchemy ORM** with Flask-SQLAlchemy for database operations and model definitions
- **Three-tier data model**: Lists contain Columns and Items, with ItemValues linking Items to Column data
- **Foreign key constraints** with cascade delete to maintain data integrity
- **Direct SQL operations** through DatabaseManager class for complex queries and database initialization

### Backend Architecture  
- **Flask web framework** providing RESTful API endpoints for CRUD operations
- **Model-based architecture** with separate concerns for Lists, Columns, Items, and ItemValues
- **JSON serialization** for API responses with proper error handling
- **Column type system** supporting rating, status, playtime, date, comments, and custom fields

### Frontend Architecture
- **Responsive sidebar layout** with lists navigation and main content area
- **Modal-based forms** for adding items and columns with client-side validation  
- **Dynamic content rendering** based on selected list and column configurations
- **Persistent widgets panel** - toggleable right-side overlay for real-time analytics widgets
- **Auto-updating widget system** - widgets refresh automatically when underlying data changes
- **Multi-step wizard UI** for sub list creation with progressive disclosure
- **Visual indicators** for sublists including icons, banners, and disabled editing controls
- **CSS Grid and Flexbox** for modern, desktop-optimized layouts
- **Event-driven JavaScript** with class-based organization for maintainable code

### Security and Performance
- **Context isolation** in Electron for secure renderer process communication
- **Prevention of external navigation** and popup blocking for controlled user experience
- **Local-only operation** with no external API dependencies for privacy
- **Efficient database queries** with proper indexing and relationship management

## External Dependencies

### Core Runtime Dependencies
- **Electron 37.3.1**: Desktop application framework for cross-platform native app packaging
- **Flask**: Python web framework for local API server
- **Flask-SQLAlchemy**: Database ORM integration for Flask applications
- **SQLite3**: Embedded database engine (built into Python standard library)

### Development Dependencies
- **cross-env**: Cross-platform environment variable setting for npm scripts
- **Node.js ecosystem**: Package management and Electron build tooling

### Frontend Assets
- **System fonts**: Uses native OS font stack (-apple-system, BlinkMacSystemFont, Segoe UI)
- **CSS3 features**: Modern styling with gradients, transitions, and responsive design
- **No external CDNs**: All assets served locally for offline functionality

### Database Schema
- **lists table**: Stores user-created media lists with unique names and is_sublist flag
- **sublists table**: Stores sublist metadata including parent relationships, filter criteria, and included columns
- **columns table**: Defines customizable column types per list with JSON options storage
- **items table**: Contains individual media entries within lists
- **item_values table**: Links items to column data with flexible value storage

### Sub Lists Feature
- **Filtered views**: Create read-only filtered views of parent lists based on any column value
- **Auto-synchronization**: Sublists automatically update when parent list items are added, modified, or deleted
- **Multi-step wizard**: Intuitive 3-step wizard for selecting parent list, filter criteria, and columns to include
- **Visual indicators**: Sublists show with 📋 icon in sidebar and informational banner when viewing
- **Manual refresh**: Optional manual sync button for on-demand updates
- **Column selection**: Choose which columns from parent list to include in sublist view
- **Autocomplete filtering**: Smart suggestions for filter values based on existing data