// Import CSS
import "./style.css";

// API Configuration
// Use relative URL - Nginx will proxy /api/ requests to backend
const API_BASE_URL = "/api/v1";

// DOM Elements
const todoForm = document.getElementById("todo-form");
const todoTitle = document.getElementById("todo-title");
const todoDescription = document.getElementById("todo-description");
const todosContainer = document.getElementById("todos-container");
const searchInput = document.getElementById("search-input");
const filterButtons = document.querySelectorAll(".filter-btn");
const newTaskBtn = document.getElementById("new-task-btn");
const modalOverlay = document.getElementById("modal-overlay");
const closeModal = document.getElementById("close-modal");
const cancelAdd = document.getElementById("cancel-add");
const taskDetails = document.getElementById("task-details");
const detailsContent = document.getElementById("details-content");
const currentDateElement = document.getElementById("current-date");
const closeDetails = document.getElementById("close-details");
const taskDetailsBackdrop = document.getElementById("task-details-backdrop");

// Delete Modal Elements
const deleteModalOverlay = document.getElementById("delete-modal-overlay");
const closeDeleteModal = document.getElementById("close-delete-modal");
const cancelDelete = document.getElementById("cancel-delete");
const confirmDelete = document.getElementById("confirm-delete");
const deleteTaskPreview = document.getElementById("delete-task-preview");

// State
let todos = [];
let currentFilter = "all";
let searchTerm = "";
let selectedTodo = null;
let todoToDelete = null;

// Initialize the app
document.addEventListener("DOMContentLoaded", () => {
  updateCurrentDate();
  loadTodos();
  setupEventListeners();

  // Update time every second
  setInterval(updateCurrentDate, 1000);
});

// Update current date and time
function updateCurrentDate() {
  const now = new Date();
  const dateOptions = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  };
  const timeOptions = {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  };

  const formattedDate = now.toLocaleDateString("en-US", dateOptions);
  const formattedTime = now.toLocaleTimeString("en-US", timeOptions);
  currentDateElement.textContent = `Today, ${formattedDate} - ${formattedTime}`;
}

// Event Listeners
function setupEventListeners() {
  // Form submission
  todoForm.addEventListener("submit", handleAddTodo);

  // Search
  searchInput.addEventListener("input", handleSearch);

  // Filters
  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => handleFilter(btn.id));
  });

  // Modal controls
  newTaskBtn.addEventListener("click", openModal);
  closeModal.addEventListener("click", closeModalHandler);
  cancelAdd.addEventListener("click", closeModalHandler);
  modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) closeModalHandler();
  });

  // Task details
  closeDetails.addEventListener("click", closeDetailsPanel);
  taskDetailsBackdrop.addEventListener("click", closeDetailsPanel);

  // Delete modal controls
  closeDeleteModal.addEventListener("click", closeDeleteModalHandler);
  cancelDelete.addEventListener("click", closeDeleteModalHandler);
  confirmDelete.addEventListener("click", handleConfirmDelete);
  deleteModalOverlay.addEventListener("click", (e) => {
    if (e.target === deleteModalOverlay) closeDeleteModalHandler();
  });

  // Handle window resize
  window.addEventListener("resize", handleWindowResize);
}

// API Functions
async function fetchTodos() {
  try {
    const response = await fetch(`${API_BASE_URL}/todos`);
    if (!response.ok) throw new Error("Failed to fetch todos");
    return await response.json();
  } catch (error) {
    console.error("Error fetching todos:", error);
    showError("Failed to load todos");
    return [];
  }
}

async function addTodo(todo) {
  try {
    const response = await fetch(`${API_BASE_URL}/todos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(todo),
    });
    if (!response.ok) throw new Error("Failed to add todo");
    return await response.json();
  } catch (error) {
    console.error("Error adding todo:", error);
    showError("Failed to add todo");
    throw error;
  }
}

async function updateTodo(id, todo) {
  try {
    const response = await fetch(`${API_BASE_URL}/todos/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(todo),
    });
    if (!response.ok) throw new Error("Failed to update todo");
    return await response.json();
  } catch (error) {
    console.error("Error updating todo:", error);
    showError("Failed to update todo");
    throw error;
  }
}

async function deleteTodo(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/todos/${id}`, {
      method: "DELETE",
    });
    if (!response.ok) throw new Error("Failed to delete todo");
  } catch (error) {
    console.error("Error deleting todo:", error);
    showError("Failed to delete todo");
    throw error;
  }
}

async function searchTodos(term) {
  try {
    const response = await fetch(
      `${API_BASE_URL}/todos/search?title=${encodeURIComponent(term)}`
    );
    if (!response.ok) throw new Error("Failed to search todos");
    return await response.json();
  } catch (error) {
    console.error("Error searching todos:", error);
    return [];
  }
}

// Event Handlers
async function handleAddTodo(e) {
  e.preventDefault();

  const title = todoTitle.value.trim();
  const description = todoDescription.value.trim();

  if (!title) return;

  const editingId = todoForm.dataset.editingId;

  if (editingId) {
    // Editing existing todo
    const todoId = parseInt(editingId);
    const updatedTodo = {
      title,
      description: description || null,
      completed: false, // Keep existing completion status
    };

    try {
      await updateTodo(todoId, updatedTodo);
      todoForm.reset();
      delete todoForm.dataset.editingId;
      closeModalHandler();

      showSuccessMessage("Task updated successfully! ✨");
      await loadTodos(); // This already calls updateStats()
    } catch (error) {
      showError("Failed to update task");
    }
  } else {
    // Creating new todo
    const newTodo = {
      title,
      description: description || null,
      completed: false,
    };

    try {
      await addTodo(newTodo);
      todoForm.reset();
      closeModalHandler();

      showSuccessMessage("Task added successfully! 🎉");
      await loadTodos(); // This already calls updateStats()
    } catch (error) {
      showError("Failed to add task");
    }
  }
}

function handleTodoItemClick(e) {
  // Don't handle clicks on buttons or checkboxes
  if (e.target.tagName === "BUTTON" || e.target.type === "checkbox") {
    return;
  }

  const todoId = parseInt(e.currentTarget.dataset.id);
  const todo = todos.find((t) => t.id === todoId);

  if (todo) {
    selectedTodo = todo;
    updateTodoSelection();
    showTaskDetails(todo);
  }
}

function handleTodoSelect(e) {
  const todoId = parseInt(e.target.dataset.id);
  const todo = todos.find((t) => t.id === todoId);

  if (todo) {
    selectedTodo = todo;
    updateTodoSelection();
    showTaskDetails(todo);
  }
}

function updateTodoSelection() {
  // Update visual selection
  document.querySelectorAll(".todo-item").forEach((item) => {
    item.classList.remove("selected");
  });

  if (selectedTodo) {
    const selectedItem = document.querySelector(
      `[data-id="${selectedTodo.id}"]`
    );
    if (selectedItem) {
      selectedItem.classList.add("selected");
    }
  }
}

function showTaskDetails(todo) {
  const createdAt = formatDate(todo.createdAt);
  const updatedAt = formatDate(todo.updatedAt);
  const timeSinceCreated = getTimeSince(todo.createdAt);
  const timeSinceUpdated =
    todo.updatedAt !== todo.createdAt ? getTimeSince(todo.updatedAt) : null;

  detailsContent.innerHTML = `
    <div class="task-detail">
      <div class="task-header">
        <h4>${escapeHtml(todo.title)}</h4>
        <div class="task-status-badge ${
          todo.completed ? "completed" : "pending"
        }">
          ${todo.completed ? "✓ Completed" : "⏳ Pending"}
        </div>
      </div>
      
      ${
        todo.description
          ? `
        <div class="task-description-section">
          <h5>Description</h5>
          <p class="task-description">${escapeHtml(todo.description)}</p>
        </div>
      `
          : ""
      }
      
      <div class="task-info">
        <h5>Task Information</h5>
        <div class="info-item">
          <label>Status:</label>
          <span class="status ${todo.completed ? "completed" : "pending"}">
            ${todo.completed ? "Completed" : "Pending"}
          </span>
        </div>
        <div class="info-item">
          <label>Task ID:</label>
          <span>#${todo.id}</span>
        </div>
        <div class="info-item">
          <label>Created:</label>
          <span>${createdAt}</span>
          <small>${timeSinceCreated}</small>
        </div>
        ${
          todo.updatedAt !== todo.createdAt
            ? `
        <div class="info-item">
          <label>Last Updated:</label>
          <span>${updatedAt}</span>
          <small>${timeSinceUpdated}</small>
        </div>
        `
            : ""
        }
      </div>
      
      <div class="task-actions">
        <button class="toggle-status-btn" onclick="toggleTaskStatus(${
          todo.id
        })">
          ${todo.completed ? "Mark as Pending" : "Mark as Complete"}
        </button>
        <button class="edit-task-btn" onclick="editTask(${todo.id})">
          Edit Task
        </button>
        <button class="delete-task-btn" onclick="deleteTask(${todo.id})">
          Delete Task
        </button>
      </div>
    </div>
  `;

  // Show the details panel (for mobile only)
  if (window.innerWidth <= 1024) {
    taskDetails.classList.add("open");
    taskDetailsBackdrop.classList.add("open");
  }
}

function getTimeSince(dateString) {
  const now = new Date();
  const date = new Date(dateString);
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return "Just now";
  if (diffInSeconds < 3600)
    return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400)
    return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 2592000)
    return `${Math.floor(diffInSeconds / 86400)} days ago`;
  return `${Math.floor(diffInSeconds / 2592000)} months ago`;
}

function handleSearch(e) {
  searchTerm = e.target.value.trim();
  renderTodos();
}

function handleFilter(filterId) {
  currentFilter = filterId.replace("show-", "");

  // Update active button
  filterButtons.forEach((btn) => btn.classList.remove("active"));
  document.getElementById(filterId).classList.add("active");

  renderTodos();
}

// Data Management
async function loadTodos() {
  todosContainer.innerHTML = '<p class="loading">Loading todos...</p>';

  try {
    todos = await fetchTodos();
    renderTodos();
    updateStats();
  } catch (error) {
    todosContainer.innerHTML = '<p class="empty">Failed to load todos</p>';
  }
}

function updateStats() {
  const totalTodos = todos.length;
  const completedTodos = todos.filter((todo) => todo.completed).length;
  const pendingTodos = totalTodos - completedTodos;
  const completionRate =
    totalTodos > 0 ? Math.round((completedTodos / totalTodos) * 100) : 0;

  // Animate the numbers
  animateNumber("total-todos", totalTodos);
  animateNumber("completed-todos", completedTodos);
  animateNumber("pending-todos", pendingTodos);
  animateNumber("completion-rate", completionRate, "%");
}

function animateNumber(elementId, targetValue, suffix = "") {
  const element = document.getElementById(elementId);
  const currentValue = parseInt(element.textContent) || 0;
  const increment = (targetValue - currentValue) / 20;
  let current = currentValue;

  const timer = setInterval(() => {
    current += increment;
    if (
      (increment > 0 && current >= targetValue) ||
      (increment < 0 && current <= targetValue)
    ) {
      current = targetValue;
      clearInterval(timer);
    }
    element.textContent = Math.round(current) + suffix;
  }, 50);
}

function getFilteredTodos() {
  let filtered = [...todos];

  // Apply search filter
  if (searchTerm) {
    filtered = filtered.filter(
      (todo) =>
        todo.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (todo.description &&
          todo.description.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }

  // Apply status filter
  if (currentFilter === "pending") {
    filtered = filtered.filter((todo) => !todo.completed);
  } else if (currentFilter === "completed") {
    filtered = filtered.filter((todo) => todo.completed);
  }

  return filtered;
}

// Rendering
function renderTodos() {
  const filteredTodos = getFilteredTodos();

  if (filteredTodos.length === 0) {
    todosContainer.innerHTML = '<p class="empty">No todos found</p>';
    return;
  }

  todosContainer.innerHTML = filteredTodos
    .map((todo, index) => createTodoHTML(todo, index))
    .join("");

  // Add event listeners to todo items
  addTodoEventListeners();
}

function createTodoHTML(todo, index = 0) {
  const completedClass = todo.completed ? "completed" : "";
  const completedCheck = todo.completed ? "checked" : "";
  const selectedClass =
    selectedTodo && selectedTodo.id === todo.id ? "selected" : "";
  const animationDelay = index * 0.1; // Stagger animation by 100ms per item

  return `
    <div class="todo-item ${completedClass} ${selectedClass}" data-id="${
    todo.id
  }" style="animation-delay: ${animationDelay}s">
      <input
        type="checkbox"
        class="todo-checkbox"
        ${completedCheck}
        data-id="${todo.id}"
      />
      <div class="todo-content" data-id="${todo.id}">
        <div class="todo-title">${escapeHtml(todo.title)}</div>
        ${
          todo.description
            ? `<div class="todo-description">${escapeHtml(
                todo.description
              )}</div>`
            : ""
        }
        <div class="todo-meta">
          <small>Created: ${formatDate(todo.createdAt)}</small>
        </div>
      </div>
      <div class="todo-actions">
        <button class="edit-btn" data-id="${todo.id}">Edit</button>
        <button class="delete-btn" data-id="${todo.id}">Delete</button>
      </div>
    </div>
  `;
}

function addTodoEventListeners() {
  // Todo item clicks for selection (entire item)
  document.querySelectorAll(".todo-item").forEach((item) => {
    item.addEventListener("click", handleTodoItemClick);
  });

  // Checkbox toggles (prevent event bubbling)
  document.querySelectorAll(".todo-checkbox").forEach((checkbox) => {
    checkbox.addEventListener("change", (e) => {
      e.stopPropagation();
      handleToggleComplete(e);
    });
  });

  // Edit buttons
  document.querySelectorAll(".edit-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      handleEdit(e);
    });
  });

  // Delete buttons
  document.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      handleDelete(e);
    });
  });
}

async function handleToggleComplete(e) {
  const todoId = parseInt(e.target.dataset.id);
  const todo = todos.find((t) => t.id === todoId);

  if (!todo) return;

  const updatedTodo = {
    ...todo,
    completed: e.target.checked,
  };

  try {
    await updateTodo(todoId, updatedTodo);
    await loadTodos(); // Reload to get updated data (this already calls updateStats())

    // Update task details panel if this todo is currently selected
    if (selectedTodo && selectedTodo.id === todoId) {
      const updatedTodoFromList = todos.find((t) => t.id === todoId);
      if (updatedTodoFromList) {
        selectedTodo = updatedTodoFromList;
        showTaskDetails(updatedTodoFromList);
      }
    }
  } catch (error) {
    // Revert checkbox state
    e.target.checked = !e.target.checked;
  }
}

function handleEdit(e) {
  const todoId = parseInt(e.target.dataset.id);
  const todo = todos.find((t) => t.id === todoId);

  if (!todo) return;

  const todoItem = e.target.closest(".todo-item");
  const todoContent = todoItem.querySelector(".todo-content");

  // Create edit form
  const editForm = document.createElement("div");
  editForm.className = "edit-form";
  editForm.innerHTML = `
    <input type="text" value="${escapeHtml(todo.title)}" class="edit-title" />
    <input type="text" value="${escapeHtml(
      todo.description || ""
    )}" class="edit-description" placeholder="Description (optional)" />
    <button class="save-btn" data-id="${todoId}">Save</button>
    <button class="cancel-btn" data-id="${todoId}">Cancel</button>
  `;

  // Replace content with edit form
  todoContent.innerHTML = "";
  todoContent.appendChild(editForm);

  // Focus on title input
  editForm.querySelector(".edit-title").focus();

  // Add event listeners
  editForm.querySelector(".save-btn").addEventListener("click", handleSaveEdit);
  editForm
    .querySelector(".cancel-btn")
    .addEventListener("click", handleCancelEdit);
}

async function handleSaveEdit(e) {
  const todoId = parseInt(e.target.dataset.id);
  const editForm = e.target.closest(".edit-form");
  const title = editForm.querySelector(".edit-title").value.trim();
  const description = editForm.querySelector(".edit-description").value.trim();

  if (!title) return;

  const todo = todos.find((t) => t.id === todoId);
  const updatedTodo = {
    ...todo,
    title,
    description: description || null,
  };

  try {
    await updateTodo(todoId, updatedTodo);
    await loadTodos(); // This already calls updateStats()
  } catch (error) {
    // Error already handled in updateTodo
  }
}

function handleCancelEdit(e) {
  // Just reload to show original content
  loadTodos();
}

function handleDelete(e) {
  const todoId = parseInt(e.target.dataset.id);
  const todo = todos.find((t) => t.id === todoId);

  if (!todo) return;

  todoToDelete = todo;
  showDeleteModal(todo);
}

function showDeleteModal(todo) {
  // Populate the task preview
  deleteTaskPreview.innerHTML = `
    <h4>${escapeHtml(todo.title)}</h4>
    ${todo.description ? `<p>${escapeHtml(todo.description)}</p>` : ""}
  `;

  // Show the modal
  deleteModalOverlay.classList.add("active");
}

function closeDeleteModalHandler() {
  deleteModalOverlay.classList.remove("active");
  todoToDelete = null;
}

async function handleConfirmDelete() {
  if (!todoToDelete) return;

  try {
    await deleteTodo(todoToDelete.id);
    await loadTodos(); // This already calls updateStats()

    // Clear selection if deleted task was selected
    if (selectedTodo && selectedTodo.id === todoToDelete.id) {
      closeDetailsPanel();
    }

    closeDeleteModalHandler();
    showSuccessMessage("Task deleted successfully!");
  } catch (error) {
    showError("Failed to delete task");
  }
}

// Utility Functions
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString() + " " + date.toLocaleTimeString();
}

function openModal() {
  modalOverlay.classList.add("active");
  todoTitle.focus();
}

function closeModalHandler() {
  modalOverlay.classList.remove("active");
  todoForm.reset();
}

function closeDetailsPanel() {
  selectedTodo = null;
  updateTodoSelection();
  detailsContent.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon">📝</div>
      <p>Select a task to view details</p>
  </div>
  `;

  // Hide the details panel (for mobile only)
  if (window.innerWidth <= 1024) {
    taskDetails.classList.remove("open");
    taskDetailsBackdrop.classList.remove("open");
  }
}

function handleWindowResize() {
  // Handle responsive changes
  if (window.innerWidth > 1024) {
    // Desktop view - remove mobile classes
    taskDetails.classList.remove("open");
    taskDetailsBackdrop.classList.remove("open");
  }
}

function showError(message) {
  // Simple error display - you could make this more sophisticated
  alert(message);
}

function showSuccessMessage(message) {
  // Create success notification
  const notification = document.createElement("div");
  notification.className = "success-notification";
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: linear-gradient(135deg, #27ae60, #2ecc71);
    color: white;
    padding: 15px 25px;
    border-radius: 10px;
    box-shadow: 0 8px 25px rgba(39, 174, 96, 0.4);
    z-index: 1000;
    font-weight: 600;
    animation: slideInRight 0.5s ease-out, slideOutRight 0.5s ease-out 2.5s forwards;
  `;

  document.body.appendChild(notification);

  // Remove after animation
  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification);
    }
  }, 3000);
}

// Global functions for task details panel
window.toggleTaskStatus = async function (todoId) {
  const todo = todos.find((t) => t.id === todoId);
  if (!todo) return;

  const updatedTodo = { ...todo, completed: !todo.completed };

  try {
    await updateTodo(todoId, updatedTodo);
    await loadTodos(); // This already calls updateStats()

    // Update selected todo if it's the same
    if (selectedTodo && selectedTodo.id === todoId) {
      const updatedTodoFromList = todos.find((t) => t.id === todoId);
      if (updatedTodoFromList) {
        selectedTodo = updatedTodoFromList;
        showTaskDetails(updatedTodoFromList);
      }
    }
  } catch (error) {
    showError("Failed to update task status");
  }
};

window.editTask = function (todoId) {
  const todo = todos.find((t) => t.id === todoId);
  if (!todo) return;

  // Fill form with existing data
  todoTitle.value = todo.title;
  todoDescription.value = todo.description || "";

  // Open modal
  openModal();

  // Store the todo ID for updating
  todoForm.dataset.editingId = todoId;
};

window.deleteTask = function (todoId) {
  const todo = todos.find((t) => t.id === todoId);

  if (!todo) return;

  todoToDelete = todo;
  showDeleteModal(todo);
};

// Add CSS for success notification animation
const style = document.createElement("style");
style.textContent = `
  @keyframes slideInRight {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes slideOutRight {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(100%);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);
