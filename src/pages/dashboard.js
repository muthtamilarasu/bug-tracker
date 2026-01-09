import { Auth } from '../services/auth.js';
import { Storage } from '../services/storage.js';
import { UI } from '../utils/ui.js';
import { setupSidebar } from '../components/layout.js';

let Chart; // Lazy loaded

document.addEventListener('DOMContentLoaded', async () => {
  // Check authentication
  if (!Auth.requireAuth()) return;

  // Init Storage FIRST
  await Storage.init();

  // Then Setup Sidebar
  setupSidebar();

  // Load Dashboard Data
  try {
    await loadDashboardData();
  } catch (error) {
    console.error('Failed to load dashboard:', error);
    UI.showToast('error', 'Error', 'Failed to load dashboard data');
  }

  // Listen for theme changes to update charts
  document.addEventListener('themeChanged', () => {
    loadDashboardData();
  });
});

async function loadDashboardData() {
  const stats = await Storage.getStatistics();

  // Update Cards
  animateValue('totalBugs', 0, stats.total, 1000);
  animateValue('openBugs', 0, stats.open, 1000);
  animateValue('closedBugs', 0, stats.closed, 1000);
  animateValue('criticalBugs', 0, stats.critical, 1000); // Only Blocker + Critical

  // Load Chart.js dynamically
  if (!Chart) {
    const module = await import('chart.js/auto');
    Chart = module.default;
  }

  // Render Charts
  renderStatusChart(stats.byStatus);
  renderSeverityChart(stats.bySeverity);

  // Load Recent Bugs
  await loadRecentBugs();
}

function animateValue(id, start, end, duration) {
  if (start === end) {
    document.getElementById(id).textContent = end;
    return;
  }

  const range = end - start;
  let current = start;
  const increment = end > start ? 1 : -1;
  const stepTime = Math.abs(Math.floor(duration / range));
  const obj = document.getElementById(id);

  const timer = setInterval(
    () => {
      current += increment;
      obj.textContent = current;
      if (current == end) {
        clearInterval(timer);
      }
    },
    Math.max(stepTime, 20)
  ); // Min 20ms to avoid freezing
}

function getThemeColor(variable) {
  return getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
}

function renderStatusChart(data) {
  const canvas = document.getElementById('statusChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  // Config colors mapping using CSS variables
  const colors = {
    New: getThemeColor('--status-new'),
    Assigned: getThemeColor('--status-assigned'),
    'In Progress': getThemeColor('--status-inprogress'),
    Fixed: getThemeColor('--status-fixed'),
    Retest: getThemeColor('--status-retest'),
    Closed: getThemeColor('--status-closed'),
    Reopen: getThemeColor('--status-reopen'),
  };

  // Get current theme colors
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = getThemeColor('--gray-600'); // Use variable for text too

  // Destroy existing chart if it exists
  const existingChart = Chart.getChart(canvas);
  if (existingChart) existingChart.destroy();

  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: Object.keys(data),
      datasets: [
        {
          label: 'Number of Bugs',
          data: Object.values(data),
          backgroundColor: Object.keys(data).map(
            status => colors[status] || getThemeColor('--gray-400')
          ),
          borderWidth: 1,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: {
            display: false,
          },
          ticks: {
            color: textColor,
          },
        },
        x: {
          grid: {
            display: false,
          },
          ticks: {
            color: textColor,
          },
        },
      },
    },
  });
}

function renderSeverityChart(data) {
  const canvas = document.getElementById('severityChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const colors = {
    Blocker: getThemeColor('--severity-blocker'),
    Critical: getThemeColor('--severity-critical'),
    Major: getThemeColor('--severity-major'),
    Minor: getThemeColor('--severity-minor'),
    Trivial: getThemeColor('--severity-trivial'),
  };

  // Get current theme colors
  const textColor = getThemeColor('--gray-600');

  // Destroy existing chart if it exists
  const existingChart = Chart.getChart(canvas);
  if (existingChart) existingChart.destroy();

  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: Object.keys(data),
      datasets: [
        {
          data: Object.values(data),
          backgroundColor: Object.keys(data).map(sev => colors[sev] || getThemeColor('--gray-400')),
          borderWidth: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: {
        legend: {
          position: 'right',
          labels: {
            usePointStyle: true,
            boxWidth: 10,
            color: textColor,
          },
        },
      },
    },
  });
}

async function loadRecentBugs() {
  const bugs = await Storage.getAllBugs();
  const recentBugs = bugs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);

  const tbody = document.getElementById('recentBugsTable');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (recentBugs.length === 0) {
    document.getElementById('emptyRecent').classList.remove('hidden');
    document.querySelector('.table').classList.add('hidden');
    return;
  }

  document.getElementById('emptyRecent').classList.add('hidden');
  document.querySelector('.table').classList.remove('hidden');

  recentBugs.forEach(bug => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><span class="font-mono text-sm font-medium text-primary-600">${bug.id}</span></td>
      <td>
        <div class="font-medium">${UI.truncate(bug.title, 40)}</div>
      </td>
      <td>${UI.getStatusBadge(bug.status)}</td>
      <td>${UI.getSeverityBadge(bug.severity)}</td>
      <td>
        ${bug.assignedTo
        ? `<div class="flex items-center gap-2">
            <div class="avatar avatar-xs">
              ${bug.assignedTo.charAt(0).toUpperCase()}
            </div>
            <span class="text-sm text-muted">${bug.assignedTo}</span>
           </div>`
        : '<span class="text-sm text-muted">Unassigned</span>'
      }
      </td>
    `;

    tr.addEventListener('click', () => {
      window.location.href = `bug-detail.html?id=${bug.id}`;
    });

    tbody.appendChild(tr);
  });

  // --- Export Functionality ---
  const exportDropdown = document.getElementById('exportDropdown');

  if (exportDropdown) {
    // Close dropdown when clicking outside
    document.addEventListener('click', e => {
      if (!e.target.closest('.dropdown')) {
        exportDropdown.classList.add('hidden');
      }
    });

    document.getElementById('exportCsvBtn').addEventListener('click', async () => {
      const csv = await Storage.exportToCSV();
      if (!csv) {
        UI.showToast('info', 'No Data', 'There are no bugs to export.');
        return;
      }
      downloadFile(
        csv,
        `bug-tracker-export-${new Date().toISOString().slice(0, 10)}.csv`,
        'text/csv'
      );
      exportDropdown.classList.add('hidden');
    });

    document.getElementById('exportJsonBtn').addEventListener('click', async () => {
      const bugs = await Storage.getAllBugs();
      if (bugs.length === 0) {
        UI.showToast('info', 'No Data', 'There are no bugs to export.');
        return;
      }
      const json = JSON.stringify(bugs, null, 2);
      downloadFile(
        json,
        `bug-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`,
        'application/json'
      );
      exportDropdown.classList.add('hidden');
    });
  }

  function downloadFile(content, fileName, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    UI.showToast('success', 'Export Complete', `File ${fileName} has been downloaded.`);
  }
}
