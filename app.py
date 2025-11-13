import os
import shutil
import sqlite3
from flask import Flask, render_template, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import json

app = Flask(__name__)

# Database configuration

def resolve_data_directory():
    data_dir = os.environ.get('PILE_OF_FAME_DATA_DIR')
    if data_dir:
        absolute_dir = os.path.abspath(data_dir)
        os.makedirs(absolute_dir, exist_ok=True)
        return absolute_dir

    fallback_dir = os.getcwd()
    os.makedirs(fallback_dir, exist_ok=True)
    return fallback_dir


def migrate_legacy_database(target_dir, database_name='pile_of_fame.db'):
    legacy_path = os.path.join(os.getcwd(), database_name)
    destination = os.path.join(target_dir, database_name)

    if not os.path.exists(legacy_path):
        return destination

    if os.path.exists(destination):
        return destination

    try:
        shutil.move(legacy_path, destination)
        print(f"Moved existing database from {legacy_path} to {destination}")
    except Exception as err:
        print(f"Failed to migrate existing database: {err}")

    return destination


data_directory = resolve_data_directory()
database_path = migrate_legacy_database(data_directory)
app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{database_path}'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# Database Models
class List(db.Model):
    __tablename__ = 'lists'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False, unique=True)
    color_theme = db.Column(db.String(7), default='#3498db')  # Hex color code
    is_sublist = db.Column(db.Boolean, default=False)  # Flag for sublist identification
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    columns = db.relationship('Column', backref='list', lazy=True, cascade='all, delete-orphan')
    items = db.relationship('Item', backref='list', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'color_theme': self.color_theme or '#3498db',
            'is_sublist': self.is_sublist or False,
            'created_at': self.created_at.isoformat(),
            'item_count': len(self.items)
        }
    
    def __repr__(self):
        return f'<List {self.name}>'

class Column(db.Model):
    __tablename__ = 'columns'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    type = db.Column(db.String(50), nullable=False)  # rating, status, playtime, date, comments, custom
    options = db.Column(db.Text)  # JSON string for column-specific options
    list_id = db.Column(db.Integer, db.ForeignKey('lists.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    values = db.relationship('ItemValue', backref='column', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'type': self.type,
            'options': json.loads(self.options) if self.options else None
        }
    
    def __repr__(self):
        return f'<Column {self.name} ({self.type})>'

class Item(db.Model):
    __tablename__ = 'items'
    
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    list_id = db.Column(db.Integer, db.ForeignKey('lists.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    values = db.relationship('ItemValue', backref='item', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        values_dict = {}
        for value in self.values:
            values_dict[value.column.name] = value.value
        
        return {
            'id': self.id,
            'title': self.title,
            'created_at': self.created_at.isoformat(),
            'values': values_dict
        }
    
    def __repr__(self):
        return f'<Item {self.title}>'

class ItemValue(db.Model):
    __tablename__ = 'item_values'
    
    id = db.Column(db.Integer, primary_key=True)
    item_id = db.Column(db.Integer, db.ForeignKey('items.id'), nullable=False)
    column_id = db.Column(db.Integer, db.ForeignKey('columns.id'), nullable=False)
    value = db.Column(db.Text)  # Store all values as text, convert as needed
    
    # Unique constraint to prevent duplicate values for same item/column
    __table_args__ = (db.UniqueConstraint('item_id', 'column_id', name='_item_column_uc'),)
    
    def __repr__(self):
        return f'<ItemValue {self.value}>'

class SubList(db.Model):
    __tablename__ = 'sublists'
    
    id = db.Column(db.Integer, primary_key=True)
    child_list_id = db.Column(db.Integer, db.ForeignKey('lists.id'), nullable=False, unique=True)
    parent_list_id = db.Column(db.Integer, db.ForeignKey('lists.id'), nullable=False)
    filter_column_id = db.Column(db.Integer, db.ForeignKey('columns.id'), nullable=False)
    filter_value = db.Column(db.Text, nullable=False)  # The value to filter by
    include_column_ids = db.Column(db.Text, nullable=False)  # JSON array of column IDs to copy
    auto_update = db.Column(db.Boolean, default=True)  # Auto-sync when parent changes
    last_synced_at = db.Column(db.DateTime, default=datetime.utcnow)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        # Get the filter column name
        filter_column = Column.query.get(self.filter_column_id)
        filter_column_name = filter_column.name if filter_column else "Unknown"
        
        return {
            'id': self.id,
            'child_list_id': self.child_list_id,
            'parent_list_id': self.parent_list_id,
            'filter_column_id': self.filter_column_id,
            'filter_column_name': filter_column_name,
            'filter_value': self.filter_value,
            'include_column_ids': json.loads(self.include_column_ids) if self.include_column_ids else [],
            'auto_update': self.auto_update,
            'last_synced_at': self.last_synced_at.isoformat() if self.last_synced_at else None,
            'created_at': self.created_at.isoformat()
        }
    
    def __repr__(self):
        return f'<SubList child={self.child_list_id} parent={self.parent_list_id}>'

# Initialize database - replaced @app.before_first_request (removed in Flask 3.x)

@app.route('/')
def index():
    """Serve the main application page"""
    return render_template('index.html')

# Lists API
@app.route('/api/lists', methods=['GET'])
def get_lists():
    """Get all lists with their item counts"""
    try:
        lists = List.query.order_by(List.created_at.desc()).all()
        return jsonify([list_obj.to_dict() for list_obj in lists])
    except Exception as e:
        app.logger.error(f"Error getting lists: {str(e)}")
        return jsonify({'error': 'Failed to retrieve lists'}), 500

@app.route('/api/lists', methods=['POST'])
def create_list():
    """Create a new list"""
    try:
        data = request.get_json()
        if not data or not data.get('name'):
            return jsonify({'error': 'List name is required'}), 400
        
        name = data['name'].strip()
        if not name:
            return jsonify({'error': 'List name cannot be empty'}), 400
        
        # Check if list name already exists
        existing_list = List.query.filter_by(name=name).first()
        if existing_list:
            return jsonify({'error': 'List name already exists'}), 400
        
        # Get color theme from request, default to blue
        color_theme = data.get('color_theme', '#3498db')
        
        # Validate hex color format
        if not color_theme.startswith('#') or len(color_theme) != 7:
            color_theme = '#3498db'
        
        new_list = List(name=name, color_theme=color_theme)
        db.session.add(new_list)
        db.session.commit()
        
        return jsonify(new_list.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error creating list: {str(e)}")
        return jsonify({'error': 'Failed to create list'}), 500

@app.route('/api/lists/<int:list_id>', methods=['PUT'])
def update_list(list_id):
    """Update a list (currently supports color theme changes)"""
    try:
        list_obj = List.query.get_or_404(list_id)
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        # Update color theme if provided
        if 'color_theme' in data:
            color_theme = data['color_theme']
            # Validate hex color format
            if color_theme.startswith('#') and len(color_theme) == 7:
                list_obj.color_theme = color_theme
            else:
                return jsonify({'error': 'Invalid color format. Use hex format like #3498db'}), 400
        
        # Update name if provided
        if 'name' in data:
            name = data['name'].strip()
            if not name:
                return jsonify({'error': 'List name cannot be empty'}), 400
            
            # Check if new name already exists (excluding current list)
            existing_list = List.query.filter_by(name=name).filter(List.id != list_id).first()
            if existing_list:
                return jsonify({'error': 'List name already exists'}), 400
            
            list_obj.name = name
        
        db.session.commit()
        return jsonify(list_obj.to_dict())
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error updating list {list_id}: {str(e)}")
        return jsonify({'error': 'Failed to update list'}), 500

@app.route('/api/lists/<int:list_id>', methods=['DELETE'])
def delete_list(list_id):
    """Delete a list and all its associated data"""
    try:
        list_obj = List.query.get_or_404(list_id)
        db.session.delete(list_obj)
        db.session.commit()
        return jsonify({'message': 'List deleted successfully'})
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error deleting list {list_id}: {str(e)}")
        return jsonify({'error': 'Failed to delete list'}), 500

@app.route('/api/lists/<int:list_id>/copy', methods=['POST'])
def copy_list(list_id):
    """Copy a list with all its columns and items. If copying a sublist, it becomes a regular list."""
    try:
        data = request.get_json()
        new_name = data.get('new_name', '').strip()
        
        if not new_name:
            return jsonify({'error': 'New list name is required'}), 400
        
        # Check if new name already exists
        existing_list = List.query.filter_by(name=new_name).first()
        if existing_list:
            return jsonify({'error': 'A list with this name already exists'}), 400
        
        # Get the source list
        source_list = List.query.get_or_404(list_id)
        
        # Create new list (always as a regular list, not a sublist)
        new_list = List(
            name=new_name,
            color_theme=source_list.color_theme,
            is_sublist=False  # Always create as regular list, even if source was sublist
        )
        db.session.add(new_list)
        db.session.flush()  # Get the new list ID
        
        # Copy all columns
        source_columns = Column.query.filter_by(list_id=list_id).order_by(Column.created_at).all()
        column_mapping = {}  # Map old column IDs to new column IDs
        
        for source_col in source_columns:
            new_col = Column(
                list_id=new_list.id,
                name=source_col.name,
                type=source_col.type,
                options=source_col.options
            )
            db.session.add(new_col)
            db.session.flush()
            column_mapping[source_col.id] = new_col.id
        
        # Copy all items and their values
        source_items = Item.query.filter_by(list_id=list_id).order_by(Item.created_at).all()
        
        for source_item in source_items:
            new_item = Item(
                list_id=new_list.id,
                title=source_item.title
            )
            db.session.add(new_item)
            db.session.flush()
            
            # Copy item values
            source_values = ItemValue.query.filter_by(item_id=source_item.id).all()
            for source_value in source_values:
                if source_value.column_id in column_mapping:
                    new_value = ItemValue(
                        item_id=new_item.id,
                        column_id=column_mapping[source_value.column_id],
                        value=source_value.value
                    )
                    db.session.add(new_value)
        
        db.session.commit()
        return jsonify(new_list.to_dict()), 201
        
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error copying list {list_id}: {str(e)}")
        return jsonify({'error': 'Failed to copy list'}), 500

# Columns API
@app.route('/api/lists/<int:list_id>/columns', methods=['GET'])
def get_columns(list_id):
    """Get all columns for a specific list"""
    try:
        # Verify list exists
        List.query.get_or_404(list_id)
        
        columns = Column.query.filter_by(list_id=list_id).order_by(Column.created_at).all()
        return jsonify([col.to_dict() for col in columns])
    except Exception as e:
        app.logger.error(f"Error getting columns for list {list_id}: {str(e)}")
        return jsonify({'error': 'Failed to retrieve columns'}), 500

@app.route('/api/lists/<int:list_id>/columns', methods=['POST'])
def create_column(list_id):
    """Create a new column for a list"""
    try:
        data = request.get_json()
        if not data or not data.get('name') or not data.get('type'):
            return jsonify({'error': 'Column name and type are required'}), 400
        
        # Validate list exists
        List.query.get_or_404(list_id)
        
        name = data['name'].strip()
        column_type = data['type'].strip()
        
        if not name:
            return jsonify({'error': 'Column name cannot be empty'}), 400
        
        # Check if column name already exists in this list
        existing_column = Column.query.filter_by(list_id=list_id, name=name).first()
        if existing_column:
            return jsonify({'error': 'Column name already exists in this list'}), 400
        
        # Validate column type
        valid_types = ['rating', 'status', 'playtime', 'date', 'comments', 'assigned_to', 'custom']
        if column_type not in valid_types:
            return jsonify({'error': f'Invalid column type. Must be one of: {", ".join(valid_types)}'}), 400
        
        new_column = Column(
            name=name,
            type=column_type,
            list_id=list_id,
            options=json.dumps(data.get('options')) if data.get('options') else None
        )
        db.session.add(new_column)
        db.session.commit()
        
        return jsonify(new_column.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error creating column for list {list_id}: {str(e)}")
        return jsonify({'error': 'Failed to create column'}), 500

@app.route('/api/columns/<int:column_id>', methods=['DELETE'])
def delete_column(column_id):
    """Delete a column and all its associated values"""
    try:
        column = Column.query.get_or_404(column_id)
        db.session.delete(column)
        db.session.commit()
        return jsonify({'message': 'Column deleted successfully'})
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error deleting column {column_id}: {str(e)}")
        return jsonify({'error': 'Failed to delete column'}), 500

# Items API
@app.route('/api/lists/<int:list_id>/items', methods=['GET'])
def get_items(list_id):
    """Get all items for a specific list with their values"""
    try:
        # Verify list exists
        List.query.get_or_404(list_id)
        
        items = Item.query.filter_by(list_id=list_id).order_by(Item.created_at.desc()).all()
        return jsonify([item.to_dict() for item in items])
    except Exception as e:
        app.logger.error(f"Error getting items for list {list_id}: {str(e)}")
        return jsonify({'error': 'Failed to retrieve items'}), 500

@app.route('/api/lists/<int:list_id>/items', methods=['POST'])
def create_item(list_id):
    """Create a new item in a list"""
    try:
        data = request.get_json()
        if not data or not data.get('title'):
            return jsonify({'error': 'Item title is required'}), 400
        
        # Validate list exists
        List.query.get_or_404(list_id)
        
        title = data['title'].strip()
        if not title:
            return jsonify({'error': 'Item title cannot be empty'}), 400
        
        new_item = Item(title=title, list_id=list_id)
        db.session.add(new_item)
        db.session.flush()  # To get the item ID
        
        # Add values for columns if provided
        if 'values' in data and data['values']:
            columns = Column.query.filter_by(list_id=list_id).all()
            column_map = {col.name: col for col in columns}
            
            for column_name, value in data['values'].items():
                if column_name in column_map and value is not None and str(value).strip():
                    item_value = ItemValue(
                        item_id=new_item.id,
                        column_id=column_map[column_name].id,
                        value=str(value).strip()
                    )
                    db.session.add(item_value)
        
        db.session.commit()
        
        # Trigger sublist sync if this list is a parent to any sublists
        sync_all_sublists_for_parent(list_id)
        db.session.commit()
        
        return jsonify(new_item.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error creating item for list {list_id}: {str(e)}")
        return jsonify({'error': 'Failed to create item'}), 500

@app.route('/api/items/<int:item_id>', methods=['PUT'])
def update_item(item_id):
    """Update an item's title and/or values"""
    try:
        data = request.get_json()
        item = Item.query.get_or_404(item_id)
        
        if 'title' in data:
            title = data['title'].strip()
            if not title:
                return jsonify({'error': 'Item title cannot be empty'}), 400
            item.title = title
        
        if 'values' in data:
            # Get all columns for this list
            columns = Column.query.filter_by(list_id=item.list_id).all()
            column_map = {col.name: col for col in columns}
            
            # Remove existing values for this item
            ItemValue.query.filter_by(item_id=item.id).delete()
            
            # Add new values
            for column_name, value in data['values'].items():
                if column_name in column_map and value is not None and str(value).strip():
                    item_value = ItemValue(
                        item_id=item.id,
                        column_id=column_map[column_name].id,
                        value=str(value).strip()
                    )
                    db.session.add(item_value)
        
        db.session.commit()
        
        # Trigger sublist sync if this list is a parent to any sublists
        sync_all_sublists_for_parent(item.list_id)
        db.session.commit()
        
        return jsonify(item.to_dict())
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error updating item {item_id}: {str(e)}")
        return jsonify({'error': 'Failed to update item'}), 500

@app.route('/api/items/<int:item_id>', methods=['DELETE'])
def delete_item(item_id):
    """Delete an item and all its values"""
    try:
        item = Item.query.get_or_404(item_id)
        list_id = item.list_id  # Store before deletion
        db.session.delete(item)
        db.session.commit()
        
        # Trigger sublist sync if this list is a parent to any sublists
        sync_all_sublists_for_parent(list_id)
        db.session.commit()
        
        return jsonify({'message': 'Item deleted successfully'})
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error deleting item {item_id}: {str(e)}")
        return jsonify({'error': 'Failed to delete item'}), 500

@app.route('/api/items/<int:item_id>/move', methods=['POST'])
def move_item(item_id):
    """Move an item to a different list"""
    try:
        data = request.get_json()
        if not data or 'list_id' not in data:
            return jsonify({'error': 'Target list ID is required'}), 400
        
        item = Item.query.get_or_404(item_id)
        target_list = List.query.get_or_404(data['list_id'])
        
        # Update item's list
        item.list_id = target_list.id
        
        # Remove all item values (columns might be different in target list)
        ItemValue.query.filter_by(item_id=item.id).delete()
        
        db.session.commit()
        return jsonify({'message': 'Item moved successfully'})
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error moving item {item_id}: {str(e)}")
        return jsonify({'error': 'Failed to move item'}), 500

# SubLists API
def sync_sublist(sublist):
    """Synchronize a sublist with its parent list based on filter criteria"""
    try:
        # Rollback any pending transaction to start fresh
        db.session.rollback()
        
        # Get parent list and filter column
        parent_list = List.query.get(sublist.parent_list_id)
        filter_column = Column.query.get(sublist.filter_column_id)
        child_list = List.query.get(sublist.child_list_id)
        
        if not parent_list or not filter_column or not child_list:
            return False
        
        # Get all items from parent list that match the filter
        matching_items = []
        
        # Check if this is a date range filter (format: "START:END" or "NONE:END" or "START:NONE")
        is_date_range = ':' in sublist.filter_value and filter_column.type == 'date'
        
        if is_date_range:
            # Parse date range
            parts = sublist.filter_value.split(':')
            date_start = None if parts[0] == 'NONE' else parts[0]
            date_end = None if parts[1] == 'NONE' else parts[1]
            
            for item in parent_list.items:
                for value in item.values:
                    if value.column_id == filter_column.id and value.value:
                        item_date = value.value
                        # Check if item date falls within the range
                        if date_start and item_date < date_start:
                            continue
                        if date_end and item_date > date_end:
                            continue
                        # If we reach here, the date is in range
                        matching_items.append(item)
                        break
        else:
            # Regular exact match filtering
            for item in parent_list.items:
                for value in item.values:
                    if value.column_id == filter_column.id and value.value == sublist.filter_value:
                        matching_items.append(item)
                        break
        
        # Get columns to include
        include_column_ids = json.loads(sublist.include_column_ids)
        
        # Clear existing items and values in child list
        # Delete item_values first (foreign key constraint)
        db.session.execute(
            db.text("DELETE FROM item_values WHERE item_id IN (SELECT id FROM items WHERE list_id = :list_id)"),
            {"list_id": child_list.id}
        )
        # Then delete items
        db.session.execute(
            db.text("DELETE FROM items WHERE list_id = :list_id"),
            {"list_id": child_list.id}
        )
        db.session.flush()  # Ensure deletes are processed before inserts
        
        # Create new items in child list
        for parent_item in matching_items:
            new_item = Item(
                title=parent_item.title,
                list_id=child_list.id
            )
            db.session.add(new_item)
            db.session.flush()  # Get new_item.id
            
            # Copy values for included columns
            for parent_value in parent_item.values:
                if parent_value.column_id in include_column_ids:
                    # Find corresponding column in child list by name
                    parent_col = Column.query.get(parent_value.column_id)
                    child_col = Column.query.filter_by(
                        list_id=child_list.id,
                        name=parent_col.name
                    ).first()
                    
                    if child_col:
                        new_value = ItemValue(
                            item_id=new_item.id,
                            column_id=child_col.id,
                            value=parent_value.value
                        )
                        db.session.add(new_value)
        
        sublist.last_synced_at = datetime.utcnow()
        return True
    except Exception as e:
        app.logger.error(f"Error syncing sublist {sublist.id}: {str(e)}")
        return False

def sync_all_sublists_for_parent(parent_list_id):
    """Sync all sublists that have this parent list and auto_update enabled"""
    sublists = SubList.query.filter_by(parent_list_id=parent_list_id, auto_update=True).all()
    for sublist in sublists:
        sync_sublist(sublist)

@app.route('/api/sublists', methods=['POST'])
def create_sublist():
    """Create a new sublist"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['name', 'parent_list_id', 'filter_column_id', 'filter_value', 'include_column_ids']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'{field} is required'}), 400
        
        # Verify parent list and filter column exist
        parent_list = List.query.get_or_404(data['parent_list_id'])
        filter_column = Column.query.get_or_404(data['filter_column_id'])
        
        # Verify filter column belongs to parent list
        if filter_column.list_id != parent_list.id:
            return jsonify({'error': 'Filter column must belong to parent list'}), 400
        
        # Create child list
        child_list = List(
            name=data['name'].strip(),
            color_theme=data.get('color_theme', parent_list.color_theme),
            is_sublist=True
        )
        db.session.add(child_list)
        db.session.flush()  # Get child_list.id
        
        # Create columns in child list based on included columns
        include_column_ids = data['include_column_ids']
        for col_id in include_column_ids:
            parent_col = Column.query.get(col_id)
            if parent_col and parent_col.list_id == parent_list.id:
                new_col = Column(
                    name=parent_col.name,
                    type=parent_col.type,
                    options=parent_col.options,
                    list_id=child_list.id
                )
                db.session.add(new_col)
        
        # Create sublist metadata
        sublist = SubList(
            child_list_id=child_list.id,
            parent_list_id=parent_list.id,
            filter_column_id=filter_column.id,
            filter_value=data['filter_value'],
            include_column_ids=json.dumps(include_column_ids),
            auto_update=data.get('auto_update', True)
        )
        db.session.add(sublist)
        db.session.commit()
        
        # Sync the sublist immediately
        sync_sublist(sublist)
        db.session.commit()
        
        return jsonify(child_list.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error creating sublist: {str(e)}")
        return jsonify({'error': 'Failed to create sublist'}), 500

@app.route('/api/sublists/<int:list_id>', methods=['GET'])
def get_sublist_info(list_id):
    """Get sublist metadata for a given list"""
    try:
        sublist = SubList.query.filter_by(child_list_id=list_id).first()
        if not sublist:
            return jsonify({'error': 'Not a sublist'}), 404
        
        # Get parent list info
        parent_list = List.query.get(sublist.parent_list_id)
        filter_column = Column.query.get(sublist.filter_column_id)
        
        result = sublist.to_dict()
        result['parent_list_name'] = parent_list.name if parent_list else None
        result['filter_column_name'] = filter_column.name if filter_column else None
        
        return jsonify(result)
    except Exception as e:
        app.logger.error(f"Error getting sublist info for list {list_id}: {str(e)}")
        return jsonify({'error': 'Failed to get sublist info'}), 500

@app.route('/api/sublists/<int:list_id>/sync', methods=['POST'])
def manual_sync_sublist(list_id):
    """Manually trigger a sublist sync"""
    try:
        sublist = SubList.query.filter_by(child_list_id=list_id).first_or_404()
        
        if sync_sublist(sublist):
            db.session.commit()
            return jsonify({'message': 'Sublist synced successfully', 'last_synced_at': sublist.last_synced_at.isoformat()})
        else:
            return jsonify({'error': 'Failed to sync sublist'}), 500
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error syncing sublist for list {list_id}: {str(e)}")
        return jsonify({'error': 'Failed to sync sublist'}), 500

@app.route('/api/lists/<int:list_id>/filter-values/<int:column_id>', methods=['GET'])
def get_column_filter_values(list_id, column_id):
    """Get distinct values for a column in a list (for filter suggestions)"""
    try:
        # Verify list and column exist
        list_obj = List.query.get_or_404(list_id)
        column = Column.query.get_or_404(column_id)
        
        if column.list_id != list_id:
            return jsonify({'error': 'Column does not belong to this list'}), 400
        
        # Get all distinct values for this column
        values = set()
        for item in list_obj.items:
            for item_value in item.values:
                if item_value.column_id == column_id and item_value.value:
                    values.add(item_value.value.strip())
        
        return jsonify(sorted(list(values)))
    except Exception as e:
        app.logger.error(f"Error getting filter values: {str(e)}")
        return jsonify({'error': 'Failed to get filter values'}), 500

# Error handlers
@app.errorhandler(404)
def not_found(error):
    if request.path.startswith('/api/'):
        return jsonify({'error': 'Resource not found'}), 404
    return render_template('index.html')  # Serve main app for any non-API 404s

@app.errorhandler(500)
def internal_error(error):
    db.session.rollback()
    app.logger.error(f"Internal server error: {str(error)}")
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    # Ensure database is created
    with app.app_context():
        db.create_all()
        print("Database initialized successfully")
    
    print("Starting Pile of Fame server...")
    print("Application will be available at http://localhost:5000")
    app.run(host='0.0.0.0', port=5000, debug=False)
