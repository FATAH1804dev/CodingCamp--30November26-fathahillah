/* ============================================
   TO-DO LIST LIFE DASHBOARD
   Vanilla JavaScript ES6+
   ============================================ */

'use strict';

/* ============================================
   CONSTANTS & CONFIGURATION
   ============================================ */

const STORAGE_KEYS = {
  TASKS: 'todoapp_tasks',
  LINKS: 'todoapp_links',
  THEME: 'todoapp_theme',
  SORT_ALPHABETICAL: 'todoapp_sort_alpha'
};

const TIMER_DURATION_MS = 25 * 60 * 1000; // 25 minutes

/* ============================================
   UTILITY FUNCTIONS
   ============================================ */

/**
 * Generate unique ID using timestamp and random number
 * @returns {string} Unique identifier
 */
function generateId() {
  return `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Validate URL with HTTP/HTTPS protocol only
 * @param {string} urlString - URL to validate
 * @returns {boolean} True if valid HTTP/HTTPS URL
 */
function isValidUrl(urlString) {
  if (!urlString || typeof urlString !== 'string') {
    return false;
  }
  
  try {
    const url = new URL(urlString.trim());
    // Only allow HTTP and HTTPS protocols
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (error) {
    return false;
  }
}
/* ============================================
   STORAGE UTILITIES
   ============================================ */

const StorageUtils = {
  /**
   * Read data from Local Storage with validation
   * @param {string} key - Storage key
   * @param {*} defaultValue - Value to return if key doesn't exist or data is invalid
   * @returns {*} Parsed data or defaultValue
   */
  read(key, defaultValue) {
    try {
      const item = localStorage.getItem(key);
      if (item === null) {
        return defaultValue;
      }
      return JSON.parse(item);
    } catch (error) {
      console.error(`Failed to read ${key} from Local Storage:`, error.message || String(error));
      return defaultValue;
    }
  },

  /**
   * Write data to Local Storage
   * @param {string} key - Storage key
   * @param {*} data - Data to store (will be JSON.stringified)
   * @returns {boolean} Success status
   */
  write(key, data) {
    try {
      const serialized = JSON.stringify(data);
      localStorage.setItem(key, serialized);
      return true;
    } catch (error) {
      // Safe error logging (must not throw)
      try {
        if (error.name === 'QuotaExceededError') {
          console.error('Local Storage quota exceeded. App will continue with in-memory data only.');
        } else if (error.name === 'SecurityError') {
          console.error('Local Storage unavailable (privacy mode or blocked). App will continue with in-memory data only.');
        } else {
          console.error(`Failed to write ${key} to Local Storage. App will continue with in-memory data only.`);
        }
        console.error('Storage error details:', {
          key: key,
          dataType: typeof data,
          errorName: error.name,
          errorMessage: error.message || String(error)
        });
      } catch (loggingError) {
        // Even logging failed - silently continue
      }
      return false;
    }
  },

  /**
   * Clear specific key from Local Storage
   * @param {string} key - Storage key
   * @returns {boolean} Success status
   */
  clear(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error(`Failed to clear ${key} from Local Storage:`, error.message || String(error));
      return false;
    }
  }
};
/* ============================================
   DATA VALIDATION
   ============================================ */

/**
 * Validate task object
 * @param {Object} task - Task to validate
 * @returns {boolean} True if valid
 */
function validateTask(task) {
  if (!task || typeof task !== 'object') return false;
  if (typeof task.id !== 'string' || !task.id) return false;
  if (typeof task.text !== 'string' || task.text.trim() === '') return false;
  if (typeof task.completed !== 'boolean') return false;
  if (typeof task.createdAt !== 'number' || !Number.isFinite(task.createdAt) || task.createdAt <= 0) return false;
  if (typeof task.createdOrder !== 'number' || !Number.isFinite(task.createdOrder) || task.createdOrder < 0 || !Number.isInteger(task.createdOrder)) return false;
  return true;
}

/**
 * Validate link object
 * @param {Object} link - Link to validate
 * @returns {boolean} True if valid
 */
function validateLink(link) {
  if (!link || typeof link !== 'object') return false;
  if (typeof link.id !== 'string' || !link.id) return false;
  if (typeof link.title !== 'string' || link.title.trim() === '') return false;
  if (typeof link.url !== 'string' || !isValidUrl(link.url)) return false;
  if (typeof link.createdAt !== 'number' || !Number.isFinite(link.createdAt) || link.createdAt <= 0) return false;
  return true;
}
/* ============================================
   GREETING & CLOCK COMPONENT
   ============================================ */

const ClockState = {
  intervalId: null
};

/**
 * Initialize clock - start updating every second
 */
function initClock() {
  updateClock(); // Initial update
  ClockState.intervalId = setInterval(updateClock, 1000);
}

/**
 * Update clock display with current time, date, and greeting
 */
function updateClock() {
  const now = new Date();
  
  // Update greeting
  const hour = now.getHours();
  const greeting = getGreeting(hour);
  document.getElementById('greeting').textContent = greeting;
  
  // Update time
  const timeString = formatTime(now);
  document.getElementById('clock-time').textContent = timeString;
  
  // Update date
  const dateString = formatDate(now);
  document.getElementById('clock-date').textContent = dateString;
}
/**
 * Format time to 12-hour format with AM/PM
 * @param {Date} date - Date object
 * @returns {string} Formatted time string
 */
function formatTime(date) {
  let hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  
  hours = hours % 12;
  hours = hours ? hours : 12; // Hour '0' should be '12'
  
  const minutesStr = minutes.toString().padStart(2, '0');
  const secondsStr = seconds.toString().padStart(2, '0');
  
  return `${hours}:${minutesStr}:${secondsStr} ${ampm}`;
}

/**
 * Format date to readable string
 * @param {Date} date - Date object
 * @returns {string} Formatted date string
 */
function formatDate(date) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                  'July', 'August', 'September', 'October', 'November', 'December'];
  
  const dayName = days[date.getDay()];
  const monthName = months[date.getMonth()];
  const dayNumber = date.getDate();
  
  return `${dayName}, ${monthName} ${dayNumber}`;
}

/**
 * Get greeting based on time of day
 * @param {number} hour - Hour (0-23)
 * @returns {string} Greeting message
 */
function getGreeting(hour) {
  if (hour >= 5 && hour < 12) {
    return 'Good Morning';
  } else if (hour >= 12 && hour < 17) {
    return 'Good Afternoon';
  } else {
    return 'Good Evening';
  }
}
/* ============================================
   FOCUS TIMER COMPONENT
   ============================================ */

const TimerState = {
  status: 'idle', // 'idle', 'running', 'paused'
  remainingMs: TIMER_DURATION_MS,
  startTimestamp: null,
  intervalId: null
};

/**
 * Update timer display with current remaining time
 */
function updateTimerDisplay() {
  // Ensure non-negative time
  const remaining = Math.max(0, TimerState.remainingMs);
  
  const totalSeconds = Math.floor(remaining / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  
  const minutesStr = minutes.toString().padStart(2, '0');
  const secondsStr = seconds.toString().padStart(2, '0');
  
  document.getElementById('timer-display').textContent = `${minutesStr}:${secondsStr}`;
}
/**
 * Handle timer start button
 */
function handleTimerStart() {
  // Prevent multiple intervals if already running
  if (TimerState.status === 'running') return;
  
  // If timer is at 0:00, reset it first
  if (TimerState.remainingMs <= 0) {
    TimerState.remainingMs = TIMER_DURATION_MS;
    updateTimerDisplay();
  }
  
  // Start timestamp-based tracking
  TimerState.status = 'running';
  TimerState.startTimestamp = Date.now();
  
  // Update immediately and then every second
  updateTimer();
  TimerState.intervalId = setInterval(updateTimer, 1000);
}

/**
 * Handle timer stop button
 */
function handleTimerStop() {
  if (TimerState.status !== 'running') return;
  
  TimerState.status = 'paused';
  
  // Clear interval
  if (TimerState.intervalId) {
    clearInterval(TimerState.intervalId);
    TimerState.intervalId = null;
  }
}

/**
 * Handle timer reset button
 */
function handleTimerReset() {
  TimerState.status = 'idle';
  TimerState.remainingMs = TIMER_DURATION_MS;
  TimerState.startTimestamp = null;
  
  // Clear interval if running
  if (TimerState.intervalId) {
    clearInterval(TimerState.intervalId);
    TimerState.intervalId = null;
  }
  
  updateTimerDisplay();
}

/**
 * Update timer using timestamp comparison (accurate tracking)
 */
function updateTimer() {
  if (TimerState.status !== 'running') return;
  
  // Calculate elapsed time using timestamp comparison
  const elapsed = Date.now() - TimerState.startTimestamp;
  TimerState.remainingMs = Math.max(0, TimerState.remainingMs - elapsed);
  
  // Update start timestamp for next iteration
  TimerState.startTimestamp = Date.now();
  
  // Update display
  updateTimerDisplay();
  
  // Auto-stop at 0:00
  if (TimerState.remainingMs <= 0) {
    TimerState.status = 'idle';
    if (TimerState.intervalId) {
      clearInterval(TimerState.intervalId);
      TimerState.intervalId = null;
    }
  }
}
/* ============================================
   TASK MANAGER COMPONENT
   ============================================ */

const TaskManagerState = {
  tasks: [],
  sortAlphabetically: false,
  nextCreatedOrder: 0
};

/**
 * Load tasks from Local Storage
 */
function loadTasks() {
  const savedTasks = StorageUtils.read(STORAGE_KEYS.TASKS, []);
  
  if (!Array.isArray(savedTasks)) {
    console.warn('Invalid task data structure (not an array), initializing empty list');
    TaskManagerState.tasks = [];
    TaskManagerState.nextCreatedOrder = 0;
    return;
  }
  
  // Validate each task - filter out invalid items (Option 1: partial recovery)
  TaskManagerState.tasks = savedTasks.filter(validateTask);
  
  // Log if data was filtered
  if (savedTasks.length !== TaskManagerState.tasks.length) {
    console.warn(`Filtered out ${savedTasks.length - TaskManagerState.tasks.length} invalid tasks from storage`);
  }
  
  // Set nextCreatedOrder to one more than the highest createdOrder found
  if (TaskManagerState.tasks.length > 0) {
    const maxCreatedOrder = Math.max(...TaskManagerState.tasks.map(t => t.createdOrder));
    TaskManagerState.nextCreatedOrder = maxCreatedOrder + 1;
  } else {
    TaskManagerState.nextCreatedOrder = 0;
  }
  
  // Load sort preference
  TaskManagerState.sortAlphabetically = StorageUtils.read(STORAGE_KEYS.SORT_ALPHABETICAL, false);
  
  sortTasks();
  renderTasks();
}

/**
 * Save tasks to Local Storage
 */
function saveTasks() {
  StorageUtils.write(STORAGE_KEYS.TASKS, TaskManagerState.tasks);
}
/**
 * Handle task form submission
 */
function handleTaskSubmit(event) {
  event.preventDefault();
  
  const input = document.getElementById('task-input');
  const text = input.value;
  
  // Reject empty/whitespace-only tasks (silent rejection)
  if (!text || !text.trim()) {
    input.value = '';
    return;
  }
  
  const trimmedText = text.trim();
  
  // Check for duplicates using normalized text
  const textNormalized = trimmedText.toLowerCase();
  const isDuplicate = TaskManagerState.tasks.some(
    task => task.text.toLowerCase() === textNormalized
  );
  
  if (isDuplicate) {
    showDuplicateWarning();
    return;
  }
  
  // Create new task
  const newTask = {
    id: generateId(),
    text: trimmedText,
    completed: false,
    createdAt: Date.now(),
    createdOrder: TaskManagerState.nextCreatedOrder++
  };
  
  TaskManagerState.tasks.push(newTask);
  sortTasks();
  saveTasks();
  renderTasks();
  
  // Clear input
  input.value = '';
}

/**
 * Handle task toggle (mark complete/incomplete)
 */
function handleTaskToggle(taskId) {
  const task = TaskManagerState.tasks.find(t => t.id === taskId);
  if (!task) return;
  
  task.completed = !task.completed;
  sortTasks();
  saveTasks();
  renderTasks();
}

/**
 * Handle task edit
 */
function handleTaskEdit(taskId) {
  const task = TaskManagerState.tasks.find(t => t.id === taskId);
  if (!task) return;
  
  const newText = prompt('Edit task:', task.text);
  if (newText === null) return; // Canceled
  
  const trimmedText = newText.trim();
  if (!trimmedText) {
    alert('Task cannot be empty');
    return;
  }
  
  // Check for duplicates (excluding current task)
  const textNormalized = trimmedText.toLowerCase();
  const isDuplicate = TaskManagerState.tasks.some(
    t => t.id !== taskId && t.text.toLowerCase() === textNormalized
  );
  
  if (isDuplicate) {
    alert('This task already exists');
    return;
  }
  
  task.text = trimmedText;
  saveTasks();
  renderTasks();
}

/**
 * Handle task delete
 */
function handleTaskDelete(taskId) {
  TaskManagerState.tasks = TaskManagerState.tasks.filter(t => t.id !== taskId);
  saveTasks();
  renderTasks();
}
/**
 * Show duplicate task warning
 */
function showDuplicateWarning() {
  const input = document.getElementById('task-input');
  
  // Add warning class
  input.classList.add('duplicate-warning');
  
  // Create temporary warning message
  const existingWarning = input.parentElement.querySelector('.warning-message');
  if (existingWarning) {
    existingWarning.remove();
  }
  
  const warningMsg = document.createElement('span');
  warningMsg.className = 'warning-message';
  warningMsg.textContent = 'This task already exists';
  input.parentElement.appendChild(warningMsg);
  
  // Remove warning after 2 seconds
  setTimeout(() => {
    input.classList.remove('duplicate-warning');
    warningMsg.remove();
  }, 2000);
}
/**
 * Sort tasks: incomplete before completed, then by preference
 */
function sortTasks() {
  TaskManagerState.tasks.sort((a, b) => {
    // Primary sort: incomplete before completed
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }
    
    // Secondary sort within groups
    if (TaskManagerState.sortAlphabetically) {
      // Alphabetical sort (case-insensitive)
      const comparison = a.text.toLowerCase().localeCompare(b.text.toLowerCase());
      if (comparison !== 0) return comparison;
      // Tie-breaker: createdOrder
      return a.createdOrder - b.createdOrder;
    } else {
      // Creation order sort
      return a.createdOrder - b.createdOrder;
    }
  });
}

/**
 * Handle sort toggle
 */
function handleSortToggle() {
  TaskManagerState.sortAlphabetically = !TaskManagerState.sortAlphabetically;
  StorageUtils.write(STORAGE_KEYS.SORT_ALPHABETICAL, TaskManagerState.sortAlphabetically);
  sortTasks();
  renderTasks();
}
/**
 * Render tasks to DOM
 */
function renderTasks() {
  const taskList = document.getElementById('task-list');
  
  // Display empty state
  if (TaskManagerState.tasks.length === 0) {
    taskList.innerHTML = '<li class="empty-state">No tasks yet. Add one above!</li>';
    return;
  }
  
  // Build HTML for all tasks
  const html = TaskManagerState.tasks.map(task => {
    const completedClass = task.completed ? 'completed' : '';
    return `
      <li class="task-item ${completedClass}" data-task-id="${task.id}">
        <input 
          type="checkbox" 
          class="task-checkbox" 
          ${task.completed ? 'checked' : ''}
          aria-label="Mark task as ${task.completed ? 'incomplete' : 'complete'}"
        >
        <span class="task-text">${escapeHtml(task.text)}</span>
        <div class="task-actions">
          <button class="btn-icon task-edit" aria-label="Edit task">Edit</button>
          <button class="btn-icon task-delete" aria-label="Delete task">Delete</button>
        </div>
      </li>
    `;
  }).join('');
  
  taskList.innerHTML = html;
}
/* ============================================
   QUICK LINKS COMPONENT
   ============================================ */

const QuickLinksState = {
  links: []
};

function loadLinks() {
  const savedLinks = StorageUtils.read(STORAGE_KEYS.LINKS, []);
  
  if (!Array.isArray(savedLinks)) {
    QuickLinksState.links = [];
    return;
  }
  
  QuickLinksState.links = savedLinks.filter(validateLink);
  
  if (savedLinks.length !== QuickLinksState.links.length) {
    console.warn(`Filtered out ${savedLinks.length - QuickLinksState.links.length} invalid links from storage`);
  }
  
  renderLinks();
}

function saveLinks() {
  StorageUtils.write(STORAGE_KEYS.LINKS, QuickLinksState.links);
}
function handleLinkSubmit(event) {
  event.preventDefault();
  
  const titleInput = document.getElementById('link-title-input');
  const urlInput = document.getElementById('link-url-input');
  
  const title = titleInput.value.trim();
  const url = urlInput.value.trim();
  
  if (!title || !url) {
    return;
  }
  
  if (!isValidUrl(url)) {
    alert('Please enter a valid HTTP or HTTPS URL');
    return;
  }
  
  const newLink = {
    id: generateId(),
    title: title,
    url: url,
    createdAt: Date.now()
  };
  
  QuickLinksState.links.push(newLink);
  saveLinks();
  renderLinks();
  
  titleInput.value = '';
  urlInput.value = '';
}

function handleLinkEdit(linkId) {
  const link = QuickLinksState.links.find(l => l.id === linkId);
  if (!link) return;
  
  const newTitle = prompt('Edit link title:', link.title);
  if (newTitle === null) return;
  
  const newUrl = prompt('Edit link URL:', link.url);
  if (newUrl === null) return;
  
  const trimmedTitle = newTitle.trim();
  const trimmedUrl = newUrl.trim();
  
  if (!trimmedTitle || !trimmedUrl) {
    alert('Title and URL cannot be empty');
    return;
  }
  
  if (!isValidUrl(trimmedUrl)) {
    alert('Please enter a valid HTTP or HTTPS URL');
    return;
  }
  
  link.title = trimmedTitle;
  link.url = trimmedUrl;
  saveLinks();
  renderLinks();
}

function handleLinkDelete(linkId) {
  QuickLinksState.links = QuickLinksState.links.filter(l => l.id !== linkId);
  saveLinks();
  renderLinks();
}
function renderLinks() {
  const linkList = document.getElementById('link-list');
  
  if (QuickLinksState.links.length === 0) {
    linkList.innerHTML = '<div class="empty-state">No links yet. Add one above!</div>';
    return;
  }
  
  const html = QuickLinksState.links.map(link => {
    return `
      <div class="link-item" data-link-id="${link.id}">
        <a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer" class="link-title">
          ${escapeHtml(link.title)}
        </a>
        <div class="link-actions">
          <button class="btn-icon link-edit" aria-label="Edit link">Edit</button>
          <button class="btn-icon link-delete" aria-label="Delete link">Delete</button>
        </div>
      </div>
    `;
  }).join('');
  
  linkList.innerHTML = html;
}
/* ============================================
   THEME MANAGER COMPONENT
   ============================================ */

const ThemeState = {
  current: 'light'
};

function initializeTheme() {
  const savedTheme = StorageUtils.read(STORAGE_KEYS.THEME, 'light');
  
  if (savedTheme === 'dark' || savedTheme === 'light') {
    ThemeState.current = savedTheme;
  } else {
    ThemeState.current = 'light';
  }
  
  applyTheme(ThemeState.current);
}

function applyTheme(theme) {
  const icon = document.querySelector('.theme-icon');
  
  if (theme === 'dark') {
    document.body.setAttribute('data-theme', 'dark');
    // Show sun icon (switch to light mode)
    if (icon) {
      icon.innerHTML = '<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>';
    }
  } else {
    document.body.removeAttribute('data-theme');
    // Show moon icon (switch to dark mode)
    if (icon) {
      icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';
    }
  }
}

function handleThemeToggle() {
  ThemeState.current = ThemeState.current === 'light' ? 'dark' : 'light';
  applyTheme(ThemeState.current);
  StorageUtils.write(STORAGE_KEYS.THEME, ThemeState.current);
}
/* ============================================
   APPLICATION INITIALIZATION
   ============================================ */

// Initialize theme before DOM loads (prevent flash)
initializeTheme();

// Main initialization
document.addEventListener('DOMContentLoaded', () => {
  // Load persisted data
  loadTasks();
  loadLinks();
  
  // Initialize components
  initClock();
  updateTimerDisplay();
  
  // Attach event listeners
  attachEventListeners();
  
  console.log('Dashboard initialized');
});

function attachEventListeners() {
  // Task form
  document.getElementById('task-form').addEventListener('submit', handleTaskSubmit);
  document.getElementById('sort-alphabetically').addEventListener('change', handleSortToggle);
  
  // Link form
  document.getElementById('link-form').addEventListener('submit', handleLinkSubmit);
  
  // Timer controls
  document.getElementById('timer-start').addEventListener('click', handleTimerStart);
  document.getElementById('timer-stop').addEventListener('click', handleTimerStop);
  document.getElementById('timer-reset').addEventListener('click', handleTimerReset);
  
  // Theme toggle
  document.getElementById('theme-toggle').addEventListener('click', handleThemeToggle);
  
  // Task list event delegation
  document.getElementById('task-list').addEventListener('click', handleTaskListClick);
  
  // Link list event delegation
  document.getElementById('link-list').addEventListener('click', handleLinkListClick);
}

function handleTaskListClick(event) {
  const target = event.target;
  const taskItem = target.closest('.task-item');
  if (!taskItem) return;
  
  const taskId = taskItem.dataset.taskId;
  
  if (target.classList.contains('task-checkbox') || target.type === 'checkbox') {
    handleTaskToggle(taskId);
  } else if (target.classList.contains('task-edit')) {
    handleTaskEdit(taskId);
  } else if (target.classList.contains('task-delete')) {
    handleTaskDelete(taskId);
  }
}

function handleLinkListClick(event) {
  const target = event.target;
  const linkItem = target.closest('.link-item');
  if (!linkItem) return;
  
  const linkId = linkItem.dataset.linkId;
  
  if (target.classList.contains('link-edit')) {
    handleLinkEdit(linkId);
  } else if (target.classList.contains('link-delete')) {
    handleLinkDelete(linkId);
  }
}