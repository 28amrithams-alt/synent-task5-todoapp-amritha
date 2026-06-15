"use strict";

const TASKS_STORAGE_KEY = "smartTodo.tasks";
const THEME_STORAGE_KEY = "smartTodo.theme";
const priorityRank = { High: 3, Medium: 2, Low: 1 };

const state = {
  tasks: [],
  filter: "all",
  search: "",
  sort: "newest",
  draggedTaskId: null
};

// Centralized element references keep the event handlers small and readable.
const elements = {
  body: document.body,
  form: document.querySelector("#taskForm"),
  taskId: document.querySelector("#taskId"),
  title: document.querySelector("#taskTitle"),
  notes: document.querySelector("#taskNotes"),
  category: document.querySelector("#taskCategory"),
  priority: document.querySelector("#taskPriority"),
  dueDate: document.querySelector("#taskDueDate"),
  submitTask: document.querySelector("#submitTask"),
  cancelEdit: document.querySelector("#cancelEdit"),
  formError: document.querySelector("#formError"),
  taskList: document.querySelector("#taskList"),
  emptyState: document.querySelector("#emptyState"),
  searchInput: document.querySelector("#searchInput"),
  filterButtons: document.querySelectorAll("[data-filter]"),
  sortSelect: document.querySelector("#sortSelect"),
  clearCompleted: document.querySelector("#clearCompleted"),
  themeToggle: document.querySelector("#themeToggle"),
  totalTasks: document.querySelector("#totalTasks"),
  completedTasks: document.querySelector("#completedTasks"),
  pendingTasks: document.querySelector("#pendingTasks"),
  completionPercent: document.querySelector("#completionPercent"),
  progressFill: document.querySelector("#progressFill"),
  toastContainer: document.querySelector("#toastContainer")
};

document.addEventListener("DOMContentLoaded", initApp);

function initApp() {
  loadTheme();
  loadTasks();
  bindEvents();
  render();
}

function bindEvents() {
  elements.form.addEventListener("submit", handleFormSubmit);
  elements.title.addEventListener("keydown", handleTitleKeydown);
  elements.cancelEdit.addEventListener("click", resetForm);
  elements.searchInput.addEventListener("input", handleSearch);
  elements.sortSelect.addEventListener("change", handleSort);
  elements.clearCompleted.addEventListener("click", clearCompletedTasks);
  elements.themeToggle.addEventListener("click", toggleTheme);

  elements.filterButtons.forEach((button) => {
    button.addEventListener("click", () => setFilter(button.dataset.filter));
  });

  elements.taskList.addEventListener("click", handleTaskClick);
  elements.taskList.addEventListener("change", handleTaskChange);
  elements.taskList.addEventListener("dragstart", handleDragStart);
  elements.taskList.addEventListener("dragover", handleDragOver);
  elements.taskList.addEventListener("drop", handleDrop);
  elements.taskList.addEventListener("dragend", handleDragEnd);
}

function handleTitleKeydown(event) {
  if (event.key !== "Enter") return;
  event.preventDefault();
  elements.form.requestSubmit();
}

function handleFormSubmit(event) {
  event.preventDefault();

  const title = elements.title.value.trim();
  if (!title) {
    showError("Please enter a task title before saving.");
    elements.title.focus();
    return;
  }

  const editingId = elements.taskId.value;
  const taskData = {
    title,
    notes: elements.notes.value.trim(),
    category: elements.category.value,
    priority: elements.priority.value,
    dueDate: elements.dueDate.value
  };

  if (editingId) {
    updateTask(editingId, taskData);
    showToast("Task updated successfully.");
  } else {
    addTask(taskData);
    showToast("Task added successfully.");
  }

  resetForm();
  saveTasks();
  render();
}

function addTask(taskData) {
  state.tasks.unshift({
    id: createTaskId(),
    completed: false,
    createdAt: new Date().toISOString(),
    order: Date.now(),
    ...taskData
  });
}

function updateTask(taskId, taskData) {
  state.tasks = state.tasks.map((task) => {
    if (task.id !== taskId) return task;
    return { ...task, ...taskData };
  });
}

function deleteTask(taskId) {
  const task = getTask(taskId);
  if (!task) return;

  const confirmed = confirm(`Delete "${task.title}"? This action cannot be undone.`);
  if (!confirmed) return;

  state.tasks = state.tasks.filter((item) => item.id !== taskId);
  saveTasks();
  render();
  showToast("Task deleted.");
}

function editTask(taskId) {
  const task = getTask(taskId);
  if (!task) return;

  elements.taskId.value = task.id;
  elements.title.value = task.title;
  elements.notes.value = task.notes;
  elements.category.value = task.category;
  elements.priority.value = task.priority;
  elements.dueDate.value = task.dueDate;
  elements.submitTask.textContent = "Update task";
  elements.cancelEdit.hidden = false;
  elements.formError.textContent = "";
  elements.title.focus();
}

function toggleTask(taskId) {
  state.tasks = state.tasks.map((task) => {
    if (task.id !== taskId) return task;
    return { ...task, completed: !task.completed };
  });

  saveTasks();
  render();
  showToast("Task status updated.");
}

function clearCompletedTasks() {
  const completedCount = state.tasks.filter((task) => task.completed).length;
  if (!completedCount) {
    showToast("No completed tasks to clear.");
    return;
  }

  const confirmed = confirm(`Clear ${completedCount} completed task${completedCount === 1 ? "" : "s"}?`);
  if (!confirmed) return;

  state.tasks = state.tasks.filter((task) => !task.completed);
  saveTasks();
  render();
  showToast("Completed tasks cleared.");
}

function handleTaskClick(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const taskId = button.closest(".task-card")?.dataset.id;
  if (!taskId) return;

  if (button.dataset.action === "edit") editTask(taskId);
  if (button.dataset.action === "delete") deleteTask(taskId);
}

function handleTaskChange(event) {
  if (!event.target.matches("[data-action='toggle']")) return;
  const taskId = event.target.closest(".task-card")?.dataset.id;
  if (taskId) toggleTask(taskId);
}

function handleSearch(event) {
  state.search = event.target.value.toLowerCase().trim();
  renderTasks();
}

function handleSort(event) {
  state.sort = event.target.value;
  renderTasks();
}

function setFilter(filter) {
  state.filter = filter;
  elements.filterButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.filter === filter);
  });
  renderTasks();
}

function getVisibleTasks() {
  return state.tasks
    .filter((task) => {
      if (state.filter === "completed") return task.completed;
      if (state.filter === "pending") return !task.completed;
      return true;
    })
    .filter((task) => {
      const searchableText = `${task.title} ${task.notes} ${task.category} ${task.priority}`.toLowerCase();
      return searchableText.includes(state.search);
    })
    .sort(sortTasks);
}

function sortTasks(a, b) {
  if (state.sort === "oldest") {
    return new Date(a.createdAt) - new Date(b.createdAt);
  }

  if (state.sort === "dueDate") {
    const dateA = a.dueDate ? new Date(a.dueDate) : new Date("9999-12-31");
    const dateB = b.dueDate ? new Date(b.dueDate) : new Date("9999-12-31");
    return dateA - dateB;
  }

  if (state.sort === "priority") {
    return priorityRank[b.priority] - priorityRank[a.priority];
  }

  return b.order - a.order;
}

function render() {
  renderDashboard();
  renderTasks();
}

function renderDashboard() {
  const total = state.tasks.length;
  const completed = state.tasks.filter((task) => task.completed).length;
  const pending = total - completed;
  const percent = total ? Math.round((completed / total) * 100) : 0;

  elements.totalTasks.textContent = total;
  elements.completedTasks.textContent = completed;
  elements.pendingTasks.textContent = pending;
  elements.completionPercent.textContent = `${percent}%`;
  elements.progressFill.style.width = `${percent}%`;
}

function renderTasks() {
  const tasks = getVisibleTasks();
  elements.taskList.innerHTML = "";
  elements.emptyState.hidden = tasks.length > 0;

  const fragment = document.createDocumentFragment();
  tasks.forEach((task) => fragment.appendChild(createTaskCard(task)));
  elements.taskList.appendChild(fragment);
}

// Task cards are rendered with escaped user content to avoid injecting raw HTML.
function createTaskCard(task) {
  const article = document.createElement("article");
  article.className = `task-card${task.completed ? " completed" : ""}`;
  article.dataset.id = task.id;
  article.draggable = true;

  const dueDateLabel = task.dueDate ? formatDate(task.dueDate) : "No due date";
  const createdAtLabel = formatDateTime(task.createdAt);

  article.innerHTML = `
    <button class="drag-handle" type="button" aria-label="Drag task" title="Drag to reorder">☰</button>
    <div class="task-main">
      <div class="task-topline">
        <input class="task-check" type="checkbox" data-action="toggle" ${task.completed ? "checked" : ""} aria-label="Mark ${escapeHtml(task.title)} as completed">
        <h3 class="task-title">${escapeHtml(task.title)}</h3>
      </div>
      ${task.notes ? `<p class="task-notes">${escapeHtml(task.notes)}</p>` : ""}
      <div class="task-meta">
        <span class="pill">${escapeHtml(task.category)}</span>
        <span class="pill pill--${task.priority.toLowerCase()}">${escapeHtml(task.priority)}</span>
        <span class="pill">Due: ${dueDateLabel}</span>
        <span class="pill">Created: ${createdAtLabel}</span>
      </div>
    </div>
    <div class="task-actions">
      <button class="task-action" type="button" data-action="edit" aria-label="Edit ${escapeHtml(task.title)}" title="Edit">✎</button>
      <button class="task-action task-action--delete" type="button" data-action="delete" aria-label="Delete ${escapeHtml(task.title)}" title="Delete">×</button>
    </div>
  `;

  return article;
}

function handleDragStart(event) {
  const card = event.target.closest(".task-card");
  if (!card) return;

  state.draggedTaskId = card.dataset.id;
  card.classList.add("dragging");
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", state.draggedTaskId);
}

function handleDragOver(event) {
  event.preventDefault();
  const draggingCard = elements.taskList.querySelector(".dragging");
  const nextCard = getDragAfterElement(event.clientY);

  if (!draggingCard) return;
  if (nextCard == null) {
    elements.taskList.appendChild(draggingCard);
  } else {
    elements.taskList.insertBefore(draggingCard, nextCard);
  }
}

function handleDrop(event) {
  event.preventDefault();
  const visibleOrder = [...elements.taskList.querySelectorAll(".task-card")].map((card) => card.dataset.id);
  const hiddenTasks = state.tasks.filter((task) => !visibleOrder.includes(task.id));
  const reorderedVisibleTasks = visibleOrder
    .map((id, index) => {
      const task = getTask(id);
      return task ? { ...task, order: Date.now() + visibleOrder.length - index } : null;
    })
    .filter(Boolean);

  state.tasks = [...reorderedVisibleTasks, ...hiddenTasks];
  state.sort = "newest";
  elements.sortSelect.value = "newest";
  saveTasks();
  render();
  showToast("Tasks reordered.");
}

function handleDragEnd() {
  state.draggedTaskId = null;
  elements.taskList.querySelectorAll(".task-card").forEach((card) => card.classList.remove("dragging"));
}

function getDragAfterElement(y) {
  const cards = [...elements.taskList.querySelectorAll(".task-card:not(.dragging)")];

  return cards.reduce((closest, child) => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;

    if (offset < 0 && offset > closest.offset) {
      return { offset, element: child };
    }

    return closest;
  }, { offset: Number.NEGATIVE_INFINITY, element: null }).element;
}

function resetForm() {
  elements.form.reset();
  elements.taskId.value = "";
  elements.priority.value = "Medium";
  elements.submitTask.textContent = "Add task";
  elements.cancelEdit.hidden = true;
  elements.formError.textContent = "";
}

function showError(message) {
  elements.formError.textContent = message;
}

function getTask(taskId) {
  return state.tasks.find((task) => task.id === taskId);
}

function saveTasks() {
  try {
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(state.tasks));
  } catch (error) {
    showToast("Unable to save tasks in this browser.");
  }
}

function loadTasks() {
  try {
    const storedTasks = JSON.parse(localStorage.getItem(TASKS_STORAGE_KEY)) || [];
    state.tasks = storedTasks.map(normalizeTask);
  } catch (error) {
    state.tasks = [];
    showToast("Saved tasks could not be loaded.");
  }
}

function normalizeTask(task) {
  return {
    id: task.id || createTaskId(),
    title: task.title || "Untitled task",
    notes: task.notes || "",
    category: task.category || "Other",
    priority: task.priority || "Medium",
    dueDate: task.dueDate || "",
    completed: Boolean(task.completed),
    createdAt: task.createdAt || new Date().toISOString(),
    order: task.order || Date.now()
  };
}

function createTaskId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function loadTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = savedTheme || (prefersDark ? "dark" : "light");
  applyTheme(theme);
}

function toggleTheme() {
  const nextTheme = elements.body.classList.contains("dark-theme") ? "light" : "dark";
  applyTheme(nextTheme);
  localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  elements.body.classList.toggle("dark-theme", isDark);
  elements.themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
  elements.themeToggle.querySelector(".theme-toggle__icon").textContent = isDark ? "☀" : "☾";
  elements.themeToggle.querySelector(".theme-toggle__text").textContent = isDark ? "Light" : "Dark";
}

function showToast(message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  elements.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 2600);
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(new Date(`${value}T00:00:00`));
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
