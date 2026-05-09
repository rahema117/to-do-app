// ── State ──────────────────────────────────────────
let tasks = JSON.parse(localStorage.getItem('taskflow') || '[]');
let currentFilter = 'all';
let searchQuery = '';

// ── Save to LocalStorage ───────────────────────────
function save() {
  localStorage.setItem('taskflow', JSON.stringify(tasks));
}

// ── Render All Tasks ───────────────────────────────
function render() {
  const list = document.getElementById('taskList');
  const empty = document.getElementById('emptyState');
  list.innerHTML = '';

  // Filter tasks
  let visible = tasks
    .map((task, index) => ({ ...task, index }))
    .filter(task => {
      if (currentFilter === 'active')  return !task.done;
      if (currentFilter === 'done')    return  task.done;
      if (currentFilter === 'starred') return  task.starred;
      return true;
    })
    .filter(task =>
      task.text.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => b.starred - a.starred); // starred on top

  // Show or hide empty state
  empty.style.display = visible.length === 0 ? 'block' : 'none';

  // Build task elements
  visible.forEach(task => {
    list.appendChild(createTaskElement(task));
  });

  updateCounters();
}

// ── Create a Single Task Element ───────────────────
function createTaskElement(task) {
  const div = document.createElement('div');
  div.className = `task-item${task.done ? ' done' : ''}${task.starred ? ' starred' : ''}`;
  div.dataset.index = task.index;

  // Due date HTML
  let dueHTML = '';
  if (task.due) {
    const today = new Date().toISOString().split('T')[0];
    const isOverdue = task.due < today && !task.done;
    dueHTML = `
      <div class="task-due${isOverdue ? ' overdue' : ''}">
        <i class="fa-regular fa-calendar"></i>
        ${task.due}${isOverdue ? ' — Overdue!' : ''}
      </div>`;
  }

  div.innerHTML = `
    <!-- Star Button -->
    <button class="star-btn${task.starred ? ' starred' : ''}" data-action="star" title="Star task">
      <i class="fa-${task.starred ? 'solid' : 'regular'} fa-star"></i>
    </button>

    <!-- Task Info -->
    <div class="task-info">
      <div class="task-text">${escapeHTML(task.text)}</div>
      ${dueHTML}
    </div>

    <!-- Edit Button -->
    <button class="action-btn btn-edit" data-action="edit" title="Edit">
      <i class="fa-solid fa-pen-to-square"></i>
    </button>

    <!-- Status Toggle Button -->
    <button class="action-btn btn-status${task.done ? ' done' : ''}" data-action="toggle"
      title="${task.done ? 'Mark unfinished' : 'Mark done'}">
      <i class="fa-${task.done ? 'solid' : 'regular'} fa-${task.done ? 'heart' : 'face-angry'}"></i>
    </button>

    <!-- Delete Button -->
    <button class="action-btn btn-delete" data-action="delete" title="Delete">
      <i class="fa-solid fa-trash"></i>
    </button>
  `;

  // Handle button clicks
  div.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const idx = parseInt(div.dataset.index);
    const action = btn.dataset.action;

    if (action === 'star') {
      tasks[idx].starred = !tasks[idx].starred;
      save(); render();
    }
    if (action === 'toggle') {
      tasks[idx].done = !tasks[idx].done;
      save(); render();
    }
    if (action === 'delete') {
      div.classList.add('removing');
      div.addEventListener('animationend', () => {
        tasks.splice(idx, 1);
        save(); render();
      }, { once: true });
    }
    if (action === 'edit') {
      startEditing(div, idx);
    }
  });

  return div;
}

// ── Inline Edit ────────────────────────────────────
function startEditing(div, idx) {
  const textEl = div.querySelector('.task-text');
  const input = document.createElement('input');
  input.className = 'edit-input';
  input.value = tasks[idx].text;
  textEl.replaceWith(input);
  input.focus();

  function finishEdit() {
    const newText = input.value.trim();
    if (newText) tasks[idx].text = newText;
    save(); render();
  }

  input.addEventListener('blur', finishEdit);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') finishEdit();
    if (e.key === 'Escape') render();
  });
}

// ── Update Counter Badges ──────────────────────────
function updateCounters() {
  const total = tasks.length;
  const done  = tasks.filter(t => t.done).length;
  document.getElementById('cntTotal').textContent = total;
  document.getElementById('cntDone').textContent  = done;
  document.getElementById('cntLeft').textContent  = total - done;
}

// ── Escape HTML to prevent XSS ─────────────────────
function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Add Task ───────────────────────────────────────
function addTask() {
  const input = document.getElementById('taskInput');
  const dateInput = document.getElementById('dateInput');
  const text = input.value.trim();

  if (!text) {
    input.style.borderColor = 'var(--danger)';
    input.focus();
    setTimeout(() => input.style.borderColor = '', 800);
    return;
  }

  tasks.push({
    text: text,
    done: false,
    starred: false,
    due: dateInput.value || ''
  });

  save();
  render();

  input.value = '';
  dateInput.value = '';
  input.focus();
}

// ── Event: Add Button & Enter Key ─────────────────
document.getElementById('addBtn').addEventListener('click', addTask);

document.getElementById('taskInput').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') addTask();
});

// ── Event: Filter Buttons ─────────────────────────
document.querySelectorAll('.filter-btn').forEach(function (btn) {
  btn.addEventListener('click', function () {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    render();
  });
});

// ── Event: Search ─────────────────────────────────
document.getElementById('searchInput').addEventListener('input', function (e) {
  searchQuery = e.target.value;
  render();
});

// ── Event: Clear Done ─────────────────────────────
document.getElementById('clearDoneBtn').addEventListener('click', function () {
  tasks = tasks.filter(t => !t.done);
  save();
  render();
});

// ── Event: Theme Toggle ───────────────────────────
let isDark = localStorage.getItem('taskflow_theme') !== 'light';

function applyTheme() {
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  const icon = document.querySelector('#themeToggle i');
  icon.className = isDark ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
  localStorage.setItem('taskflow_theme', isDark ? 'dark' : 'light');
}

document.getElementById('themeToggle').addEventListener('click', function () {
  isDark = !isDark;
  applyTheme();
});

// ── Init ──────────────────────────────────────────
applyTheme();
render();
