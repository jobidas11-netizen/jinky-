/**
 * Remindly - Main Application Logic
 * Handles task management, reminders, notifications, and UI interactions
 */

// Application state
const RECENT_EDIT_TTL = 2 * 60 * 1000; // 2 minutes
const NOTIFICATION_PERMISSION_KEY = 'remindly_notification_permission';
const RECENT_EDITS_KEY = 'remindly_recent_edits';

const state = {
    tasks: [],
    currentFilter: 'all',
    searchQuery: '',
    soundEnabled: true,
    theme: 'light',
    highContrast: false,
    reminderCheckInterval: null,
    notifiedTasks: new Set(), // Track tasks that have been notified to prevent duplicates
    editingTaskId: null
};

// DOM elements
const elements = {
    taskForm: document.getElementById('task-form'),
    taskTitle: document.getElementById('task-title'),
    taskDescription: document.getElementById('task-description'),
    taskDate: document.getElementById('task-date'),
    taskTime: document.getElementById('task-time'),
    taskRecurring: document.getElementById('task-recurring'),
    taskList: document.getElementById('task-list'),
    emptyState: document.getElementById('empty-state'),
    searchInput: document.getElementById('search-input'),
    filterButtons: document.querySelectorAll('.filter-btn'),
    statsText: document.getElementById('stats-text'),
    reminderModal: document.getElementById('reminder-modal'),
    reminderTitle: document.getElementById('reminder-title'),
    reminderMessage: document.getElementById('reminder-message'),
    reminderOpenTask: document.getElementById('reminder-open-task'),
    reminderSnooze5: document.getElementById('reminder-snooze-5'),
    reminderSnooze10: document.getElementById('reminder-snooze-10'),
    reminderSnooze30: document.getElementById('reminder-snooze-30'),
    reminderDismiss: document.getElementById('reminder-dismiss'),
    editModal: document.getElementById('edit-modal'),
    editForm: document.getElementById('edit-form'),
    editTitleInput: document.getElementById('edit-title-input'),
    editDescription: document.getElementById('edit-description'),
    editDate: document.getElementById('edit-date'),
    editTime: document.getElementById('edit-time'),
    editRecurring: document.getElementById('edit-recurring'),
    editCancel: document.getElementById('edit-cancel'),
    cancelTaskForm: document.getElementById('cancel-task-form'),
    themeToggle: document.getElementById('theme-toggle'),
    soundToggle: document.getElementById('sound-toggle'),
    alarmSound: document.getElementById('alarm-sound'),
    fab: document.getElementById('fab'),
    addTaskModal: document.getElementById('add-task-modal')
};

// Recent edit helpers (persist across reloads)
function getRecentEdits() {
    try {
        const stored = localStorage.getItem(RECENT_EDITS_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch (error) {
        console.error('Failed to read recent edits from storage', error);
        return {};
    }
}

function saveRecentEdits(edits) {
    try {
        localStorage.setItem(RECENT_EDITS_KEY, JSON.stringify(edits));
    } catch (error) {
        console.error('Failed to store recent edits', error);
    }
}

function markTaskRecentlyEdited(taskId) {
    if (!taskId) return;
    const edits = getRecentEdits();
    edits[taskId] = Date.now();
    saveRecentEdits(edits);
}

function isTaskRecentlyEdited(taskId) {
    if (!taskId) return false;
    const edits = getRecentEdits();
    const timestamp = edits[taskId];
    if (!timestamp) return false;
    const stillRecent = Date.now() - timestamp < RECENT_EDIT_TTL;
    if (!stillRecent) {
        delete edits[taskId];
        saveRecentEdits(edits);
    }
    return stillRecent;
}

function cleanupRecentEdits() {
    const edits = getRecentEdits();
    let changed = false;
    Object.entries(edits).forEach(([taskId, timestamp]) => {
        if (Date.now() - timestamp >= RECENT_EDIT_TTL) {
            delete edits[taskId];
            changed = true;
        }
    });
    if (changed) {
        saveRecentEdits(edits);
    }
}

// Current reminder being shown
let currentReminderTask = null;

/**
 * Initialize the application
 */
async function init() {
    // Load saved preferences
    loadPreferences();
    
    // Initialize database
    await initDB();
    console.log('Database initialized - data will persist locally');
    
    // Clean up expired recent edits
    cleanupRecentEdits();

    // Request notification permission
    await requestNotificationPermission();
    
    // Load tasks from local storage
    await loadTasks();
    console.log(`Loaded ${state.tasks.length} tasks from local storage`);
    
    // Set up event listeners
    setupEventListeners();
    
    // Start reminder checker
    startReminderChecker();
    
    // Apply theme
    applyTheme();
    
    // Preload audio for better performance
    if (elements.alarmSound) {
        elements.alarmSound.load();
        console.log('Ringtone audio preloaded');
        applySoundPreference();
    }
    
    console.log('Remindly initialized - all data saved locally');
}

/**
 * Load user preferences from localStorage
 */
function loadPreferences() {
    const savedTheme = localStorage.getItem('remindly_theme');
    const savedContrast = localStorage.getItem('remindly_highContrast');
    const savedSound = localStorage.getItem('remindly_soundEnabled');
    
    if (savedTheme) state.theme = savedTheme;
    if (savedContrast === 'true') state.highContrast = true;
    if (savedSound === 'false') state.soundEnabled = false;
}

/**
 * Save user preferences to localStorage
 */
function savePreferences() {
    localStorage.setItem('remindly_theme', state.theme);
    localStorage.setItem('remindly_highContrast', state.highContrast.toString());
    localStorage.setItem('remindly_soundEnabled', state.soundEnabled.toString());
}

/**
 * Request notification permission
 */
async function requestNotificationPermission() {
    if (!('Notification' in window)) {
        console.log('Notifications not supported in this browser');
        return;
    }
    
    const storedPermission = localStorage.getItem(NOTIFICATION_PERMISSION_KEY);
    
    // Check if permission was already granted or denied
    if (Notification.permission === 'granted') {
        localStorage.setItem(NOTIFICATION_PERMISSION_KEY, 'granted');
        console.log('Notification permission already granted');
        return;
    }
    
    if (Notification.permission === 'denied' || storedPermission === 'denied') {
        localStorage.setItem(NOTIFICATION_PERMISSION_KEY, 'denied');
        console.log('Notification permission was denied. Enable it in browser settings.');
        return;
    }
    
    // Only request if permission is 'default' (not yet asked)
    if (Notification.permission === 'default' && storedPermission !== 'denied') {
        try {
            const permission = await Notification.requestPermission();
            localStorage.setItem(NOTIFICATION_PERMISSION_KEY, permission);
            if (permission === 'granted') {
                console.log('Notification permission granted');
            } else {
                console.log('Notification permission denied');
            }
        } catch (error) {
            console.error('Error requesting notification permission:', error);
        }
    }
}

/**
 * Load all tasks from database
 */
async function loadTasks() {
    try {
        state.tasks = await getAllTasks();
        renderTasks();
        updateStats();
    } catch (error) {
        console.error('Error loading tasks:', error);
    }
}

/**
 * Set up all event listeners
 */
function setupEventListeners() {
    // Task form submission
    elements.taskForm.addEventListener('submit', handleAddTask);
    
    // Search input
    elements.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.toLowerCase().trim();
        renderTasks();
    });
    
    // Clear search on Escape
    elements.searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            elements.searchInput.value = '';
            state.searchQuery = '';
            renderTasks();
            elements.searchInput.blur();
        }
    });
    
    // Filter buttons
    elements.filterButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const button = e.target.closest('.filter-btn') || btn;
            const filter = button?.dataset.filter;
            if (filter) {
                setFilter(filter);
            }
        });
    });
    
    // Reminder modal actions
    elements.reminderOpenTask.addEventListener('click', async () => {
        stopAlarm(); // Stop ringtone when user interacts
        if (currentReminderTask) {
            clearReminderKeyForTask(currentReminderTask);
            await markTaskAsCompleted(currentReminderTask.id);
            closeReminderModal();
            editTask(currentReminderTask.id);
        }
    });
    
    elements.reminderSnooze5.addEventListener('click', () => {
        stopAlarm(); // Stop ringtone when user snoozes
        snoozeReminder(5);
    });
    elements.reminderSnooze10.addEventListener('click', () => {
        stopAlarm(); // Stop ringtone when user snoozes
        snoozeReminder(10);
    });
    elements.reminderSnooze30.addEventListener('click', () => {
        stopAlarm(); // Stop ringtone when user snoozes
        snoozeReminder(30);
    });
    elements.reminderDismiss.addEventListener('click', () => {
        stopAlarm(); // Stop ringtone when user dismisses
        dismissReminder();
    });
    
    // Edit modal
    elements.editForm.addEventListener('submit', handleUpdateTask);
    elements.editCancel.addEventListener('click', closeEditModal);
    
    // Modal close buttons
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            if (modal.id === 'reminder-modal') {
                stopAlarm(); // Stop ringtone when closing reminder modal
                closeReminderModal();
            } else if (modal.id === 'edit-modal') {
                closeEditModal();
            } else if (modal.id === 'add-task-modal') {
                closeAddTaskModal();
            }
        });
    });
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboard);
    
    // Handle Esc key for add task modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && elements.addTaskModal && !elements.addTaskModal.classList.contains('hidden')) {
            closeAddTaskModal();
        }
    });
    
    // Theme toggles
    elements.themeToggle.addEventListener('click', toggleTheme);
    elements.soundToggle.addEventListener('click', toggleSound);
    
    // Floating Action Button (FAB)
    elements.fab.addEventListener('click', openAddTaskModal);
    
    // Cancel button for add task modal
    if (elements.cancelTaskForm) {
        elements.cancelTaskForm.addEventListener('click', closeAddTaskModal);
    }
    
    // Close add task modal when clicking overlay
    if (elements.addTaskModal) {
        const overlay = elements.addTaskModal.querySelector('.modal-overlay');
        if (overlay) {
            overlay.addEventListener('click', closeAddTaskModal);
        }
    }
    
    // Update sound button icon
    updateSoundButtonIcon();
    
    // Update theme toggle icon
    updateThemeToggleIcon();
}

/**
 * Handle keyboard shortcuts
 */
function handleKeyboard(e) {
    // Focus trap in modals
    if (e.key === 'Tab') {
        trapFocus(e);
    }
}

/**
 * Focus trap for modals
 */
function trapFocus(e) {
    const activeModal = document.querySelector('.modal:not(.hidden)');
    if (!activeModal) return;
    
    const focusableElements = activeModal.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    
    if (e.shiftKey && document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
    } else if (!e.shiftKey && document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
    }
}

/**
 * Handle add task form submission
 */
async function handleAddTask(e) {
    e.preventDefault();
    
    const title = elements.taskTitle.value.trim();
    if (!title) return;
    
    const description = elements.taskDescription.value.trim();
    const date = elements.taskDate.value;
    const time = elements.taskTime.value;
    const recurring = elements.taskRecurring.value || null;
    
    // Combine date and time into ISO string
    let dueAt = null;
    if (date) {
        if (time) {
            dueAt = new Date(`${date}T${time}`).toISOString();
        } else {
            dueAt = new Date(`${date}T23:59:59`).toISOString();
        }
    }
    
    const task = {
        title,
        description,
        dueAt,
        recurring,
        completed: false
    };
    
    try {
        const newTask = await addTask(task);
        console.log('Task saved to local storage:', newTask);
        elements.taskForm.reset();
        await loadTasks();
        
        // Close the modal after adding
        closeAddTaskModal();
    } catch (error) {
        console.error('Error adding task:', error);
        alert('Failed to add task. Please try again.');
    }
}

/**
 * Open add task modal (FAB click)
 */
function openAddTaskModal() {
    if (elements.addTaskModal) {
        elements.addTaskModal.classList.remove('hidden');
        elements.addTaskModal.setAttribute('aria-hidden', 'false');
        elements.fab.classList.add('active');
        document.body.style.overflow = 'hidden';
        // Focus on title input
        setTimeout(() => {
            elements.taskTitle.focus();
        }, 100);
    }
}

/**
 * Close add task modal
 */
function closeAddTaskModal() {
    if (elements.addTaskModal) {
        elements.addTaskModal.classList.add('hidden');
        elements.addTaskModal.setAttribute('aria-hidden', 'true');
        elements.fab.classList.remove('active');
        document.body.style.overflow = '';
        // Reset form
        elements.taskForm.reset();
    }
}

/**
 * Handle update task form submission
 */
async function handleUpdateTask(e) {
    e.preventDefault();
    
    if (!state.editingTaskId) return;
    
    const title = elements.editTitleInput.value.trim();
    if (!title) return;
    
    const description = elements.editDescription.value.trim();
    const date = elements.editDate.value;
    const time = elements.editTime.value;
    const recurring = elements.editRecurring.value || null;
    
    let dueAt = null;
    if (date) {
        if (time) {
            dueAt = new Date(`${date}T${time}`).toISOString();
        } else {
            dueAt = new Date(`${date}T23:59:59`).toISOString();
        }
    }
    
    try {
        // Update task and clear lastNotified so it can be notified again if due date changed
        const updatedTask = await updateTask(state.editingTaskId, {
            title,
            description,
            dueAt,
            recurring,
            lastNotified: null // Clear last notification so it can trigger again if needed
        });
        console.log('Task updated and saved to local storage:', updatedTask);
        
        // Mark this task as recently edited to prevent immediate reminder trigger
        markTaskRecentlyEdited(state.editingTaskId);
        
        closeEditModal();
        await loadTasks();
    } catch (error) {
        console.error('Error updating task:', error);
        alert('Failed to update task. Please try again.');
    }
}

/**
 * Set active filter
 */
function setFilter(filter) {
    state.currentFilter = filter;
    
    elements.filterButtons.forEach(btn => {
        const isActive = btn.dataset.filter === filter;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', isActive);
    });
    
    renderTasks();
}

/**
 * Render tasks based on current filter and search
 */
function renderTasks() {
    let filtered = [...state.tasks];
    
    // Apply status filter first
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    switch (state.currentFilter) {
        case 'today':
            filtered = filtered.filter(task => {
                if (!task.dueAt) return false;
                const dueDate = new Date(task.dueAt);
                // Compare just the date part (ignore time)
                const dueDateOnly = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
                const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
                return dueDateOnly.getTime() === todayOnly.getTime();
            });
            break;
        case 'overdue':
            filtered = filtered.filter(task => {
                if (!task.dueAt || task.completed) return false;
                const dueDate = new Date(task.dueAt);
                // Compare just the date part for overdue (past dates)
                const dueDateOnly = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
                const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
                // Task is overdue if due date is before today
                return dueDateOnly.getTime() < todayOnly.getTime();
            });
            break;
        case 'completed':
            filtered = filtered.filter(task => task.completed === true);
            break;
        // 'all' case - no filter needed, show all tasks
    }
    
    // Apply search filter after status filter
    if (state.searchQuery) {
        const query = state.searchQuery.toLowerCase().trim();
        filtered = filtered.filter(task => 
            task.title.toLowerCase().includes(query) ||
            (task.description && task.description.toLowerCase().includes(query))
        );
    }
    
    // Sort: incomplete first, then by due date
    filtered.sort((a, b) => {
        if (a.completed !== b.completed) {
            return a.completed ? 1 : -1;
        }
        if (!a.dueAt && !b.dueAt) return 0;
        if (!a.dueAt) return 1;
        if (!b.dueAt) return -1;
        return new Date(a.dueAt) - new Date(b.dueAt);
    });
    
    // Render
    elements.taskList.innerHTML = '';
    
    if (filtered.length === 0) {
        elements.emptyState.style.display = 'block';
        elements.taskList.style.display = 'none';
    } else {
        elements.emptyState.style.display = 'none';
        elements.taskList.style.display = 'block';
        
        filtered.forEach(task => {
            const li = createTaskElement(task);
            elements.taskList.appendChild(li);
        });
    }
}

/**
 * Create a task list item element
 */
function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = `task-item ${task.completed ? 'completed' : ''}`;
    li.setAttribute('role', 'listitem');
    
    // Stop ringtone when interacting with the task item (excluding action buttons/checkbox)
    li.addEventListener('click', (e) => {
        const clickedAction = e.target.closest('.task-actions');
        if (!clickedAction && e.target.type !== 'checkbox') {
            stopAlarm();
        }
    });
    
    
    const now = new Date();
    const dueDate = task.dueAt ? new Date(task.dueAt) : null;
    const isOverdue = dueDate && dueDate < now && !task.completed;
    const isDueSoon = dueDate && !task.completed && 
        dueDate > now && dueDate.getTime() - now.getTime() < 2 * 60 * 60 * 1000; // 2 hours
    
    if (isOverdue) li.classList.add('overdue');
    if (isDueSoon) li.classList.add('due-soon');
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`);
    checkbox.addEventListener('change', () => toggleTaskComplete(task.id));
    
    const content = document.createElement('div');
    content.className = 'task-content';
    
    const title = document.createElement('h3');
    title.className = 'task-title';
    title.textContent = task.title;
    
    const meta = document.createElement('div');
    meta.className = 'task-meta';
    
    if (task.description) {
        const desc = document.createElement('p');
        desc.className = 'task-description';
        desc.textContent = task.description;
        content.appendChild(desc);
    }
    
    if (dueDate) {
        const due = document.createElement('span');
        due.className = 'task-due';
        const dateStr = formatDate(dueDate);
        const timeStr = formatTime(dueDate);
        due.textContent = `${dateStr} ${timeStr}`;
        if (isOverdue) {
            due.classList.add('overdue-badge');
            due.textContent = `⚠️ ${due.textContent} (Overdue)`;
        } else if (isDueSoon) {
            due.classList.add('soon-badge');
            due.textContent = `⏰ ${due.textContent} (Soon)`;
        }
        meta.appendChild(due);
    }
    
    if (task.recurring) {
        const recurring = document.createElement('span');
        recurring.className = 'task-recurring';
        recurring.textContent = `🔄 ${task.recurring}`;
        meta.appendChild(recurring);
    }
    
    content.appendChild(title);
    content.appendChild(meta);
    
    const actions = document.createElement('div');
    actions.className = 'task-actions';
    
    const editBtn = document.createElement('button');
    editBtn.className = 'btn-icon';
    editBtn.innerHTML = '✏️';
    editBtn.setAttribute('aria-label', `Edit task "${task.title}"`);
    editBtn.title = 'Edit';
    editBtn.addEventListener('click', () => {
        stopAlarm(); // Stop ringtone when editing task
        editTask(task.id);
    });
    
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-icon';
    deleteBtn.innerHTML = '🗑️';
    deleteBtn.setAttribute('aria-label', `Delete task "${task.title}"`);
    deleteBtn.title = 'Delete';
    deleteBtn.addEventListener('click', () => {
        stopAlarm(); // Stop ringtone when deleting task
        deleteTaskConfirm(task.id);
    });
    
    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);
    
    li.appendChild(checkbox);
    li.appendChild(content);
    li.appendChild(actions);
    
    return li;
}

/**
 * Format date for display
 */
function formatDate(date) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const taskDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    
    if (taskDate.getTime() === today.getTime()) {
        return 'Today';
    }
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (taskDate.getTime() === tomorrow.getTime()) {
        return 'Tomorrow';
    }
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
}

/**
 * Format time for display
 */
function formatTime(date) {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

/**
 * Toggle task completion status
 */
async function toggleTaskComplete(id) {
    try {
        const task = await getTask(id);
        await updateTask(id, { completed: !task.completed });
        await loadTasks();
    } catch (error) {
        console.error('Error toggling task:', error);
    }
}

/**
 * Edit a task
 */
async function editTask(id) {
    try {
        const task = await getTask(id);
        if (!task) return;
        
        state.editingTaskId = id;
        
        elements.editTitleInput.value = task.title;
        elements.editDescription.value = task.description || '';
        
        if (task.dueAt) {
            const dueDate = new Date(task.dueAt);
            elements.editDate.value = dueDate.toISOString().split('T')[0];
            const hours = String(dueDate.getHours()).padStart(2, '0');
            const minutes = String(dueDate.getMinutes()).padStart(2, '0');
            elements.editTime.value = `${hours}:${minutes}`;
        } else {
            elements.editDate.value = '';
            elements.editTime.value = '';
        }
        
        elements.editRecurring.value = task.recurring || '';
        
        openEditModal();
    } catch (error) {
        console.error('Error loading task for edit:', error);
    }
}

/**
 * Open edit modal
 */
function openEditModal() {
    // Make sure reminder modal is closed first
    if (elements.reminderModal && !elements.reminderModal.classList.contains('hidden')) {
        closeReminderModal();
    }
    
    elements.editModal.classList.remove('hidden');
    elements.editModal.setAttribute('aria-hidden', 'false');
    elements.editTitleInput.focus();
    document.body.style.overflow = 'hidden';
}

/**
 * Close edit modal
 */
function closeEditModal() {
    elements.editModal.classList.add('hidden');
    elements.editModal.setAttribute('aria-hidden', 'true');
    state.editingTaskId = null;
    document.body.style.overflow = '';
}

/**
 * Delete task with confirmation
 */
async function deleteTaskConfirm(id) {
    if (confirm('Are you sure you want to delete this task?')) {
        try {
            await deleteTask(id);
            await loadTasks();
        } catch (error) {
            console.error('Error deleting task:', error);
            alert('Failed to delete task. Please try again.');
        }
    }
}

/**
 * Update stats badge
 */
function updateStats() {
    const total = state.tasks.length;
    const completed = state.tasks.filter(t => t.completed).length;
    const now = new Date();
    const overdue = state.tasks.filter(t => 
        t.dueAt && new Date(t.dueAt) < now && !t.completed
    ).length;
    const dueSoon = state.tasks.filter(t => {
        if (!t.dueAt || t.completed) return false;
        const dueDate = new Date(t.dueAt);
        return dueDate > now && dueDate.getTime() - now.getTime() < 2 * 60 * 60 * 1000;
    }).length;
    
    let stats = [];
    if (total > 0) {
        stats.push(`${total} task${total !== 1 ? 's' : ''}`);
        if (completed > 0) stats.push(`${completed} completed`);
        if (overdue > 0) stats.push(`⚠️ ${overdue} overdue`);
        if (dueSoon > 0) stats.push(`⏰ ${dueSoon} due soon`);
    } else {
        stats.push('No tasks yet');
    }
    
    elements.statsText.textContent = stats.join(' • ');
}

/**
 * Start reminder checker interval
 */
function startReminderChecker() {
    // Check every 10 seconds
    state.reminderCheckInterval = setInterval(checkReminders, 10000);
    // Don't check immediately on page load - wait 5 seconds to avoid triggering old reminders
    // This gives time for the page to fully load and prevents false triggers
    setTimeout(() => {
        checkReminders();
    }, 5000);
}

/**
 * Check for due reminders
 */
async function checkReminders() {
    const now = new Date();
    
    for (const task of state.tasks) {
        if (task.completed) continue;
        if (!task.dueAt) continue;
        if (task.snoozedUntil && new Date(task.snoozedUntil) > now) continue;
        if (isTaskRecentlyEdited(task.id)) continue;
        
        const dueDate = new Date(task.dueAt);
        const timeDiff = dueDate.getTime() - now.getTime();
        
        // Only trigger reminder if due within the last 10 seconds OR upcoming within 10 seconds
        // Don't trigger if it's been more than 30 seconds overdue (already missed)
        // This prevents triggering for old overdue tasks on page load
        if (timeDiff <= 10000 && timeDiff >= -30000) {
            // Check if we've already notified for this task
            // Use lastNotified to prevent re-triggering on page reload
            if (task.lastNotified) {
                const lastNotified = new Date(task.lastNotified);
                const timeSinceNotification = now.getTime() - lastNotified.getTime();
                
                // If we notified within the last 30 minutes, skip
                // This prevents re-triggering on page reload for already-notified tasks
                if (timeSinceNotification < 1800000) {
                    continue;
                }
            }
            
            // Check in-memory set to prevent duplicate notifications in same session
            const reminderKey = `${task.id}-${dueDate.getTime()}`;
            if (state.notifiedTasks.has(reminderKey)) continue;
            
            // Mark as notified
            state.notifiedTasks.add(reminderKey);
            
            // Trigger reminder
            await triggerReminder(task);
            
            // Handle recurring tasks
            if (task.recurring) {
                await handleRecurringTask(task);
            }
        }
    }
}

/**
 * Trigger reminder for a task
 */
async function triggerReminder(task) {
    currentReminderTask = task;
    
    // Update last notified timestamp
    await updateTask(task.id, { lastNotified: new Date().toISOString() });
    
    // Show in-page modal
    showReminderModal(task);
    
    // Show native notification
    if ('Notification' in window && Notification.permission === 'granted') {
        try {
            const notification = new Notification('⏰ Reminder: ' + task.title, {
                body: task.description || `Task due: ${formatDate(new Date(task.dueAt))} ${formatTime(new Date(task.dueAt))}`,
                icon: '/assets/icon-192.png',
                badge: '/assets/icon-192.png',
                tag: `reminder-${task.id}`,
                requireInteraction: false
            });
            
            notification.onclick = () => {
                window.focus();
                closeReminderModal();
                editTask(task.id);
                notification.close();
            };
        } catch (error) {
            console.error('Error showing notification:', error);
        }
    }
    
    // Play alarm sound
    if (state.soundEnabled) {
        playAlarm();
    }
}

/**
 * Show reminder modal
 */
function showReminderModal(task) {
    const dueDate = task.dueAt ? new Date(task.dueAt) : null;
    const dateStr = dueDate ? `${formatDate(dueDate)} ${formatTime(dueDate)}` : 'No due date';
    
    elements.reminderMessage.textContent = `${task.title}${task.description ? `: ${task.description}` : ''}\nDue: ${dateStr}`;
    
    // Make sure edit modal is closed first
    if (elements.editModal && !elements.editModal.classList.contains('hidden')) {
        closeEditModal();
    }
    
    elements.reminderModal.classList.remove('hidden');
    elements.reminderModal.setAttribute('aria-hidden', 'false');
    elements.reminderOpenTask.focus();
    document.body.style.overflow = 'hidden';
}

/**
 * Close reminder modal
 */
function closeReminderModal() {
    stopAlarm(); // Stop ringtone when closing modal
    elements.reminderModal.classList.add('hidden');
    elements.reminderModal.setAttribute('aria-hidden', 'true');
    currentReminderTask = null;
    document.body.style.overflow = '';
}

/**
 * Snooze reminder
 */
async function snoozeReminder(minutes) {
    if (!currentReminderTask) return;
    
    const snoozeUntil = new Date(Date.now() + minutes * 60 * 1000);
    
    // Remove existing reminder key so it can trigger again
    if (currentReminderTask.dueAt) {
        const dueDate = new Date(currentReminderTask.dueAt);
        const reminderKey = `${currentReminderTask.id}-${dueDate.getTime()}`;
        state.notifiedTasks.delete(reminderKey);
    }
    
    await updateTask(currentReminderTask.id, { 
        dueAt: snoozeUntil.toISOString(),
        snoozedUntil: null,
        lastNotified: null
    });
    
    closeReminderModal();
    await loadTasks();
}

/**
 * Dismiss reminder
 */
async function dismissReminder() {
    if (!currentReminderTask) return;
    
    // Remove from notified set so it can trigger again if recurring
    clearReminderKeyForTask(currentReminderTask);
    await markTaskAsCompleted(currentReminderTask.id);
    closeReminderModal();
}

/**
 * Handle recurring task - update due date
 */
async function handleRecurringTask(task) {
    if (!task.recurring || !task.dueAt) return;
    
    const currentDue = new Date(task.dueAt);
    let newDue = new Date(currentDue);
    
    if (task.recurring === 'daily') {
        newDue.setDate(newDue.getDate() + 1);
    } else if (task.recurring === 'weekly') {
        newDue.setDate(newDue.getDate() + 7);
    }
    
    await updateTask(task.id, {
        dueAt: newDue.toISOString(),
        snoozedUntil: null,
        lastNotified: null
    });
    
    await loadTasks();
}

/**
 * Play alarm sound
 */
function playAlarm() {
    try {
        // Check if audio element exists
        if (!elements.alarmSound) {
            console.error('Audio element not found');
            return;
        }
        
        // Check if audio source is loaded
        if (elements.alarmSound.readyState === 0) {
            // Audio not loaded yet, try to load it
            elements.alarmSound.load();
        }
        
        // Reset to beginning
        elements.alarmSound.currentTime = 0;
        
        // Play the sound
        const playPromise = elements.alarmSound.play();
        
        if (playPromise !== undefined) {
            playPromise
                .then(() => {
                    // Sound played successfully
                    console.log('Ringtone played successfully');
                })
                .catch(err => {
                    // Auto-play was prevented - this is normal in some browsers
                    console.warn('Could not play ringtone automatically:', err);
                    console.log('This may require user interaction first');
                    
                    // Try to show a message to user (optional)
                    if (err.name === 'NotAllowedError') {
                        console.log('Browser blocked audio autoplay. User interaction required.');
                    }
                });
        }
    } catch (error) {
        console.error('Error playing ringtone:', error);
    }
}

/**
 * Stop alarm sound
 */
function stopAlarm() {
    try {
        if (elements.alarmSound) {
            elements.alarmSound.pause();
            elements.alarmSound.currentTime = 0;
            console.log('Ringtone stopped');
        }
    } catch (error) {
        console.error('Error stopping ringtone:', error);
    }
}

/**
 * Apply current sound preference to audio element
 */
function applySoundPreference() {
    if (!elements.alarmSound) return;
    elements.alarmSound.muted = !state.soundEnabled;
    if (!state.soundEnabled) {
        stopAlarm();
    }
}

/**
 * Clear reminder key helper
 */
function clearReminderKeyForTask(task) {
    if (!task || !task.dueAt) return;
    const dueDate = new Date(task.dueAt);
    const reminderKey = `${task.id}-${dueDate.getTime()}`;
    state.notifiedTasks.delete(reminderKey);
}

/**
 * Mark a task as completed
 */
async function markTaskAsCompleted(taskId) {
    if (!taskId) return;
    try {
        await updateTask(taskId, { completed: true, snoozedUntil: null, lastNotified: null });
        await loadTasks();
    } catch (error) {
        console.error('Error marking task as completed:', error);
    }
}

/**
 * Toggle theme
 */
function toggleTheme() {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    applyTheme();
    savePreferences();
}

/**
 * Toggle high contrast
 */
function toggleContrast() {
    state.highContrast = !state.highContrast;
    document.body.classList.toggle('high-contrast', state.highContrast);
    savePreferences();
}

/**
 * Toggle sound
 */
function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    updateSoundButtonIcon();
    applySoundPreference();
    savePreferences();
}

/**
 * Update sound button icon
 */
function updateSoundButtonIcon() {
    if (!elements.soundToggle) return;
    const label = state.soundEnabled ? 'Disable alarm sound' : 'Enable alarm sound';
    elements.soundToggle.textContent = state.soundEnabled ? '🔊' : '🔇';
    elements.soundToggle.setAttribute('aria-label', label);
    elements.soundToggle.setAttribute('title', label);
}

/**
 * Update theme toggle icon
 */
function updateThemeToggleIcon() {
    elements.themeToggle.textContent = state.theme === 'dark' ? '☀️' : '🌙';
    elements.themeToggle.setAttribute('aria-label', state.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    elements.themeToggle.setAttribute('title', state.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}

/**
 * Apply theme to document
 */
function applyTheme() {
    // Remove all theme classes
    document.body.classList.remove('light-theme', 'dark-theme', 'high-contrast');
    
    // Add appropriate theme class
    if (state.theme === 'dark') {
        document.body.classList.add('dark-theme');
    }
    // Light theme is default (no class needed)
    
    // Add high contrast if enabled
    if (state.highContrast) {
        document.body.classList.add('high-contrast');
    }
    
    // Update theme toggle icon
    updateThemeToggleIcon();
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

