"""
Database models for Pile of Fame application.

This file contains the SQLAlchemy model definitions that are used by the Flask application.
The models define the structure and relationships of the database tables.
"""

from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import json

# This would normally be imported from app.py, but to avoid circular imports
# we keep the models in app.py directly. This file serves as documentation
# and can be used for future refactoring.

"""
Model Structure:

List:
- id: Primary key
- name: Unique list name
- created_at: Timestamp of creation
- Relationships: columns (one-to-many), items (one-to-many)

Column:
- id: Primary key  
- name: Column name (unique within a list)
- type: Column type (rating, status, playtime, date, comments, custom)
- options: JSON string for column-specific configuration
- list_id: Foreign key to List
- created_at: Timestamp of creation
- Relationships: values (one-to-many)

Item:
- id: Primary key
- title: Item title/name
- list_id: Foreign key to List
- created_at: Timestamp of creation
- Relationships: values (one-to-many)

ItemValue:
- id: Primary key
- item_id: Foreign key to Item
- column_id: Foreign key to Column
- value: Text value (stored as string, converted as needed)
- Unique constraint: (item_id, column_id)

Relationships:
- List -> Columns (one-to-many, cascade delete)
- List -> Items (one-to-many, cascade delete)
- Column -> ItemValues (one-to-many, cascade delete)
- Item -> ItemValues (one-to-many, cascade delete)
"""

# Column types and their descriptions
COLUMN_TYPES = {
    'rating': {
        'name': 'Rating',
        'description': 'Star rating (1-5 stars)',
        'icon': '⭐',
        'input_type': 'stars'
    },
    'status': {
        'name': 'Status',
        'description': 'Progress status (Not Started, In Progress, etc.)',
        'icon': '📋',
        'input_type': 'dropdown',
        'options': ['Not Started', 'In Progress', 'Completed', 'On Hold', 'Dropped']
    },
    'playtime': {
        'name': 'Playtime',
        'description': 'Time spent (e.g., "25 hours")',
        'icon': '⏱️',
        'input_type': 'text'
    },
    'date': {
        'name': 'Date Completed',
        'description': 'Date when item was completed',
        'icon': '📅',
        'input_type': 'date'
    },
    'comments': {
        'name': 'Comments',
        'description': 'Personal notes and comments',
        'icon': '💬',
        'input_type': 'textarea'
    },
    'custom': {
        'name': 'Custom',
        'description': 'Custom text field',
        'icon': '✏️',
        'input_type': 'text'
    }
}

def get_column_type_info(column_type):
    """Get information about a column type"""
    return COLUMN_TYPES.get(column_type, COLUMN_TYPES['custom'])

def validate_column_type(column_type):
    """Validate if a column type is supported"""
    return column_type in COLUMN_TYPES

def get_available_column_types():
    """Get list of all available column types"""
    return list(COLUMN_TYPES.keys())
