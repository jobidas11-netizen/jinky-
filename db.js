/**
 * IndexedDB wrapper with localStorage fallback
 * Provides promise-based CRUD operations for tasks
 */

const DB_NAME = 'RemindlyDB';
const DB_VERSION = 1;
const STORE_NAME = 'tasks';

let db = null;
let useIndexedDB = true;

/**
 * Initialize IndexedDB, fallback to localStorage if unavailable
 */
async function initDB() {
    return new Promise((resolve, reject) => {
        if (!('indexedDB' in window)) {
            console.warn('IndexedDB not supported, using localStorage fallback');
            useIndexedDB = false;
            resolve();
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => {
            console.error('IndexedDB error:', request.error);
            useIndexedDB = false;
            resolve(); // Fallback to localStorage
        };

        request.onsuccess = () => {
            db = request.result;
            console.log('IndexedDB initialized');
            resolve();
        };

        request.onupgradeneeded = (event) => {
            const database = event.target.result;
            
            // Create object store if it doesn't exist
            if (!database.objectStoreNames.contains(STORE_NAME)) {
                const objectStore = database.createObjectStore(STORE_NAME, { keyPath: 'id' });
                
                // Create indexes for efficient queries
                objectStore.createIndex('dueAt', 'dueAt', { unique: false });
                objectStore.createIndex('completed', 'completed', { unique: false });
                objectStore.createIndex('createdAt', 'createdAt', { unique: false });
            }
        };
    });
}

/**
 * Generate a unique ID
 */
function generateId() {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Get all tasks
 */
async function getAllTasks() {
    if (useIndexedDB && db) {
        return new Promise((resolve, reject) => {
            const transaction = db.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
        });
    } else {
        // localStorage fallback
        try {
            const tasksJson = localStorage.getItem('remindly_tasks');
            return tasksJson ? JSON.parse(tasksJson) : [];
        } catch (error) {
            console.error('Error reading from localStorage:', error);
            return [];
        }
    }
}

/**
 * Get a single task by ID
 */
async function getTask(id) {
    if (useIndexedDB && db) {
        return new Promise((resolve, reject) => {
            const transaction = db.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.get(id);

            request.onsuccess = () => resolve(request.result || null);
            request.onerror = () => reject(request.error);
        });
    } else {
        // localStorage fallback
        try {
            const tasks = await getAllTasks();
            return tasks.find(task => task.id === id) || null;
        } catch (error) {
            console.error('Error reading task from localStorage:', error);
            return null;
        }
    }
}

/**
 * Add a new task
 */
async function addTask(task) {
    const taskData = {
        id: task.id || generateId(),
        title: task.title || '',
        description: task.description || '',
        dueAt: task.dueAt || null,
        recurring: task.recurring || null,
        completed: task.completed || false,
        snoozedUntil: task.snoozedUntil || null,
        createdAt: task.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastNotified: task.lastNotified || null
    };

    if (useIndexedDB && db) {
        return new Promise((resolve, reject) => {
            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.add(taskData);

            request.onsuccess = () => resolve(taskData);
            request.onerror = () => reject(request.error);
        });
    } else {
        // localStorage fallback
        try {
            const tasks = await getAllTasks();
            tasks.push(taskData);
            localStorage.setItem('remindly_tasks', JSON.stringify(tasks));
            return taskData;
        } catch (error) {
            console.error('Error saving to localStorage:', error);
            throw error;
        }
    }
}

/**
 * Update an existing task
 */
async function updateTask(id, updates) {
    const task = await getTask(id);
    if (!task) {
        throw new Error(`Task with id ${id} not found`);
    }

    const updatedTask = {
        ...task,
        ...updates,
        updatedAt: new Date().toISOString()
    };

    if (useIndexedDB && db) {
        return new Promise((resolve, reject) => {
            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.put(updatedTask);

            request.onsuccess = () => resolve(updatedTask);
            request.onerror = () => reject(request.error);
        });
    } else {
        // localStorage fallback
        try {
            const tasks = await getAllTasks();
            const index = tasks.findIndex(t => t.id === id);
            if (index !== -1) {
                tasks[index] = updatedTask;
                localStorage.setItem('remindly_tasks', JSON.stringify(tasks));
            }
            return updatedTask;
        } catch (error) {
            console.error('Error updating localStorage:', error);
            throw error;
        }
    }
}

/**
 * Delete a task
 */
async function deleteTask(id) {
    if (useIndexedDB && db) {
        return new Promise((resolve, reject) => {
            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.delete(id);

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    } else {
        // localStorage fallback
        try {
            const tasks = await getAllTasks();
            const filtered = tasks.filter(t => t.id !== id);
            localStorage.setItem('remindly_tasks', JSON.stringify(filtered));
        } catch (error) {
            console.error('Error deleting from localStorage:', error);
            throw error;
        }
    }
}

/**
 * Clear all tasks (for testing/debugging)
 */
async function clearAllTasks() {
    if (useIndexedDB && db) {
        return new Promise((resolve, reject) => {
            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.clear();

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    } else {
        localStorage.removeItem('remindly_tasks');
    }
}

