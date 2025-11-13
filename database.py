import sqlite3
import os
import shutil
from datetime import datetime
import json


def resolve_database_path(database_name='pile_of_fame.db'):
    data_dir = os.environ.get('PILE_OF_FAME_DATA_DIR')
    if data_dir:
        absolute_dir = os.path.abspath(data_dir)
        os.makedirs(absolute_dir, exist_ok=True)
        migrate_legacy_database(absolute_dir, database_name)
        return os.path.join(absolute_dir, database_name)

    fallback_dir = os.getcwd()
    os.makedirs(fallback_dir, exist_ok=True)
    return os.path.join(fallback_dir, database_name)


def migrate_legacy_database(target_dir, database_name):
    legacy_path = os.path.join(os.getcwd(), database_name)
    destination = os.path.join(target_dir, database_name)

    if not os.path.exists(legacy_path):
        return

    if os.path.exists(destination):
        return

    try:
        shutil.move(legacy_path, destination)
        print(f"Migrated database from {legacy_path} to {destination}")
    except Exception as err:
        print(f"Failed to migrate database: {err}")

class DatabaseManager:
    """
    Database manager for Pile of Fame application.
    Handles direct SQLite operations and database initialization.
    """
    
    def __init__(self, db_path=None):
        self.db_path = db_path or resolve_database_path()
        self.init_database()
    
    def init_database(self):
        """Initialize the database with required tables and indexes"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Enable foreign key support
        cursor.execute('PRAGMA foreign_keys = ON')
        
        # Create tables if they don't exist
        cursor.executescript('''
            CREATE TABLE IF NOT EXISTS lists (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            CREATE TABLE IF NOT EXISTS columns (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                type TEXT NOT NULL CHECK (type IN ('rating', 'status', 'playtime', 'date', 'comments', 'custom')),
                options TEXT,
                list_id INTEGER NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (list_id) REFERENCES lists (id) ON DELETE CASCADE,
                UNIQUE(list_id, name)
            );
            
            CREATE TABLE IF NOT EXISTS items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                list_id INTEGER NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (list_id) REFERENCES lists (id) ON DELETE CASCADE
            );
            
            CREATE TABLE IF NOT EXISTS item_values (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                item_id INTEGER NOT NULL,
                column_id INTEGER NOT NULL,
                value TEXT,
                FOREIGN KEY (item_id) REFERENCES items (id) ON DELETE CASCADE,
                FOREIGN KEY (column_id) REFERENCES columns (id) ON DELETE CASCADE,
                UNIQUE(item_id, column_id)
            );
            
            CREATE INDEX IF NOT EXISTS idx_items_list_id ON items(list_id);
            CREATE INDEX IF NOT EXISTS idx_columns_list_id ON columns(list_id);
            CREATE INDEX IF NOT EXISTS idx_item_values_item_id ON item_values(item_id);
            CREATE INDEX IF NOT EXISTS idx_item_values_column_id ON item_values(column_id);
        ''')
        
        conn.commit()
        conn.close()
        print(f"Database initialized at {self.db_path}")
    
    def get_connection(self):
        """Get a database connection with foreign keys enabled"""
        conn = sqlite3.connect(self.db_path)
        conn.execute('PRAGMA foreign_keys = ON')
        return conn
    
    def execute_query(self, query, params=None):
        """Execute a query and return results"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        try:
            if params:
                cursor.execute(query, params)
            else:
                cursor.execute(query)
            
            if query.strip().upper().startswith(('SELECT', 'PRAGMA')):
                results = cursor.fetchall()
                return results
            else:
                conn.commit()
                return cursor.rowcount
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            conn.close()
    
    def backup_database(self, backup_path=None):
        """Create a backup of the database"""
        if backup_path is None:
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            backup_path = f"pile_of_fame_backup_{timestamp}.db"
        
        try:
            source = sqlite3.connect(self.db_path)
            backup = sqlite3.connect(backup_path)
            source.backup(backup)
            backup.close()
            source.close()
            print(f"Database backed up to {backup_path}")
            return backup_path
        except Exception as e:
            print(f"Backup failed: {str(e)}")
            return None
    
    def get_database_stats(self):
        """Get statistics about the database"""
        try:
            conn = self.get_connection()
            cursor = conn.cursor()
            
            stats = {}
            
            # Count tables and their records
            tables = ['lists', 'columns', 'items', 'item_values']
            for table in tables:
                cursor.execute(f"SELECT COUNT(*) FROM {table}")
                count = cursor.fetchone()[0]
                stats[table] = count
            
            # Get database size
            cursor.execute("PRAGMA page_count")
            page_count = cursor.fetchone()[0]
            cursor.execute("PRAGMA page_size")
            page_size = cursor.fetchone()[0]
            stats['database_size_bytes'] = page_count * page_size
            
            conn.close()
            return stats
        except Exception as e:
            print(f"Failed to get database stats: {str(e)}")
            return {}
    
    def verify_integrity(self):
        """Verify database integrity"""
        try:
            result = self.execute_query("PRAGMA integrity_check")
            return result[0][0] == 'ok' if result else False
        except Exception as e:
            print(f"Integrity check failed: {str(e)}")
            return False
    
    def optimize_database(self):
        """Optimize database by running VACUUM and ANALYZE"""
        try:
            conn = self.get_connection()
            cursor = conn.cursor()
            
            cursor.execute("VACUUM")
            cursor.execute("ANALYZE")
            
            conn.commit()
            conn.close()
            print("Database optimized successfully")
            return True
        except Exception as e:
            print(f"Database optimization failed: {str(e)}")
            return False

if __name__ == '__main__':
    # Test database initialization
    db_manager = DatabaseManager()
    stats = db_manager.get_database_stats()
    print("Database statistics:", stats)
    
    integrity_ok = db_manager.verify_integrity()
    print(f"Database integrity: {'OK' if integrity_ok else 'FAILED'}")
