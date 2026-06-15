# Smart To-Do List Web Application

A modern, responsive Smart To-Do List application built using **HTML**, **CSS**, and **Vanilla JavaScript**. This project is designed as a clean portfolio-ready frontend submission for a second-year Computer Science internship application.

## Features

- Add, edit, delete, and complete tasks
- Press `Enter` to quickly add a task
- Save tasks automatically using `localStorage`
- Load saved tasks after page refresh
- Task categories: Study, Work, Personal, Shopping, and Other
- Task priorities: High, Medium, and Low
- Due date and creation timestamp for every task
- Notes or description field for extra task details
- Instant search while typing
- Filter tasks by All, Completed, and Pending
- Sort tasks by Newest First, Oldest First, Due Date, and Priority
- Dashboard showing total, completed, pending, and completion percentage
- Animated progress bar
- Dark and light mode toggle with saved preference
- Drag-and-drop task reordering
- Clear all completed tasks
- Toast notifications for user actions
- Delete confirmation for safer task removal
- Fully responsive layout for desktop, tablet, and mobile

## Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript ES6
- Browser `localStorage`

## Folder Structure

```text
smart-todo-list/
├── index.html
├── style.css
├── script.js
└── README.md
```

## How to Run

Clone or download the project, then open the project folder in VS Code.

Using VS Code Live Server:

1. Install the **Live Server** extension.
2. Right-click `index.html`.
3. Select **Open with Live Server**.

Using Python local server:

```bash
python -m http.server 5500
```

Then open:

```text
http://localhost:5500/
```

## Major JavaScript Functions

- `initApp()` initializes the app, loads saved tasks and theme, binds events, and renders the UI.
- `addTask()` creates a new task object with title, notes, category, priority, due date, status, and timestamp.
- `updateTask()` updates an existing task when the user edits it.
- `deleteTask()` removes a task after user confirmation.
- `toggleTask()` marks a task as completed or pending.
- `renderTasks()` displays the current task list based on search, filter, and sort options.
- `renderDashboard()` updates total tasks, completed tasks, pending tasks, percentage, and progress bar.
- `saveTasks()` stores all tasks in `localStorage`.
- `loadTasks()` restores tasks from `localStorage` when the page loads.
- `toggleTheme()` switches between light and dark mode and saves the preference.

## Project Highlights

This project focuses on practical frontend development skills such as DOM manipulation, event handling, responsive design, local storage, form validation, state management, and user-friendly UI interactions without using any external JavaScript framework.

## Author

Created as a frontend development internship portfolio project.
