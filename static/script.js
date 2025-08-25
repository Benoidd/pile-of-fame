class PileOfFameApp {
    constructor() {
        this.currentList = null;
        this.lists = [];
        this.columns = [];
        this.items = [];
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.loadLists();
    }

    setupEventListeners() {
        // New list form
        document.getElementById('newListForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createList();
        });

        // Modal controls
        document.getElementById('addItemBtn').addEventListener('click', () => {
            this.showAddItemModal();
        });

        document.getElementById('addColumnBtn').addEventListener('click', () => {
            this.showAddColumnModal();
        });

        // Modal close buttons
        document.querySelectorAll('.close').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.closeModal(e.target.closest('.modal'));
            });
        });

        // Modal form submissions
        document.getElementById('itemForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addItem();
        });

        document.getElementById('columnForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addColumn();
        });

        // Column type selection
        document.querySelectorAll('.column-type-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.selectColumnType(e.target);
            });
        });

        // Click outside modal to close
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal(modal);
                }
            });
        });
    }

    async loadLists() {
        try {
            const response = await fetch('/api/lists');
            if (!response.ok) throw new Error('Failed to load lists');
            
            this.lists = await response.json();
            this.renderLists();
            
            if (this.lists.length > 0) {
                this.selectList(this.lists[0].id);
            } else {
                this.showEmptyState();
            }
        } catch (error) {
            this.showError('Failed to load lists: ' + error.message);
        }
    }

    renderLists() {
        const container = document.getElementById('listsContainer');
        
        if (this.lists.length === 0) {
            container.innerHTML = '<p style="opacity: 0.7; font-style: italic;">No lists yet. Create your first list!</p>';
            return;
        }

        container.innerHTML = this.lists.map(list => `
            <div class="list-item ${this.currentList?.id === list.id ? 'active' : ''}" 
                 onclick="app.selectList(${list.id})">
                <div>
                    <div class="list-name">${this.escapeHtml(list.name)}</div>
                    <div class="item-count">${list.item_count} items</div>
                </div>
                <button class="delete-list-btn" onclick="event.stopPropagation(); app.deleteList(${list.id})" title="Delete list">
                    ×
                </button>
            </div>
        `).join('');
    }

    async createList() {
        const input = document.getElementById('newListInput');
        const name = input.value.trim();
        
        if (!name) {
            this.showError('Please enter a list name');
            return;
        }

        try {
            const response = await fetch('/api/lists', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to create list');
            }

            const newList = await response.json();
            this.lists.push(newList);
            this.renderLists();
            this.selectList(newList.id);
            input.value = '';
            this.showSuccess('List created successfully!');
        } catch (error) {
            this.showError('Failed to create list: ' + error.message);
        }
    }

    async deleteList(listId) {
        if (!confirm('Are you sure you want to delete this list? This action cannot be undone.')) {
            return;
        }

        try {
            const response = await fetch(`/api/lists/${listId}`, {
                method: 'DELETE'
            });

            if (!response.ok) throw new Error('Failed to delete list');

            this.lists = this.lists.filter(list => list.id !== listId);
            this.renderLists();
            
            if (this.currentList?.id === listId) {
                this.currentList = null;
                if (this.lists.length > 0) {
                    this.selectList(this.lists[0].id);
                } else {
                    this.showEmptyState();
                }
            }
            
            this.showSuccess('List deleted successfully!');
        } catch (error) {
            this.showError('Failed to delete list: ' + error.message);
        }
    }

    async selectList(listId) {
        this.currentList = this.lists.find(list => list.id === listId);
        this.renderLists();
        
        if (this.currentList) {
            document.getElementById('currentListName').textContent = this.currentList.name;
            await this.loadColumns();
            await this.loadItems();
            this.showMainContent();
        }
    }

    async loadColumns() {
        try {
            const response = await fetch(`/api/lists/${this.currentList.id}/columns`);
            if (!response.ok) throw new Error('Failed to load columns');
            
            this.columns = await response.json();
        } catch (error) {
            this.showError('Failed to load columns: ' + error.message);
        }
    }

    async loadItems() {
        try {
            const response = await fetch(`/api/lists/${this.currentList.id}/items`);
            if (!response.ok) throw new Error('Failed to load items');
            
            this.items = await response.json();
            this.renderItemsTable();
        } catch (error) {
            this.showError('Failed to load items: ' + error.message);
        }
    }

    renderItemsTable() {
        const container = document.getElementById('itemsTableContainer');
        
        if (this.items.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No items in this list</h3>
                    <p>Add your first item to get started!</p>
                    <button class="btn btn-primary" onclick="app.showAddItemModal()">Add Item</button>
                </div>
            `;
            return;
        }

        const headers = ['Title', ...this.columns.map(col => col.name), 'Actions'];
        
        const tableHTML = `
            <table class="items-table">
                <thead>
                    <tr>
                        ${headers.map(header => {
                            if (header === 'Title' || header === 'Actions') {
                                return `<th>${header}</th>`;
                            }
                            const column = this.columns.find(col => col.name === header);
                            return `
                                <th>
                                    <div class="column-header">
                                        <span>${this.escapeHtml(header)}</span>
                                        <button class="delete-column-btn" onclick="app.deleteColumn(${column.id})" title="Delete column">×</button>
                                    </div>
                                </th>
                            `;
                        }).join('')}
                    </tr>
                </thead>
                <tbody>
                    ${this.items.map(item => `
                        <tr>
                            <td>${this.escapeHtml(item.title)}</td>
                            ${this.columns.map(column => `
                                <td>${this.renderCellValue(item, column)}</td>
                            `).join('')}
                            <td>
                                <div class="action-buttons">
                                    ${this.lists.length > 1 ? `
                                        <select class="move-select" onchange="app.moveItem(${item.id}, this.value)">
                                            <option value="">Move to...</option>
                                            ${this.lists.filter(list => list.id !== this.currentList.id).map(list => 
                                                `<option value="${list.id}">${this.escapeHtml(list.name)}</option>`
                                            ).join('')}
                                        </select>
                                    ` : ''}
                                    <button class="btn btn-danger btn-sm" onclick="app.deleteItem(${item.id})">Delete</button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        
        container.innerHTML = tableHTML;
    }

    renderCellValue(item, column) {
        const value = item.values[column.name] || '';
        
        switch (column.type) {
            case 'rating':
                return this.renderRating(value, item.id, column.id);
            case 'status':
                return this.renderStatus(value, item.id, column.id);
            case 'date':
                return this.renderDate(value, item.id, column.id);
            case 'playtime':
                return this.renderPlaytime(value, item.id, column.id);
            case 'comments':
                return this.renderComments(value, item.id, column.id);
            default:
                return this.renderCustom(value, item.id, column.id);
        }
    }

    renderRating(value, itemId, columnId) {
        const rating = parseInt(value) || 0;
        const stars = [];
        
        for (let i = 1; i <= 5; i++) {
            stars.push(`
                <span class="star ${i <= rating ? 'filled' : ''}" 
                      onclick="app.updateItemValue(${itemId}, ${columnId}, ${i})">★</span>
            `);
        }
        
        return `<div class="rating-stars">${stars.join('')}</div>`;
    }

    renderStatus(value, itemId, columnId) {
        const statuses = ['Not Started', 'In Progress', 'Completed', 'On Hold', 'Dropped'];
        return `
            <select class="status-select" onchange="app.updateItemValue(${itemId}, ${columnId}, this.value)">
                <option value="">Select status...</option>
                ${statuses.map(status => 
                    `<option value="${status}" ${value === status ? 'selected' : ''}>${status}</option>`
                ).join('')}
            </select>
        `;
    }

    renderDate(value, itemId, columnId) {
        return `
            <input type="date" class="date-input" value="${value || ''}" 
                   onchange="app.updateItemValue(${itemId}, ${columnId}, this.value)">
        `;
    }

    renderPlaytime(value, itemId, columnId) {
        return `
            <input type="text" placeholder="e.g., 25 hours" value="${this.escapeHtml(value)}" 
                   onchange="app.updateItemValue(${itemId}, ${columnId}, this.value)"
                   style="width: 120px; padding: 4px 8px; border: 1px solid #ddd; border-radius: 4px;">
        `;
    }

    renderComments(value, itemId, columnId) {
        return `
            <textarea class="comments-textarea" placeholder="Add your comments..." 
                      onchange="app.updateItemValue(${itemId}, ${columnId}, this.value)">${this.escapeHtml(value)}</textarea>
        `;
    }

    renderCustom(value, itemId, columnId) {
        return `
            <input type="text" value="${this.escapeHtml(value)}" 
                   onchange="app.updateItemValue(${itemId}, ${columnId}, this.value)"
                   style="width: 100%; padding: 4px 8px; border: 1px solid #ddd; border-radius: 4px;">
        `;
    }

    async updateItemValue(itemId, columnId, value) {
        try {
            const column = this.columns.find(col => col.id === columnId);
            const item = this.items.find(item => item.id === itemId);
            
            if (!item || !column) return;
            
            // Update local state
            item.values[column.name] = value;
            
            // Update on server
            const response = await fetch(`/api/items/${itemId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    values: item.values
                })
            });

            if (!response.ok) throw new Error('Failed to update item');
            
        } catch (error) {
            this.showError('Failed to update item: ' + error.message);
            // Reload to restore correct state
            await this.loadItems();
        }
    }

    showAddItemModal() {
        if (!this.currentList) {
            this.showError('Please select a list first');
            return;
        }
        
        // Reset form
        document.getElementById('itemTitle').value = '';
        this.showModal('addItemModal');
    }

    showAddColumnModal() {
        if (!this.currentList) {
            this.showError('Please select a list first');
            return;
        }
        
        // Reset form
        document.getElementById('columnName').value = '';
        document.getElementById('customColumnName').value = '';
        document.querySelectorAll('.column-type-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
        this.showModal('addColumnModal');
    }

    selectColumnType(button) {
        document.querySelectorAll('.column-type-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
        button.classList.add('selected');
        
        const customNameInput = document.getElementById('customColumnName');
        if (button.dataset.type === 'custom') {
            customNameInput.style.display = 'block';
            customNameInput.required = true;
        } else {
            customNameInput.style.display = 'none';
            customNameInput.required = false;
        }
    }

    async addItem() {
        const title = document.getElementById('itemTitle').value.trim();
        
        if (!title) {
            this.showError('Please enter an item title');
            return;
        }

        try {
            const response = await fetch(`/api/lists/${this.currentList.id}/items`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ title })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to add item');
            }

            await this.loadItems();
            this.closeModal(document.getElementById('addItemModal'));
            this.showSuccess('Item added successfully!');
        } catch (error) {
            this.showError('Failed to add item: ' + error.message);
        }
    }

    async addColumn() {
        const selectedType = document.querySelector('.column-type-btn.selected');
        
        if (!selectedType) {
            this.showError('Please select a column type');
            return;
        }

        const type = selectedType.dataset.type;
        let name;
        
        if (type === 'custom') {
            name = document.getElementById('customColumnName').value.trim();
            if (!name) {
                this.showError('Please enter a custom column name');
                return;
            }
        } else {
            name = selectedType.textContent.trim();
        }

        try {
            const response = await fetch(`/api/lists/${this.currentList.id}/columns`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name, type })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to add column');
            }

            await this.loadColumns();
            await this.loadItems();
            this.closeModal(document.getElementById('addColumnModal'));
            this.showSuccess('Column added successfully!');
        } catch (error) {
            this.showError('Failed to add column: ' + error.message);
        }
    }

    async deleteColumn(columnId) {
        if (!confirm('Are you sure you want to delete this column? All data in this column will be lost.')) {
            return;
        }

        try {
            const response = await fetch(`/api/columns/${columnId}`, {
                method: 'DELETE'
            });

            if (!response.ok) throw new Error('Failed to delete column');

            await this.loadColumns();
            await this.loadItems();
            this.showSuccess('Column deleted successfully!');
        } catch (error) {
            this.showError('Failed to delete column: ' + error.message);
        }
    }

    async deleteItem(itemId) {
        if (!confirm('Are you sure you want to delete this item?')) {
            return;
        }

        try {
            const response = await fetch(`/api/items/${itemId}`, {
                method: 'DELETE'
            });

            if (!response.ok) throw new Error('Failed to delete item');

            await this.loadItems();
            await this.loadLists(); // Update item counts
            this.showSuccess('Item deleted successfully!');
        } catch (error) {
            this.showError('Failed to delete item: ' + error.message);
        }
    }

    async moveItem(itemId, targetListId) {
        if (!targetListId) return;

        try {
            const response = await fetch(`/api/items/${itemId}/move`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ list_id: parseInt(targetListId) })
            });

            if (!response.ok) throw new Error('Failed to move item');

            await this.loadItems();
            await this.loadLists(); // Update item counts
            this.showSuccess('Item moved successfully!');
        } catch (error) {
            this.showError('Failed to move item: ' + error.message);
        }
    }

    showModal(modalId) {
        document.getElementById(modalId).classList.add('show');
    }

    closeModal(modal) {
        modal.classList.remove('show');
    }

    showMainContent() {
        document.getElementById('emptyState').style.display = 'none';
        document.getElementById('mainContent').style.display = 'block';
    }

    showEmptyState() {
        document.getElementById('emptyState').style.display = 'block';
        document.getElementById('mainContent').style.display = 'none';
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showNotification(message, type) {
        // Remove existing notifications
        const existing = document.querySelector('.notification');
        if (existing) {
            existing.remove();
        }

        const notification = document.createElement('div');
        notification.className = `notification ${type === 'error' ? 'error-message' : 'success-message'}`;
        notification.textContent = message;
        notification.style.position = 'fixed';
        notification.style.top = '20px';
        notification.style.right = '20px';
        notification.style.zIndex = '9999';
        notification.style.maxWidth = '400px';

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 5000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new PileOfFameApp();
});
