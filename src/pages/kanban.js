import { Auth } from '../services/auth.js';
import { Storage } from '../services/storage.js';
import { UI } from '../utils/ui.js';
import { setupSidebar } from '../components/layout.js';
import { Workflow } from '../services/workflow.js';

document.addEventListener('DOMContentLoaded', async () => {
  console.log('Kanban: DOMContentLoaded');
  if (!Auth.requireAuth()) return;

  // Init Storage
  console.log('Kanban: Initializing Storage...');
  await Storage.init();
  console.log('Kanban: Storage Initialized');

  setupSidebar();

  setupKanbanFilter();
  console.log('Kanban: Loading Board...');
  await loadKanbanBoard();
  console.log('Kanban: Board Loaded');

  setupDragAndDrop();

  document.getElementById('refreshBtn').addEventListener('click', loadKanbanBoard);
});

function setupKanbanFilter() {
  const filter = document.getElementById('assigneeFilter');
  filter.addEventListener('change', loadKanbanBoard);
}

const COLUMNS = [
  { id: 'New', title: 'New' },
  { id: 'Assigned', title: 'Assigned' },
  { id: 'In Progress', title: 'In Progress' },
  { id: 'Fixed', title: 'Fixed' },
  { id: 'Retest', title: 'Retest' },
  { id: 'Closed', title: 'Closed' },
  { id: 'Reopen', title: 'Reopen' },
];

async function loadKanbanBoard() {
  console.log('Kanban: loadKanbanBoard called');
  const board = document.getElementById('kanbanBoard');
  if (!board) {
    console.error('Kanban: Board element not found!');
    return;
  }
  board.innerHTML = ''; // Clear existing

  // Create Columns
  COLUMNS.forEach(col => {
    const colDiv = document.createElement('div');
    colDiv.className = 'kanban-column';
    colDiv.dataset.status = col.id;

    colDiv.innerHTML = `
            <div class="kanban-column-header">
                <span class="column-title">${col.title}</span>
                <span class="column-count" id="count-${col.id.replace(/\s+/g, '')}">0</span>
            </div>
            <div class="kanban-cards-container" id="col-${col.id.replace(/\s+/g, '')}"></div>
        `;

    board.appendChild(colDiv);
  });

  // Load Bugs
  try {
    let bugs = await Storage.getAllBugs();

    // Filter
    const assigneeFilter = document.getElementById('assigneeFilter').value;
    if (assigneeFilter === 'me') {
      const user = Auth.getCurrentUser();
      bugs = bugs.filter(b => b.assignedTo === user.username);
    }

    // Distribute bugs
    bugs.forEach(bug => {
      const colId = `col-${bug.status.replace(/\s+/g, '')}`;
      const container = document.getElementById(colId);
      if (container) {
        const card = createBugCard(bug);
        container.appendChild(card);
      }
    });

    // Update counts
    COLUMNS.forEach(col => {
      const countId = `count-${col.id.replace(/\s+/g, '')}`;
      const colId = `col-${col.id.replace(/\s+/g, '')}`;
      const count = document.getElementById(colId).children.length;
      document.getElementById(countId).textContent = count;
    });
  } catch (error) {
    console.error('Error loading kanban:', error);
    UI.showToast('error', 'Error', 'Failed to load board');
  }
}

function createBugCard(bug) {
  const card = document.createElement('div');
  card.className = 'kanban-card';
  card.draggable = true;
  card.dataset.bugId = bug.id;

  // Border color based on severity
  const severityColors = {
    Blocker: 'var(--severity-blocker)',
    Critical: 'var(--severity-critical)',
    Major: 'var(--severity-major)',
    Minor: 'var(--severity-minor)',
    Trivial: 'var(--severity-trivial)',
  };
  card.style.borderLeft = `4px solid ${severityColors[bug.severity] || 'gray'}`;

  card.innerHTML = `
        <div class="card-header-row">
            <span class="bug-id">${bug.id}</span>
            ${UI.getPriorityBadge(bug.priority)}
        </div>
        <div class="card-title">${UI.truncate(bug.title, 50)}</div>
        <div class="card-footer-row">
            <div class="avatar avatar-xs" title="${bug.assignedTo || 'Unassigned'}">
                ${bug.assignedTo ? bug.assignedTo.charAt(0).toUpperCase() : '?'}
            </div>
            <span class="time-ago">${UI.formatRelativeTime(bug.updatedAt)}</span>
        </div>
    `;

  card.addEventListener('click', () => {
    window.location.href = `bug-detail.html?id=${bug.id}`;
  });

  // Drag Events
  card.addEventListener('dragstart', handleDragStart);
  card.addEventListener('dragend', handleDragEnd);

  return card;
}

// Drag & Drop Handling
let draggedCard = null;

function handleDragStart(e) {
  draggedCard = this;
  setTimeout(() => this.classList.add('dragging'), 0);
}

function handleDragEnd() {
  this.classList.remove('dragging');
  draggedCard = null;
  document.querySelectorAll('.kanban-column').forEach(col => {
    col.classList.remove('drag-over');
  });
}

function setupDragAndDrop() {
  const board = document.getElementById('kanbanBoard');

  board.addEventListener('dragover', e => {
    e.preventDefault();
    const column = e.target.closest('.kanban-column');
    if (column && !column.classList.contains('drag-over')) {
      document.querySelectorAll('.kanban-column').forEach(c => c.classList.remove('drag-over'));
      column.classList.add('drag-over');
    }
  });

  board.addEventListener('drop', async e => {
    e.preventDefault();
    const column = e.target.closest('.kanban-column');

    if (column && draggedCard) {
      column.classList.remove('drag-over');

      const bugId = draggedCard.dataset.bugId;
      const newStatus = column.dataset.status;

      // Validate Drop
      await handleDrop(bugId, newStatus);
    }
  });
}

async function handleDrop(bugId, newStatus) {
  // Optimistic UI update could be done, but let's be safe and await result
  const result = await Workflow.transitionBug(bugId, newStatus, 'Status changed via Kanban Board');

  if (result.success) {
    UI.showToast('success', 'Moved', `Bug moved to ${newStatus}`);
    await loadKanbanBoard(); // Reload to refresh state/counts
  } else {
    UI.showToast('warning', 'Not Allowed', result.message);
    // Drag end will handle snapping back visually naturally
  }
}
