import { Auth } from '../services/auth.js';
import { Storage } from '../services/storage.js';
import { UI } from '../utils/ui.js';
import { setupSidebar } from '../components/layout.js';

document.addEventListener('DOMContentLoaded', async () => {
  // Check authentication
  if (!Auth.requireAuth()) return;

  // Initialize DB
  await Storage.init();

  // Then Setup Sidebar
  setupSidebar();

  // Populate filters (assignees)
  await populateAssigneeFilter();

  // Initial Load
  await loadBugs();

  // Event Listeners for Filters
  document.getElementById('searchInput').addEventListener('input', UI.debounce(loadBugs, 300));
  document.getElementById('statusFilter').addEventListener('change', loadBugs);
  document.getElementById('severityFilter').addEventListener('change', loadBugs);
  document.getElementById('priorityFilter').addEventListener('change', loadBugs);
  document.getElementById('assigneeFilter').addEventListener('change', loadBugs);
  document.getElementById('resetFilters').addEventListener('click', resetFilters);

  // Sorting
  document.querySelectorAll('th.sortable').forEach(th => {
    th.addEventListener('click', () => {
      handleSort(th.dataset.sort);
    });
  });

  // Pagination
  document.getElementById('prevPage').addEventListener('click', () => changePage(-1));
  document.getElementById('nextPage').addEventListener('click', () => changePage(1));
});

// State
let currentPage = 1;
const itemsPerPage = 10;
let currentSort = { field: 'createdAt', direction: 'desc' };

async function populateAssigneeFilter() {
  const select = document.getElementById('assigneeFilter');
  const bugs = await Storage.getAllBugs();

  // Get unique assignees
  const assignees = [...new Set(bugs.map(b => b.assignedTo).filter(Boolean))];

  assignees.forEach(assignee => {
    const option = document.createElement('option');
    option.value = assignee;
    option.textContent = assignee;
    select.appendChild(option);
  });
}

async function loadBugs() {
  showLoading(true);

  try {
    const filters = {
      status: document.getElementById('statusFilter').value,
      severity: document.getElementById('severityFilter').value,
      priority: document.getElementById('priorityFilter').value,
      assignedTo: document.getElementById('assigneeFilter').value,
    };

    const searchQuery = document.getElementById('searchInput').value;

    // Get all bugs first
    let bugs = await Storage.getAllBugs();

    // Apply Search
    if (searchQuery) {
      bugs = await Storage.searchBugs(searchQuery);
    }

    // Apply Filters (manually since IDB is async but we loaded all)
    if (filters.status !== 'all') {
      bugs = bugs.filter(b => b.status === filters.status);
    }
    if (filters.severity !== 'all') {
      bugs = bugs.filter(b => b.severity === filters.severity);
    }
    if (filters.priority !== 'all') {
      bugs = bugs.filter(b => b.priority === filters.priority);
    }
    if (filters.assignedTo !== 'all') {
      bugs = bugs.filter(b => b.assignedTo === filters.assignedTo);
    }

    // Apply Sort
    sortBugs(bugs);

    // Pagination
    const totalItems = bugs.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);

    // Adjust page if out of bounds
    if (currentPage > totalPages) currentPage = Math.max(1, totalPages);
    if (currentPage < 1) currentPage = 1;

    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const paginatedBugs = bugs.slice(start, end);

    renderBugsTable(paginatedBugs);
    updatePaginationControls(totalItems, start, end, totalPages);

    // Show empty state if needed
    const emptyState = document.getElementById('emptyState');
    const tableContainer = document.querySelector('.table');

    if (totalItems === 0) {
      emptyState.classList.remove('hidden');
      tableContainer.classList.add('hidden');
    } else {
      emptyState.classList.add('hidden');
      tableContainer.classList.remove('hidden');
    }
  } catch (error) {
    console.error('Error loading bugs:', error);
    UI.showToast('error', 'Error', 'Failed to load bugs');
  } finally {
    showLoading(false);
  }
}

function renderBugsTable(bugs) {
  const tbody = document.getElementById('bugsTableBody');
  tbody.innerHTML = '';

  bugs.forEach(bug => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
            <td><span class="font-mono text-sm font-medium text-primary-600">${bug.id}</span></td>
            <td>
                <div class="font-medium">${UI.truncate(bug.title, 50)}</div>
            </td>
            <td>${UI.getStatusBadge(bug.status)}</td>
            <td>${UI.getSeverityBadge(bug.severity)}</td>
            <td>${UI.getPriorityBadge(bug.priority)}</td>
            <td>
                ${
                  bug.assignedTo
                    ? `<div class="flex items-center gap-2">
                        <div class="avatar avatar-xs">
                            ${bug.assignedTo.charAt(0).toUpperCase()}
                        </div>
                        <span class="text-sm text-muted">${bug.assignedTo}</span>
                    </div>`
                    : '<span class="text-sm text-muted">Unassigned</span>'
                }
            </td>
            <td class="text-sm text-gray-500">${UI.formatRelativeTime(bug.createdAt)}</td>
        `;

    tr.addEventListener('click', () => {
      window.location.href = `bug-detail.html?id=${bug.id}`;
    });

    tbody.appendChild(tr);
  });
}

function sortBugs(bugs) {
  bugs.sort((a, b) => {
    let valA = a[currentSort.field];
    let valB = b[currentSort.field];

    // Handle string comparison case-insensitive
    if (typeof valA === 'string') valA = valA.toLowerCase();
    if (typeof valB === 'string') valB = valB.toLowerCase();

    if (valA < valB) return currentSort.direction === 'asc' ? -1 : 1;
    if (valA > valB) return currentSort.direction === 'asc' ? 1 : -1;
    return 0;
  });
}

function handleSort(field) {
  if (currentSort.field === field) {
    currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
  } else {
    currentSort.field = field;
    currentSort.direction = 'desc'; // Default to desc for new field
  }

  // Update icons
  document.querySelectorAll('.sort-icon').forEach(icon => (icon.textContent = '↕'));

  // Set active icon
  const th = document.querySelector(`th[data-sort="${field}"]`);
  const icon = th.querySelector('.sort-icon');
  icon.textContent = currentSort.direction === 'asc' ? '↑' : '↓';

  loadBugs();
}

function changePage(delta) {
  currentPage += delta;
  loadBugs();
}

function updatePaginationControls(total, start, end, totalPages) {
  document.getElementById('startRange').textContent = total === 0 ? 0 : start + 1;
  document.getElementById('endRange').textContent = Math.min(end, total);
  document.getElementById('totalItems').textContent = total;

  document.getElementById('prevPage').disabled = currentPage === 1;
  document.getElementById('nextPage').disabled = currentPage === totalPages || total === 0;
}

function resetFilters() {
  document.getElementById('searchInput').value = '';
  document.getElementById('statusFilter').value = 'all';
  document.getElementById('severityFilter').value = 'all';
  document.getElementById('priorityFilter').value = 'all';
  document.getElementById('assigneeFilter').value = 'all';

  currentPage = 1;
  loadBugs();
}

function showLoading(show) {
  const loading = document.getElementById('loading');
  const table = document.querySelector('.table');

  if (show) {
    loading.classList.remove('hidden');
    table.style.opacity = '0.5';
  } else {
    loading.classList.add('hidden');
    table.style.opacity = '1';
  }
}
