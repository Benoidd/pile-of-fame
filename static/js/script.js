class PileOfFameApp {
    constructor() {
        this.currentList = null;
        this.lists = [];
        this.columns = [];
        this.items = [];
        this.isLoading = false;
        this.activeWidgets = [];
        this.widgetsPanelOpen = false;
        this.initializeFeatures();
        this.init();
    }

    initializeFeatures() {
        this.features = [
            {
                id: 'combined_time',
                name: 'Combined Playtime',
                description: 'Shows total time spent across all items in the list',
                icon: '⏱️',
                requires: ['playtime'],
                category: 'analytics',
                type: 'widget'
            },
            {
                id: 'sort_by_rating',
                name: 'Sort by Rating',
                description: 'Sort all items by their rating (highest first)',
                icon: '⭐',
                requires: ['rating'],
                category: 'sorting',
                type: 'action'
            },
            {
                id: 'sort_by_date',
                name: 'Sort by Date',
                description: 'Sort all items by completion date (newest first)',
                icon: '📅',
                requires: ['date'],
                category: 'sorting',
                type: 'action'
            },
            {
                id: 'status_overview',
                name: 'Status Overview',
                description: 'Shows breakdown of completion status across your list',
                icon: '📊',
                requires: ['status'],
                category: 'analytics',
                type: 'widget'
            },
            {
                id: 'rating_distribution',
                name: 'Rating Distribution',
                description: 'Shows how you distribute your ratings',
                icon: '📈',
                requires: ['rating'],
                category: 'analytics',
                type: 'widget'
            },
            {
                id: 'completion_timeline',
                name: 'Completion Timeline',
                description: 'View your completion progress over time',
                icon: '📋',
                requires: ['date'],
                category: 'analytics',
                type: 'widget'
            },
            {
                id: 'copy_list',
                name: 'Copy List',
                description: 'Create a duplicate of this list with all its columns and items',
                icon: '📋',
                requires: [],
                category: 'list_management',
                type: 'action'
            }
        ];
    }

    async init() {
        console.log('Initializing Pile of Fame application...');
        this.initTheme();
        this.setupEventListeners();
        await this.loadLists();
        this.updateListStats();
        console.log('Application initialized successfully');
    }

    initTheme() {
        // Load saved theme or default to light
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        this.updateThemeIcon(savedTheme);
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        this.updateThemeIcon(newTheme);
    }

    updateThemeIcon(theme) {
        const themeIcon = document.querySelector('.theme-icon');
        if (themeIcon) {
            themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
        }
    }

    toggleMobileSidebar() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        
        if (sidebar.classList.contains('mobile-open')) {
            this.closeMobileSidebar();
        } else {
            sidebar.classList.add('mobile-open');
            overlay.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    closeMobileSidebar() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        
        sidebar.classList.remove('mobile-open');
        overlay.classList.remove('active');
        document.body.style.overflow = '';
    }

    checkHeaderScrollable() {
        const scrollContainer = document.querySelector('.header-scroll-container');
        if (scrollContainer) {
            const isScrollable = scrollContainer.scrollWidth > scrollContainer.clientWidth;
            scrollContainer.classList.toggle('scrollable', isScrollable);
        }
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

        document.getElementById('featuresBtn').addEventListener('click', () => {
            this.showFeaturesModal();
        });

        document.getElementById('widgetsToggleBtn').addEventListener('click', () => {
            this.toggleWidgetsPanel();
        });

        document.getElementById('closeWidgetsBtn').addEventListener('click', () => {
            this.closeWidgetsPanel();
        });
        
        document.getElementById('subListsBtn').addEventListener('click', () => {
            this.showSubListsModal();
        });
        
        // Sub Lists wizard navigation
        document.getElementById('sublistNextBtn').addEventListener('click', () => {
            this.subListWizardNext();
        });
        
        document.getElementById('sublistPrevBtn').addEventListener('click', () => {
            this.subListWizardPrev();
        });
        
        document.getElementById('subListForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createSubList();
        });
        
        // Parent list selection triggers column loading
        document.getElementById('parentListSelect').addEventListener('change', (e) => {
            this.loadParentListColumns(e.target.value);
        });
        
        // Filter column selection triggers value suggestions and shows appropriate filter UI
        document.getElementById('filterColumnSelect').addEventListener('change', (e) => {
            this.handleFilterColumnChange(e.target.value);
        });
        
        // Sublist banner buttons
        document.getElementById('viewParentBtn').addEventListener('click', () => {
            if (this.currentSublistParent) {
                this.selectList(this.currentSublistParent);
            }
        });
        
        document.getElementById('refreshSublistBtn').addEventListener('click', () => {
            this.refreshSublist();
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

        document.getElementById('editListForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.updateList();
        });

        document.getElementById('copyListForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.copyList();
        });

        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => {
            this.toggleTheme();
        });

        // Mobile sidebar toggle
        document.getElementById('mobileSidebarToggle').addEventListener('click', () => {
            this.toggleMobileSidebar();
        });

        // Mobile sidebar overlay
        document.getElementById('sidebarOverlay').addEventListener('click', () => {
            this.closeMobileSidebar();
        });
        
        // Window resize listener for header scrollable check and content height adjustment
        window.addEventListener('resize', () => {
            this.checkHeaderScrollable();
            this.adjustContentHeight();
        });

        // Column type selection
        document.querySelectorAll('.column-type-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.selectColumnType(e.target.closest('.column-type-btn'));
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

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Escape to close modals
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal.show').forEach(modal => {
                    this.closeModal(modal);
                });
            }
            
            // Ctrl/Cmd + N for new item
            if ((e.ctrlKey || e.metaKey) && e.key === 'n' && this.currentList) {
                e.preventDefault();
                this.showAddItemModal();
            }
            
            // Ctrl/Cmd + Shift + N for new column
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'N' && this.currentList) {
                e.preventDefault();
                this.showAddColumnModal();
            }
        });

        // Auto-save on input changes (debounced)
        let saveTimeout;
        document.addEventListener('input', (e) => {
            if (e.target.matches('.auto-save')) {
                clearTimeout(saveTimeout);
                saveTimeout = setTimeout(() => {
                    // Auto-save logic here if needed
                }, 1000);
            }
        });
    }

    setLoading(loading) {
        this.isLoading = loading;
        const indicator = document.getElementById('loadingIndicator');
        if (loading) {
            indicator.style.display = 'flex';
        } else {
            indicator.style.display = 'none';
        }
    }

    async loadLists() {
        try {
            this.setLoading(true);
            const response = await fetch('/api/lists');
            if (!response.ok) throw new Error(`HTTP ${response.status}: Failed to load lists`);
            
            this.lists = await response.json();
            this.renderLists();
            
            if (this.lists.length > 0 && !this.currentList) {
                await this.selectList(this.lists[0].id);
            } else if (this.lists.length === 0) {
                this.showEmptyState();
            }
        } catch (error) {
            console.error('Error loading lists:', error);
            this.showError('Failed to load lists: ' + error.message);
        } finally {
            this.setLoading(false);
        }
    }

    updateListStats() {
        const statsElement = document.getElementById('listStats');
        if (statsElement) {
            const totalLists = this.lists.length;
            const totalItems = this.lists.reduce((sum, list) => sum + list.item_count, 0);
            statsElement.textContent = `${totalLists} lists • ${totalItems} items`;
        }
    }

    renderLists() {
        const container = document.getElementById('listsContainer');
        
        if (this.lists.length === 0) {
            container.innerHTML = '<p style="opacity: 0.7; font-style: italic;">No lists yet. Create your first list!</p>';
            return;
        }

        container.innerHTML = this.lists.map(list => `
            <div class="list-item ${this.currentList?.id === list.id ? 'active' : ''} ${list.is_sublist ? 'sublist-item' : ''}" 
                 onclick="app.selectList(${list.id})" 
                 style="border-left: 4px solid ${list.color_theme || '#3498db'}"
                 title="${this.escapeHtml(list.name)}${list.is_sublist ? ' (Sub List)' : ''} - ${list.item_count} items">
                <div class="list-color-indicator" style="background-color: ${list.color_theme || '#3498db'}"></div>
                <div class="list-content">
                    <div class="list-name">
                        ${list.is_sublist ? '📋 ' : ''}${this.escapeHtml(list.name)}
                    </div>
                    <div class="list-item-actions">
                        <span class="item-count">${list.item_count}</span>
                        <button class="edit-list-btn" 
                                onclick="event.stopPropagation(); app.showEditListModal(${list.id})" 
                                title="Edit list">✏️</button>
                        <button class="delete-list-btn" 
                                onclick="event.stopPropagation(); app.deleteList(${list.id})" 
                                title="Delete list">×</button>
                    </div>
                </div>
            </div>
        `).join('');
        
        this.updateListStats();
    }

    async createList() {
        const input = document.getElementById('newListInput');
        const colorInput = document.getElementById('newListColorInput');
        const name = input.value.trim();
        const colorTheme = colorInput.value;
        
        if (!name) {
            this.showError('Please enter a list name');
            input.focus();
            return;
        }

        if (name.length > 100) {
            this.showError('List name must be 100 characters or less');
            input.focus();
            return;
        }

        try {
            this.setLoading(true);
            const response = await fetch('/api/lists', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name, color_theme: colorTheme })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to create list');
            }

            const newList = await response.json();
            this.lists.push(newList);
            this.renderLists();
            await this.selectList(newList.id);
            input.value = '';
            colorInput.value = '#3498db'; // Reset to default
            this.showSuccess('List created successfully!');
        } catch (error) {
            console.error('Error creating list:', error);
            this.showError('Failed to create list: ' + error.message);
        } finally {
            this.setLoading(false);
        }
    }

    async deleteList(listId) {
        const list = this.lists.find(l => l.id === listId);
        if (!list) return;

        const confirmMessage = `Are you sure you want to delete "${list.name}"?\n\nThis will permanently delete:\n• The list itself\n• All ${list.item_count} items in the list\n• All custom columns and their data\n\nThis action cannot be undone.`;
        
        if (!confirm(confirmMessage)) {
            return;
        }

        try {
            this.setLoading(true);
            const response = await fetch(`/api/lists/${listId}`, {
                method: 'DELETE'
            });

            if (!response.ok) throw new Error('Failed to delete list');

            this.lists = this.lists.filter(list => list.id !== listId);
            this.renderLists();
            
            if (this.currentList?.id === listId) {
                this.currentList = null;
                if (this.lists.length > 0) {
                    await this.selectList(this.lists[0].id);
                } else {
                    this.showEmptyState();
                }
            }
            
            this.showSuccess('List deleted successfully!');
        } catch (error) {
            console.error('Error deleting list:', error);
            this.showError('Failed to delete list: ' + error.message);
        } finally {
            this.setLoading(false);
        }
    }

    async selectList(listId) {
        try {
            this.setLoading(true);
            this.currentList = this.lists.find(list => list.id === listId);
            this.renderLists();
            
            // Close mobile sidebar when list is selected
            this.closeMobileSidebar();
            
            if (this.currentList) {
                document.getElementById('currentListName').textContent = `${this.currentList.name} (${this.currentList.item_count})`;
                document.getElementById('listInfo').textContent = '';
                
                // Apply color theme to main header
                this.applyListColorTheme(this.currentList.color_theme);
                
                // Handle sublist UI
                await this.handleSublistUI();
                
                await Promise.all([
                    this.loadColumns(),
                    this.loadItems()
                ]);
                
                this.showMainContent();
                
                // Refresh widgets panel for the new list
                this.renderWidgets();
                
                // Check if header is scrollable after content is rendered
                setTimeout(() => this.checkHeaderScrollable(), 100);
            }
        } catch (error) {
            console.error('Error selecting list:', error);
            this.showError('Failed to load list data');
        } finally {
            this.setLoading(false);
        }
    }

    async handleSublistUI() {
        const banner = document.getElementById('sublistBanner');
        const addItemBtn = document.getElementById('addItemBtn');
        const addColumnBtn = document.getElementById('addColumnBtn');
        
        if (this.currentList.is_sublist) {
            // Show sublist banner
            banner.style.display = 'block';
            
            // Disable add buttons for read-only sublists
            addItemBtn.disabled = true;
            addColumnBtn.disabled = true;
            addItemBtn.style.opacity = '0.5';
            addColumnBtn.style.opacity = '0.5';
            
            // Load sublist metadata to display parent info
            try {
                const response = await fetch(`/api/sublists/${this.currentList.id}`);
                if (response.ok) {
                    const sublist = await response.json();
                    const filterInfo = document.getElementById('sublistFilterInfo');
                    filterInfo.textContent = `Showing items where "${sublist.filter_column_name}" = "${sublist.filter_value}"`;
                    
                    // Store parent list ID for View Parent button
                    this.currentSublistParent = sublist.parent_list_id;
                }
            } catch (error) {
                console.error('Error loading sublist metadata:', error);
            }
            
            // Adjust content area height dynamically on mobile
            setTimeout(() => this.adjustContentHeight(), 100);
        } else {
            // Hide sublist banner and enable buttons for regular lists
            banner.style.display = 'none';
            addItemBtn.disabled = false;
            addColumnBtn.disabled = false;
            addItemBtn.style.opacity = '1';
            addColumnBtn.style.opacity = '1';
            this.currentSublistParent = null;
            
            // Reset content area height
            setTimeout(() => this.adjustContentHeight(), 100);
        }
    }
    
    adjustContentHeight() {
        const contentArea = document.querySelector('.content-area');
        const header = document.querySelector('.main-header');
        const banner = document.getElementById('sublistBanner');
        
        if (!contentArea || !header) return;
        
        // Calculate heights
        const headerHeight = header.offsetHeight;
        const bannerHeight = (banner && banner.style.display !== 'none') ? banner.offsetHeight : 0;
        const mobileTopOffset = window.innerWidth <= 768 ? 70 : 0; // Mobile sidebar toggle space
        
        // Set dynamic height
        const totalOffset = headerHeight + bannerHeight + mobileTopOffset + 20; // 20px buffer
        const calculatedHeight = `calc(100vh - ${totalOffset}px)`;
        
        console.log('Adjusting content height:', {
            headerHeight,
            bannerHeight,
            mobileTopOffset,
            totalOffset,
            windowWidth: window.innerWidth,
            calculatedHeight
        });
        
        contentArea.style.height = calculatedHeight;
        contentArea.style.flex = '0 1 auto'; // Override flex to use explicit height
    }

    applyListColorTheme(colorTheme) {
        const mainHeader = document.querySelector('.main-header');
        if (mainHeader) {
            mainHeader.style.borderBottom = `3px solid ${colorTheme}`;
            
            // Add a subtle background gradient
            mainHeader.style.background = `linear-gradient(135deg, ${colorTheme}15, ${colorTheme}05)`;
        }
    }

    async loadColumns() {
        try {
            const response = await fetch(`/api/lists/${this.currentList.id}/columns`);
            if (!response.ok) throw new Error('Failed to load columns');
            
            this.columns = await response.json();
        } catch (error) {
            console.error('Error loading columns:', error);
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
            console.error('Error loading items:', error);
            this.showError('Failed to load items: ' + error.message);
        }
    }

    renderItemsTable() {
        const container = document.getElementById('itemsTableContainer');
        
        if (this.items.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📝</div>
                    <h3>No items in this list</h3>
                    <p>Add your first item to get started!</p>
                    <button class="btn btn-primary" onclick="app.showAddItemModal()">
                        <span>➕</span> Add Item
                    </button>
                </div>
            `;
            return;
        }

        const headers = ['Title', ...this.columns.map(col => col.name), 'Actions'];
        
        const datalistsHTML = this.renderAssignedToDataLists();
        
        const tableHTML = `
            ${datalistsHTML}
            <table class="items-table">
                <thead>
                    <tr>
                        ${headers.map(header => {
                            if (header === 'Title') {
                                return `<th style="min-width: 200px;">Title (${this.items.length})</th>`;
                            }
                            if (header === 'Actions') {
                                return `<th style="min-width: 150px;">${header}</th>`;
                            }
                            const column = this.columns.find(col => col.name === header);
                            return `
                                <th style="min-width: 120px;">
                                    <div class="column-header">
                                        <span title="${this.getColumnTypeLabel(column.type)}">${this.escapeHtml(header)}</span>
                                        <button class="delete-column-btn" 
                                                onclick="app.deleteColumn(${column.id})" 
                                                title="Delete column">×</button>
                                    </div>
                                </th>
                            `;
                        }).join('')}
                    </tr>
                </thead>
                <tbody>
                    ${this.items.map(item => `
                        <tr>
                            <td title="${this.escapeHtml(item.title)}">
                                <strong>${this.escapeHtml(item.title)}</strong>
                            </td>
                            ${this.columns.map(column => `
                                <td>${this.renderCellValue(item, column)}</td>
                            `).join('')}
                            <td>
                                <div class="action-buttons">
                                    ${this.lists.length > 1 ? `
                                        <select class="move-select" 
                                                onchange="app.moveItem(${item.id}, this.value); this.value = '';"
                                                title="Move item to another list">
                                            <option value="">Move to...</option>
                                            ${this.lists.filter(list => list.id !== this.currentList.id).map(list => 
                                                `<option value="${list.id}">${this.escapeHtml(list.name)}</option>`
                                            ).join('')}
                                        </select>
                                    ` : ''}
                                    <button class="btn btn-danger btn-sm" 
                                            onclick="app.deleteItem(${item.id})"
                                            title="Delete item">Delete</button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        
        container.innerHTML = tableHTML;
    }

    renderAssignedToDataLists() {
        const assignedToColumns = this.columns.filter(col => col.type === 'assigned_to');
        if (assignedToColumns.length === 0) return '';
        
        let datalistsHTML = '';
        assignedToColumns.forEach(column => {
            const peopleSet = new Set();
            this.items.forEach(item => {
                const personName = item.values[column.name];
                if (personName && personName.trim()) {
                    peopleSet.add(personName.trim());
                }
            });
            
            const peopleList = Array.from(peopleSet).sort();
            const datalistId = `people-list-${column.id}`;
            
            datalistsHTML += `
                <datalist id="${datalistId}">
                    ${peopleList.map(person => `<option value="${this.escapeHtml(person)}">`).join('')}
                </datalist>
            `;
        });
        
        return datalistsHTML;
    }

    getColumnTypeLabel(type) {
        const labels = {
            'rating': 'Rating (1-10 scale)',
            'status': 'Progress Status',
            'playtime': 'Time Spent',
            'date': 'Date Completed',
            'comments': 'Personal Notes',
            'assigned_to': 'Assigned Person',
            'custom': 'Custom Field'
        };
        return labels[type] || 'Custom Field';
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
            case 'assigned_to':
                return this.renderAssignedTo(value, item.id, column.id, column.name);
            default:
                return this.renderCustom(value, item.id, column.id, column);
        }
    }

    renderRating(value, itemId, columnId) {
        const rating = parseInt(value) || '';
        return `
            <select class="rating-select" 
                    onchange="app.updateItemValue(${itemId}, ${columnId}, this.value)"
                    title="Rate from 1-10">
                <option value="">No rating</option>
                ${Array.from({length: 10}, (_, i) => i + 1).map(num => 
                    `<option value="${num}" ${rating === num ? 'selected' : ''}>${num}/10</option>`
                ).join('')}
            </select>
        `;
    }

    renderStatus(value, itemId, columnId) {
        const statuses = ['Not Started', 'In Progress', 'Completed', 'On Hold', 'Dropped'];
        return `
            <select class="status-select" 
                    onchange="app.updateItemValue(${itemId}, ${columnId}, this.value)"
                    title="Set progress status">
                <option value="">Select status...</option>
                ${statuses.map(status => 
                    `<option value="${status}" ${value === status ? 'selected' : ''}>${status}</option>`
                ).join('')}
            </select>
        `;
    }

    renderDate(value, itemId, columnId) {
        return `
            <input type="date" 
                   class="date-input" 
                   value="${value || ''}" 
                   onchange="app.updateItemValue(${itemId}, ${columnId}, this.value)"
                   title="Set completion date">
        `;
    }

    renderPlaytime(value, itemId, columnId) {
        return `
            <input type="text" 
                   placeholder="e.g., 25 hours" 
                   value="${this.escapeHtml(value)}" 
                   onchange="app.updateItemValue(${itemId}, ${columnId}, this.value)"
                   title="Enter time spent"
                   style="width: 100%; padding: 6px 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 0.9rem;">
        `;
    }

    renderComments(value, itemId, columnId) {
        return `
            <textarea class="comments-textarea" 
                      placeholder="Add your comments..." 
                      onchange="app.updateItemValue(${itemId}, ${columnId}, this.value)"
                      title="Personal notes and comments">${this.escapeHtml(value)}</textarea>
        `;
    }

    renderAssignedTo(value, itemId, columnId, columnName) {
        const datalistId = `people-list-${columnId}`;
        
        return `
            <input type="text" 
                   list="${datalistId}"
                   placeholder="Assign to..." 
                   value="${this.escapeHtml(value)}" 
                   onchange="app.updateItemValue(${itemId}, ${columnId}, this.value)"
                   title="Assign to a person"
                   style="width: 100%; padding: 6px 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 0.9rem;">
        `;
    }

    renderCustom(value, itemId, columnId, column) {
        // Determine input type based on column options
        let inputType = 'text';
        let inputAttrs = '';
        
        if (column && column.options) {
            try {
                const options = typeof column.options === 'string' ? JSON.parse(column.options) : column.options;
                if (options.dataType) {
                    inputType = options.dataType;
                }
            } catch (e) {
                console.warn('Could not parse column options:', e);
            }
        }
        
        // For number type, add step attribute for decimals
        if (inputType === 'number') {
            inputAttrs = 'step="any"';
        }
        
        return `
            <input type="${inputType}" 
                   value="${this.escapeHtml(value)}" 
                   onchange="app.updateItemValue(${itemId}, ${columnId}, this.value)"
                   title="Custom field value"
                   ${inputAttrs}
                   style="width: 100%; padding: 6px 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 0.9rem;">
        `;
    }

    async updateItemValue(itemId, columnId, value) {
        try {
            const column = this.columns.find(col => col.id === columnId);
            const item = this.items.find(item => item.id === itemId);
            
            if (!item || !column) return;
            
            // Update local state immediately for better UX
            const oldValue = item.values[column.name];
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

            if (!response.ok) {
                // Revert local state on error
                item.values[column.name] = oldValue;
                throw new Error('Failed to update item');
            }
            
            // Update widgets when data changes
            this.updateWidgets();
            
        } catch (error) {
            console.error('Error updating item value:', error);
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
        // Focus on the title input
        setTimeout(() => {
            document.getElementById('itemTitle').focus();
        }, 100);
    }

    showAddColumnModal() {
        if (!this.currentList) {
            this.showError('Please select a list first');
            return;
        }
        
        // Reset form
        document.getElementById('customColumnName').value = '';
        document.getElementById('customColumnName').style.display = 'none';
        document.getElementById('customDataTypeGroup').style.display = 'none';
        document.getElementById('customDataType').value = 'text'; // Reset to text
        document.querySelectorAll('.column-type-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
        this.showModal('addColumnModal');
    }

    showEditListModal(listId) {
        const list = this.lists.find(l => l.id === listId);
        if (!list) return;

        this.editingListId = listId;
        document.getElementById('editListName').value = list.name;
        document.getElementById('editListColor').value = list.color_theme || '#3498db';
        this.showModal('editListModal');
    }

    showCopyListModal() {
        if (!this.currentList) {
            this.showError('Please select a list first');
            return;
        }

        // Set the source list name for display
        document.getElementById('sourceListName').textContent = this.currentList.name;
        
        // Pre-fill with suggested copy name
        const copyInput = document.getElementById('copyListName');
        copyInput.value = `${this.currentList.name} (Copy)`;
        
        this.showModal('copyListModal');
        
        // Select the text so user can easily replace it
        setTimeout(() => copyInput.select(), 100);
    }

    async copyList() {
        const newName = document.getElementById('copyListName').value.trim();
        
        if (!newName) {
            this.showError('Please enter a name for the copied list');
            return;
        }

        if (!this.currentList) {
            this.showError('No list selected to copy');
            return;
        }

        this.setLoading(true);
        
        try {
            const response = await fetch(`/api/lists/${this.currentList.id}/copy`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ new_name: newName })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to copy list');
            }

            const copiedList = await response.json();
            
            this.closeModal('copyListModal');
            this.showNotification(`List copied successfully as "${newName}"`, 'success');
            
            // Reload lists and select the new copied list
            await this.loadLists();
            await this.selectList(copiedList.id);
        } catch (error) {
            console.error('Error copying list:', error);
            this.showError('Failed to copy list: ' + error.message);
        } finally {
            this.setLoading(false);
        }
    }

    async updateList() {
        const name = document.getElementById('editListName').value.trim();
        const colorTheme = document.getElementById('editListColor').value;
        
        if (!name) {
            this.showError('Please enter a list name');
            document.getElementById('editListName').focus();
            return;
        }

        if (name.length > 100) {
            this.showError('List name must be 100 characters or less');
            document.getElementById('editListName').focus();
            return;
        }

        try {
            this.setLoading(true);
            const response = await fetch(`/api/lists/${this.editingListId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ 
                    name: name, 
                    color_theme: colorTheme 
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to update list');
            }

            const updatedList = await response.json();
            
            // Update local list data
            const listIndex = this.lists.findIndex(l => l.id === this.editingListId);
            if (listIndex !== -1) {
                this.lists[listIndex] = updatedList;
            }
            
            // Update current list if it's the one being edited
            if (this.currentList?.id === this.editingListId) {
                this.currentList = updatedList;
                document.getElementById('currentListName').textContent = updatedList.name;
                this.applyListColorTheme(updatedList.color_theme);
            }
            
            this.renderLists();
            this.closeModal(document.getElementById('editListModal'));
            this.showSuccess('List updated successfully!');
        } catch (error) {
            console.error('Error updating list:', error);
            this.showError('Failed to update list: ' + error.message);
        } finally {
            this.setLoading(false);
        }
    }

    selectColumnType(button) {
        document.querySelectorAll('.column-type-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
        button.classList.add('selected');
        
        const customNameInput = document.getElementById('customColumnName');
        const customDataTypeGroup = document.getElementById('customDataTypeGroup');
        
        if (button.dataset.type === 'custom') {
            customNameInput.style.display = 'block';
            customNameInput.required = true;
            customDataTypeGroup.style.display = 'block';
            customNameInput.focus();
        } else {
            customNameInput.style.display = 'none';
            customNameInput.required = false;
            customDataTypeGroup.style.display = 'none';
        }
    }

    async addItem() {
        const title = document.getElementById('itemTitle').value.trim();
        
        if (!title) {
            this.showError('Please enter an item title');
            document.getElementById('itemTitle').focus();
            return;
        }

        if (title.length > 200) {
            this.showError('Item title must be 200 characters or less');
            document.getElementById('itemTitle').focus();
            return;
        }

        try {
            this.setLoading(true);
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
            await this.loadLists(); // Update item counts
            this.updateWidgets(); // Update widgets after adding item
            this.closeModal(document.getElementById('addItemModal'));
            this.showSuccess('Item added successfully!');
        } catch (error) {
            console.error('Error adding item:', error);
            this.showError('Failed to add item: ' + error.message);
        } finally {
            this.setLoading(false);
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
                document.getElementById('customColumnName').focus();
                return;
            }
            if (name.length > 100) {
                this.showError('Column name must be 100 characters or less');
                document.getElementById('customColumnName').focus();
                return;
            }
        } else {
            name = selectedType.textContent.trim();
        }

        // Check if column already exists
        if (this.columns.some(col => col.name.toLowerCase() === name.toLowerCase())) {
            this.showError('A column with this name already exists in this list');
            return;
        }

        try {
            this.setLoading(true);
            
            // Build options object for custom columns
            let options = {};
            if (type === 'custom') {
                const dataType = document.getElementById('customDataType').value;
                options = { dataType };
            }
            
            const response = await fetch(`/api/lists/${this.currentList.id}/columns`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name, type, options })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to add column');
            }

            await this.loadColumns();
            await this.loadItems();
            this.updateWidgets(); // Update widgets when columns change
            this.closeModal(document.getElementById('addColumnModal'));
            this.showSuccess('Column added successfully!');
        } catch (error) {
            console.error('Error adding column:', error);
            this.showError('Failed to add column: ' + error.message);
        } finally {
            this.setLoading(false);
        }
    }

    async deleteColumn(columnId) {
        const column = this.columns.find(col => col.id === columnId);
        if (!column) return;

        const confirmMessage = `Are you sure you want to delete the "${column.name}" column?\n\nThis will permanently delete all data in this column for all items.\n\nThis action cannot be undone.`;
        
        if (!confirm(confirmMessage)) {
            return;
        }

        try {
            this.setLoading(true);
            const response = await fetch(`/api/columns/${columnId}`, {
                method: 'DELETE'
            });

            if (!response.ok) throw new Error('Failed to delete column');

            await this.loadColumns();
            await this.loadItems();
            this.updateWidgets(); // Update widgets when columns change
            this.showSuccess('Column deleted successfully!');
        } catch (error) {
            console.error('Error deleting column:', error);
            this.showError('Failed to delete column: ' + error.message);
        } finally {
            this.setLoading(false);
        }
    }

    async deleteItem(itemId) {
        const item = this.items.find(i => i.id === itemId);
        if (!item) return;

        if (!confirm(`Are you sure you want to delete "${item.title}"?\n\nThis action cannot be undone.`)) {
            return;
        }

        try {
            this.setLoading(true);
            const response = await fetch(`/api/items/${itemId}`, {
                method: 'DELETE'
            });

            if (!response.ok) throw new Error('Failed to delete item');

            await this.loadItems();
            await this.loadLists(); // Update item counts
            this.updateWidgets(); // Update widgets after item deletion
            this.showSuccess('Item deleted successfully!');
        } catch (error) {
            console.error('Error deleting item:', error);
            this.showError('Failed to delete item: ' + error.message);
        } finally {
            this.setLoading(false);
        }
    }

    async moveItem(itemId, targetListId) {
        if (!targetListId) return;

        const item = this.items.find(i => i.id === itemId);
        const targetList = this.lists.find(l => l.id == targetListId);
        
        if (!item || !targetList) return;

        if (!confirm(`Move "${item.title}" to "${targetList.name}"?\n\nNote: Custom column data will be lost if the target list has different columns.`)) {
            return;
        }

        try {
            this.setLoading(true);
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
            this.showSuccess(`Item moved to "${targetList.name}" successfully!`);
        } catch (error) {
            console.error('Error moving item:', error);
            this.showError('Failed to move item: ' + error.message);
        } finally {
            this.setLoading(false);
        }
    }

    showModal(modalId) {
        const modal = document.getElementById(modalId);
        modal.classList.add('show');
        // Prevent body scroll when modal is open
        document.body.style.overflow = 'hidden';
    }

    closeModal(modal) {
        modal.classList.remove('show');
        // Restore body scroll
        document.body.style.overflow = '';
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
        console.error('App Error:', message);
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
        console.log('App Success:', message);
    }

    showNotification(message, type) {
        // Remove existing notifications
        document.querySelectorAll('.notification').forEach(notification => {
            notification.remove();
        });

        const notification = document.createElement('div');
        notification.className = `notification ${type === 'error' ? 'error-message' : 'success-message'}`;
        notification.textContent = message;

        document.body.appendChild(notification);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            notification.remove();
        }, 5000);

        // Click to dismiss
        notification.addEventListener('click', () => {
            notification.remove();
        });
    }

    escapeHtml(text) {
        if (typeof text !== 'string') return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Features System
    showFeaturesModal() {
        if (!this.currentList) {
            this.showError('Please select a list first');
            return;
        }
        
        this.renderFeaturesModal();
        document.getElementById('featuresModal').style.display = 'block';
    }

    closeFeaturesModal() {
        document.getElementById('featuresModal').style.display = 'none';
    }

    renderFeaturesModal() {
        const container = document.getElementById('featuresContainer');
        const availableColumnTypes = this.columns.map(col => col.type);
        
        // Group features by category
        const featuresByCategory = this.features.reduce((acc, feature) => {
            if (!acc[feature.category]) {
                acc[feature.category] = [];
            }
            acc[feature.category].push(feature);
            return acc;
        }, {});

        let html = '';
        
        Object.entries(featuresByCategory).forEach(([category, features]) => {
            html += `
                <div class="feature-category">
                    <h4 class="feature-category-title">${category.charAt(0).toUpperCase() + category.slice(1)}</h4>
                    <div class="feature-grid">
            `;
            
            features.forEach(feature => {
                const isAvailable = feature.requires.every(req => availableColumnTypes.includes(req));
                const missingColumns = feature.requires.filter(req => !availableColumnTypes.includes(req));
                
                html += `
                    <div class="feature-card ${isAvailable ? 'available' : 'unavailable'}">
                        <div class="feature-header">
                            <span class="feature-icon">${feature.icon}</span>
                            <h5 class="feature-name">${feature.name}</h5>
                        </div>
                        <p class="feature-description">${feature.description}</p>
                        ${isAvailable ? 
                            (feature.type === 'widget' ? 
                                (this.isWidgetActive(feature.id) ? 
                                    `<button class="btn btn-warning btn-sm" onclick="app.removeWidget('${feature.id}')">Remove Widget</button>` :
                                    `<button class="btn btn-success btn-sm" onclick="app.addWidget('${feature.id}')">Add Widget</button>`
                                ) :
                                `<button class="btn btn-primary btn-sm" onclick="app.executeFeature('${feature.id}')">Use Feature</button>`
                            ) :
                            `<div class="feature-requirements">
                                <p class="missing-columns">Missing columns: ${missingColumns.map(col => this.getColumnTypeLabel(col)).join(', ')}</p>
                                <p class="requirement-hint">Add these column types to use this feature</p>
                            </div>`
                        }
                    </div>
                `;
            });
            
            html += `
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html;
    }

    executeFeature(featureId) {
        const feature = this.features.find(f => f.id === featureId);
        if (!feature) return;

        // Only execute non-widget features immediately
        if (feature.type !== 'widget') {
            switch (featureId) {
                case 'sort_by_rating':
                    this.sortByRating();
                    break;
                case 'sort_by_date':
                    this.sortByDate();
                    break;
                case 'copy_list':
                    this.showCopyListModal();
                    break;
                default:
                    this.showError('Feature not implemented yet');
            }
            this.closeFeaturesModal();
        }
    }

    // Widget Management System
    isWidgetActive(widgetId) {
        if (!this.currentList) return false;
        return this.activeWidgets.some(w => w.id === widgetId && w.listId === this.currentList.id);
    }

    addWidget(widgetId) {
        if (!this.currentList) {
            this.showError('Please select a list first');
            return;
        }

        const feature = this.features.find(f => f.id === widgetId);
        if (!feature || this.isWidgetActive(widgetId)) return;

        const widget = {
            id: widgetId,
            name: feature.name,
            icon: feature.icon,
            type: feature.type,
            listId: this.currentList.id,
            addedAt: new Date()
        };

        this.activeWidgets.push(widget);
        this.renderWidgets();
        this.renderFeaturesModal(); // Refresh features modal to show "Remove Widget" button
        this.showNotification(`Added ${feature.name} widget`, 'success');
        
        // Auto-open widgets panel when first widget is added for this list
        const currentListWidgets = this.activeWidgets.filter(w => w.listId === this.currentList.id);
        if (currentListWidgets.length === 1) {
            this.openWidgetsPanel();
        }
    }

    removeWidget(widgetId) {
        if (!this.currentList) return;
        
        this.activeWidgets = this.activeWidgets.filter(w => !(w.id === widgetId && w.listId === this.currentList.id));
        this.renderWidgets();
        this.renderFeaturesModal(); // Refresh features modal to show "Add Widget" button
        
        const feature = this.features.find(f => f.id === widgetId);
        this.showNotification(`Removed ${feature.name} widget`, 'success');
    }

    toggleWidgetsPanel() {
        if (this.widgetsPanelOpen) {
            this.closeWidgetsPanel();
        } else {
            this.openWidgetsPanel();
        }
    }

    openWidgetsPanel() {
        const panel = document.getElementById('widgetsPanel');
        panel.classList.add('open');
        this.widgetsPanelOpen = true;
        this.renderWidgets();
    }

    closeWidgetsPanel() {
        const panel = document.getElementById('widgetsPanel');
        panel.classList.remove('open');
        this.widgetsPanelOpen = false;
    }

    renderWidgets() {
        const container = document.getElementById('widgetsContainer');
        
        if (!this.currentList) {
            container.innerHTML = `
                <div class="no-widgets-message">
                    <p>No list selected</p>
                    <p>Select a list to see widgets!</p>
                </div>
            `;
            return;
        }

        // Filter widgets for the current list only
        const currentListWidgets = this.activeWidgets.filter(w => w.listId === this.currentList.id);
        
        if (currentListWidgets.length === 0) {
            container.innerHTML = `
                <div class="no-widgets-message">
                    <p>No widgets active for this list</p>
                    <p>Add widgets from the Features menu!</p>
                </div>
            `;
            return;
        }

        let html = '';
        currentListWidgets.forEach(widget => {
            html += this.renderWidget(widget);
        });
        
        container.innerHTML = html;
    }

    renderWidget(widget) {
        switch (widget.id) {
            case 'combined_time':
                return this.renderCombinedTimeWidget();
            case 'status_overview':
                return this.renderStatusOverviewWidget();
            case 'rating_distribution':
                return this.renderRatingDistributionWidget();
            case 'completion_timeline':
                return this.renderCompletionTimelineWidget();
            default:
                return `
                    <div class="widget-card">
                        <div class="widget-header">
                            <span class="widget-icon">${widget.icon}</span>
                            <h4 class="widget-title">${widget.name}</h4>
                            <button class="widget-remove" onclick="app.removeWidget('${widget.id}')">&times;</button>
                        </div>
                        <div class="widget-content">
                            <p>Widget not implemented yet</p>
                        </div>
                    </div>
                `;
        }
    }

    renderCombinedTimeWidget() {
        const playtimeColumn = this.columns.find(col => col.type === 'playtime');
        if (!playtimeColumn) {
            return `
                <div class="widget-card">
                    <div class="widget-header">
                        <span class="widget-icon">⏱️</span>
                        <h4 class="widget-title">Combined Playtime</h4>
                        <button class="widget-remove" onclick="app.removeWidget('combined_time')">&times;</button>
                    </div>
                    <div class="widget-content">
                        <p class="widget-error">No playtime column found</p>
                    </div>
                </div>
            `;
        }

        let totalMinutes = 0;
        this.items.forEach(item => {
            const playtime = item.values[playtimeColumn.name];
            if (playtime) {
                const minutes = this.parsePlaytime(playtime);
                totalMinutes += minutes;
            }
        });

        const hours = Math.floor(totalMinutes / 60);
        const mins = totalMinutes % 60;
        const timeString = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

        return `
            <div class="widget-card">
                <div class="widget-header">
                    <span class="widget-icon">⏱️</span>
                    <h4 class="widget-title">Combined Playtime</h4>
                    <button class="widget-remove" onclick="app.removeWidget('combined_time')">&times;</button>
                </div>
                <div class="widget-content">
                    <div class="widget-stat">
                        <div class="stat-value">${timeString}</div>
                        <div class="stat-label">Total time across ${this.items.length} items</div>
                    </div>
                </div>
            </div>
        `;
    }

    renderStatusOverviewWidget() {
        const statusColumn = this.columns.find(col => col.type === 'status');
        if (!statusColumn) {
            return `
                <div class="widget-card">
                    <div class="widget-header">
                        <span class="widget-icon">📊</span>
                        <h4 class="widget-title">Status Overview</h4>
                        <button class="widget-remove" onclick="app.removeWidget('status_overview')">&times;</button>
                    </div>
                    <div class="widget-content">
                        <p class="widget-error">No status column found</p>
                    </div>
                </div>
            `;
        }

        const statusCount = {};
        this.items.forEach(item => {
            const status = item.values[statusColumn.name] || 'Not Set';
            statusCount[status] = (statusCount[status] || 0) + 1;
        });

        let statusHTML = '';
        Object.entries(statusCount).forEach(([status, count]) => {
            const percentage = ((count / this.items.length) * 100).toFixed(1);
            statusHTML += `
                <div class="status-item">
                    <span class="status-name">${status}</span>
                    <span class="status-count">${count} (${percentage}%)</span>
                </div>
            `;
        });

        return `
            <div class="widget-card">
                <div class="widget-header">
                    <span class="widget-icon">📊</span>
                    <h4 class="widget-title">Status Overview</h4>
                    <button class="widget-remove" onclick="app.removeWidget('status_overview')">&times;</button>
                </div>
                <div class="widget-content">
                    <div class="status-breakdown">
                        ${statusHTML}
                    </div>
                </div>
            </div>
        `;
    }

    renderRatingDistributionWidget() {
        const ratingColumn = this.columns.find(col => col.type === 'rating');
        if (!ratingColumn) {
            return `
                <div class="widget-card">
                    <div class="widget-header">
                        <span class="widget-icon">📈</span>
                        <h4 class="widget-title">Rating Distribution</h4>
                        <button class="widget-remove" onclick="app.removeWidget('rating_distribution')">&times;</button>
                    </div>
                    <div class="widget-content">
                        <p class="widget-error">No rating column found</p>
                    </div>
                </div>
            `;
        }

        const ratingCount = {};
        for (let i = 1; i <= 10; i++) {
            ratingCount[i] = 0;
        }

        this.items.forEach(item => {
            const rating = parseInt(item.values[ratingColumn.name]);
            if (rating >= 1 && rating <= 10) {
                ratingCount[rating]++;
            }
        });

        let ratingsHTML = '';
        for (let i = 10; i >= 1; i--) {
            const count = ratingCount[i];
            if (count > 0) {
                const percentage = ((count / this.items.length) * 100).toFixed(1);
                ratingsHTML += `
                    <div class="rating-item">
                        <span class="rating-stars">${'★'.repeat(i)}</span>
                        <span class="rating-count">${count} (${percentage}%)</span>
                    </div>
                `;
            }
        }

        return `
            <div class="widget-card">
                <div class="widget-header">
                    <span class="widget-icon">📈</span>
                    <h4 class="widget-title">Rating Distribution</h4>
                    <button class="widget-remove" onclick="app.removeWidget('rating_distribution')">&times;</button>
                </div>
                <div class="widget-content">
                    <div class="rating-breakdown">
                        ${ratingsHTML || '<p>No rated items yet</p>'}
                    </div>
                </div>
            </div>
        `;
    }

    renderCompletionTimelineWidget() {
        const dateColumn = this.columns.find(col => col.type === 'date');
        if (!dateColumn) {
            return `
                <div class="widget-card">
                    <div class="widget-header">
                        <span class="widget-icon">📋</span>
                        <h4 class="widget-title">Completion Timeline</h4>
                        <button class="widget-remove" onclick="app.removeWidget('completion_timeline')">&times;</button>
                    </div>
                    <div class="widget-content">
                        <p class="widget-error">No date column found</p>
                    </div>
                </div>
            `;
        }

        const itemsByMonth = {};
        this.items.forEach(item => {
            const date = item.values[dateColumn.name];
            if (date) {
                const monthKey = new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
                if (!itemsByMonth[monthKey]) {
                    itemsByMonth[monthKey] = 0;
                }
                itemsByMonth[monthKey]++;
            }
        });

        let timelineHTML = '';
        Object.entries(itemsByMonth)
            .sort(([a], [b]) => new Date(a) - new Date(b))
            .slice(-6) // Show last 6 months
            .forEach(([month, count]) => {
                timelineHTML += `
                    <div class="timeline-item">
                        <span class="timeline-month">${month}</span>
                        <span class="timeline-count">${count} item${count !== 1 ? 's' : ''}</span>
                    </div>
                `;
            });

        return `
            <div class="widget-card">
                <div class="widget-header">
                    <span class="widget-icon">📋</span>
                    <h4 class="widget-title">Recent Completions</h4>
                    <button class="widget-remove" onclick="app.removeWidget('completion_timeline')">&times;</button>
                </div>
                <div class="widget-content">
                    <div class="timeline-breakdown">
                        ${timelineHTML || '<p>No completed items yet</p>'}
                    </div>
                </div>
            </div>
        `;
    }

    // Update widgets when data changes
    updateWidgets() {
        if (this.activeWidgets.length > 0) {
            this.renderWidgets();
        }
    }

    showCombinedTime() {
        const playtimeColumn = this.columns.find(col => col.type === 'playtime');
        if (!playtimeColumn) return;

        let totalMinutes = 0;
        this.items.forEach(item => {
            const playtime = item.values[playtimeColumn.name];
            if (playtime) {
                const minutes = this.parsePlaytime(playtime);
                totalMinutes += minutes;
            }
        });

        const hours = Math.floor(totalMinutes / 60);
        const mins = totalMinutes % 60;
        const timeString = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
        
        this.showNotification(`Total playtime: ${timeString} across ${this.items.length} items`, 'success');
    }

    parsePlaytime(playtime) {
        if (!playtime) return 0;
        const matches = playtime.match(/(\d+)h?\s*(\d+)?m?/);
        if (matches) {
            const hours = parseInt(matches[1]) || 0;
            const minutes = parseInt(matches[2]) || 0;
            return (hours * 60) + minutes;
        }
        return parseInt(playtime) || 0;
    }

    sortByRating() {
        const ratingColumn = this.columns.find(col => col.type === 'rating');
        if (!ratingColumn) return;

        this.items.sort((a, b) => {
            const ratingA = parseInt(a.values[ratingColumn.name]) || 0;
            const ratingB = parseInt(b.values[ratingColumn.name]) || 0;
            return ratingB - ratingA; // Highest first
        });

        this.renderItemsTable();
        this.showNotification('List sorted by rating (highest first)', 'success');
    }

    sortByDate() {
        const dateColumn = this.columns.find(col => col.type === 'date');
        if (!dateColumn) return;

        this.items.sort((a, b) => {
            const dateA = new Date(a.values[dateColumn.name] || '1900-01-01');
            const dateB = new Date(b.values[dateColumn.name] || '1900-01-01');
            return dateB - dateA; // Newest first
        });

        this.renderItemsTable();
        this.showNotification('List sorted by completion date (newest first)', 'success');
    }

    showStatusOverview() {
        const statusColumn = this.columns.find(col => col.type === 'status');
        if (!statusColumn) return;

        const statusCount = {};
        this.items.forEach(item => {
            const status = item.values[statusColumn.name] || 'Not Set';
            statusCount[status] = (statusCount[status] || 0) + 1;
        });

        let message = 'Status Overview:\n';
        Object.entries(statusCount).forEach(([status, count]) => {
            message += `${status}: ${count} items\n`;
        });

        alert(message); // Using alert for now, could be enhanced with a proper modal
    }

    showRatingDistribution() {
        const ratingColumn = this.columns.find(col => col.type === 'rating');
        if (!ratingColumn) return;

        const ratingCount = {};
        for (let i = 1; i <= 10; i++) {
            ratingCount[i] = 0;
        }

        this.items.forEach(item => {
            const rating = parseInt(item.values[ratingColumn.name]);
            if (rating >= 1 && rating <= 10) {
                ratingCount[rating]++;
            }
        });

        let message = 'Rating Distribution:\n';
        for (let i = 10; i >= 1; i--) {
            const count = ratingCount[i];
            if (count > 0) {
                message += `${i}/10: ${count} items ${'★'.repeat(Math.min(count, 10))}\n`;
            }
        }

        alert(message); // Using alert for now, could be enhanced with a proper modal
    }

    showCompletionTimeline() {
        const dateColumn = this.columns.find(col => col.type === 'date');
        if (!dateColumn) return;

        const itemsByMonth = {};
        this.items.forEach(item => {
            const date = item.values[dateColumn.name];
            if (date) {
                const monthKey = new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
                if (!itemsByMonth[monthKey]) {
                    itemsByMonth[monthKey] = [];
                }
                itemsByMonth[monthKey].push(item.title);
            }
        });

        let message = 'Completion Timeline:\n';
        Object.entries(itemsByMonth)
            .sort(([a], [b]) => new Date(a) - new Date(b))
            .forEach(([month, items]) => {
                message += `${month}: ${items.length} items\n`;
            });

        alert(message); // Using alert for now, could be enhanced with a proper modal
    }

    // Sub Lists Wizard System
    showSubListsModal() {
        // Reset wizard to intro step (step 0)
        this.currentSubListStep = 0;
        this.selectedParentList = null;
        this.selectedFilterColumn = null;
        
        // Populate parent list dropdown
        const select = document.getElementById('parentListSelect');
        select.innerHTML = '<option value="">Choose a list to filter...</option>';
        
        this.lists.forEach(list => {
            if (!list.is_sublist) { // Only show non-sublists as parents
                const option = document.createElement('option');
                option.value = list.id;
                option.textContent = list.name;
                select.appendChild(option);
            }
        });
        
        // Reset form fields
        document.getElementById('sublistName').value = '';
        document.getElementById('parentListSelect').value = '';
        document.getElementById('filterColumnSelect').value = '';
        document.getElementById('filterValue').value = '';
        document.getElementById('autoUpdateCheckbox').checked = true;
        
        this.updateSubListWizardStep(0);
        this.showModal('subListsModal');
    }
    
    updateSubListWizardStep(step) {
        this.currentSubListStep = step;
        
        // Hide all steps
        document.querySelectorAll('.sublist-step').forEach(s => s.style.display = 'none');
        
        // Show current step
        document.getElementById(`sublistStep${step}`).style.display = 'block';
        
        // Update button visibility
        const prevBtn = document.getElementById('sublistPrevBtn');
        const nextBtn = document.getElementById('sublistNextBtn');
        const createBtn = document.getElementById('sublistCreateBtn');
        
        prevBtn.style.display = step > 0 ? 'inline-block' : 'none';
        nextBtn.style.display = step < 3 ? 'inline-block' : 'none';
        createBtn.style.display = step === 3 ? 'inline-block' : 'none';
    }
    
    async subListWizardNext() {
        // Validate current step before proceeding
        if (this.currentSubListStep === 0) {
            // Intro step - just move to step 1
            this.updateSubListWizardStep(1);
        } else if (this.currentSubListStep === 1) {
            const name = document.getElementById('sublistName').value.trim();
            const parentListId = document.getElementById('parentListSelect').value;
            
            if (!name) {
                this.showError('Please enter a name for the sub list');
                return;
            }
            
            if (!parentListId) {
                this.showError('Please select a parent list');
                return;
            }
            
            this.selectedParentList = parseInt(parentListId);
            await this.loadParentListColumns(parentListId);
            this.updateSubListWizardStep(2);
        } else if (this.currentSubListStep === 2) {
            const filterColumnId = document.getElementById('filterColumnSelect').value;
            
            if (!filterColumnId) {
                this.showError('Please select a column to filter by');
                return;
            }
            
            const column = this.tempParentColumns.find(c => c.id === parseInt(filterColumnId));
            
            // Check if this is a date column with range filtering
            if (column && column.type === 'date') {
                const dateStart = document.getElementById('filterDateStart').value;
                const dateEnd = document.getElementById('filterDateEnd').value;
                
                if (!dateStart && !dateEnd) {
                    this.showError('Please select at least a start or end date');
                    return;
                }
            } else {
                // Regular filter validation
                const filterValue = document.getElementById('filterValue').value.trim();
                
                if (!filterValue) {
                    this.showError('Please enter a filter value');
                    return;
                }
            }
            
            this.selectedFilterColumn = parseInt(filterColumnId);
            await this.loadColumnsForSelection();
            this.updateSubListWizardStep(3);
        }
    }
    
    subListWizardPrev() {
        if (this.currentSubListStep > 1) {
            this.updateSubListWizardStep(this.currentSubListStep - 1);
        }
    }
    
    async loadParentListColumns(parentListId) {
        if (!parentListId) return;
        
        try {
            const response = await fetch(`/api/lists/${parentListId}/columns`);
            if (!response.ok) throw new Error('Failed to load columns');
            
            const columns = await response.json();
            const select = document.getElementById('filterColumnSelect');
            select.innerHTML = '<option value="">Choose a column...</option>';
            
            columns.forEach(col => {
                const option = document.createElement('option');
                option.value = col.id;
                option.textContent = `${col.name} (${this.getColumnTypeLabel(col.type)})`;
                select.appendChild(option);
            });
            
            // Store columns for later use
            this.tempParentColumns = columns;
        } catch (error) {
            console.error('Error loading columns:', error);
            this.showError('Failed to load columns from parent list');
        }
    }
    
    handleFilterColumnChange(filterColumnId) {
        const regularGroup = document.getElementById('regularFilterGroup');
        const dateRangeGroup = document.getElementById('dateRangeFilterGroup');
        
        // Safety check: ensure elements exist
        if (!regularGroup || !dateRangeGroup) return;
        
        if (!filterColumnId) {
            // Hide both filter groups if no column selected
            regularGroup.style.display = 'none';
            dateRangeGroup.style.display = 'none';
            return;
        }
        
        const column = this.tempParentColumns.find(c => c.id === parseInt(filterColumnId));
        if (!column) return;
        
        // Check if this is a date column
        if (column.type === 'date') {
            // Show date range inputs, hide regular filter
            regularGroup.style.display = 'none';
            dateRangeGroup.style.display = 'block';
            // Clear regular filter value
            const filterValue = document.getElementById('filterValue');
            if (filterValue) filterValue.value = '';
        } else {
            // Show regular filter, hide date range
            regularGroup.style.display = 'block';
            dateRangeGroup.style.display = 'none';
            // Clear date range values
            const dateStart = document.getElementById('filterDateStart');
            const dateEnd = document.getElementById('filterDateEnd');
            if (dateStart) dateStart.value = '';
            if (dateEnd) dateEnd.value = '';
            // Load suggestions for non-date columns
            this.loadFilterValueSuggestions(filterColumnId);
        }
    }
    
    async loadFilterValueSuggestions(filterColumnId) {
        if (!filterColumnId || !this.selectedParentList) return;
        
        try {
            const response = await fetch(`/api/lists/${this.selectedParentList}/items`);
            if (!response.ok) throw new Error('Failed to load items');
            
            const items = await response.json();
            const column = this.tempParentColumns.find(c => c.id === parseInt(filterColumnId));
            if (!column) return;
            
            // Extract unique values for this column
            const uniqueValues = new Set();
            items.forEach(item => {
                const value = item.values[column.name];
                if (value) {
                    uniqueValues.add(value);
                }
            });
            
            // Populate datalist
            const datalist = document.getElementById('filterValueSuggestions');
            datalist.innerHTML = '';
            uniqueValues.forEach(value => {
                const option = document.createElement('option');
                option.value = value;
                datalist.appendChild(option);
            });
        } catch (error) {
            console.error('Error loading filter values:', error);
        }
    }
    
    async loadColumnsForSelection() {
        const container = document.getElementById('columnsCheckboxes');
        container.innerHTML = '';
        
        if (!this.tempParentColumns || this.tempParentColumns.length === 0) {
            container.innerHTML = '<p>No columns available</p>';
            return;
        }
        
        this.tempParentColumns.forEach(col => {
            const label = document.createElement('label');
            label.className = 'column-checkbox-label';
            
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.name = 'includeColumn';
            checkbox.value = col.id;
            checkbox.checked = true; // Select all by default
            
            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(` ${col.name} (${this.getColumnTypeLabel(col.type)})`));
            
            container.appendChild(label);
        });
    }
    
    async createSubList() {
        const name = document.getElementById('sublistName').value.trim();
        const parentListId = this.selectedParentList;
        const filterColumnId = this.selectedFilterColumn;
        const autoUpdate = document.getElementById('autoUpdateCheckbox').checked;
        
        // Get selected column IDs
        const selectedColumns = Array.from(
            document.querySelectorAll('input[name="includeColumn"]:checked')
        ).map(cb => parseInt(cb.value));
        
        if (selectedColumns.length === 0) {
            this.showError('Please select at least one column to include');
            return;
        }
        
        // Determine if this is a date range filter
        const column = this.tempParentColumns.find(c => c.id === filterColumnId);
        let filterValue, dateStart, dateEnd;
        
        if (column && column.type === 'date') {
            dateStart = document.getElementById('filterDateStart').value;
            dateEnd = document.getElementById('filterDateEnd').value;
            // For date ranges, we'll store a special format
            filterValue = `${dateStart || 'NONE'}:${dateEnd || 'NONE'}`;
        } else {
            filterValue = document.getElementById('filterValue').value.trim();
        }
        
        try {
            const response = await fetch('/api/sublists', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name,
                    parent_list_id: parentListId,
                    filter_column_id: filterColumnId,
                    filter_value: filterValue,
                    include_column_ids: selectedColumns,
                    auto_update: autoUpdate
                })
            });
            
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to create sub list');
            }
            
            const result = await response.json();
            this.showNotification('Sub list created successfully!', 'success');
            this.closeModal(document.getElementById('subListsModal'));
            
            // Refresh lists and select the new sublist
            await this.loadLists();
            this.selectList(result.id);
        } catch (error) {
            console.error('Error creating sub list:', error);
            this.showError(error.message || 'Failed to create sub list');
        }
    }
    
    async refreshSublist() {
        if (!this.currentList || !this.currentList.is_sublist) return;
        
        try {
            this.setLoading(true);
            const response = await fetch(`/api/sublists/${this.currentList.id}/sync`, {
                method: 'POST'
            });
            
            if (!response.ok) {
                throw new Error('Failed to refresh sublist');
            }
            
            this.showNotification('Sub list refreshed!', 'success');
            
            // Reload items to show updated data
            await this.loadLists();
            await this.loadItems();
        } catch (error) {
            console.error('Error refreshing sublist:', error);
            this.showError('Failed to refresh sublist: ' + error.message);
        } finally {
            this.setLoading(false);
        }
    }

    // Utility method for debugging
    getAppState() {
        return {
            currentList: this.currentList,
            lists: this.lists,
            columns: this.columns,
            items: this.items,
            isLoading: this.isLoading,
            features: this.features
        };
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing Pile of Fame app...');
    window.app = new PileOfFameApp();
    
    // Make app state available for debugging
    window.getAppState = () => window.app.getAppState();
});

// Handle app errors
window.addEventListener('error', (event) => {
    console.error('Unhandled error:', event.error);
    if (window.app) {
        window.app.showError('An unexpected error occurred. Please try refreshing the application.');
    }
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    if (window.app) {
        window.app.showError('An unexpected error occurred. Please try refreshing the application.');
    }
});
