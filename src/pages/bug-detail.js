import { Auth } from '../services/auth.js';
import { Storage } from '../services/storage.js';
import { UI } from '../utils/ui.js';
import { setupSidebar } from '../components/layout.js';
// Editor and Workflow are also in pages directory
import { Editor } from './editor.js';
import { Workflow } from '../services/workflow.js';

document.addEventListener('DOMContentLoaded', async () => {
  if (!Auth.requireAuth()) return;

  // Init Storage FIRST
  await Storage.init();

  // Then Setup Sidebar
  setupSidebar();

  const urlParams = new URLSearchParams(window.location.search);
  const bugId = urlParams.get('id');

  if (!bugId) {
    UI.showToast('error', 'Error', 'No Bug ID specified');
    setTimeout(() => (window.location.href = 'bugs.html'), 2000);
    return;
  }

  await loadBugDetails(bugId);

  // Init Comment Editor
  window.commentEditor = Editor.init('commentEditor');
  setupCommentBox(bugId);

  // Image modal close
  const imageModal = document.getElementById('imageModal');
  if (imageModal) {
    imageModal.addEventListener('click', e => {
      if (e.target === imageModal || e.target.id === 'closeModal') {
        imageModal.classList.add('hidden');
      }
    });
  }

  setupDragAndDrop();
});

async function loadBugDetails(bugId) {
  const bug = await Storage.getBugById(bugId);
  if (!bug) {
    document.getElementById('bugContent').innerHTML =
      '<div class="empty-state"><h3>Bug Not Found</h3><a href="bugs.html">Go Back</a></div>';
    return;
  }

  // Populate Fields
  document.getElementById('bugId').textContent = bug.id;
  document.getElementById('bugTitle').textContent = bug.title;

  // Render Markdown for Description
  const descHtml = Editor.render(bug.description);
  const descEl = document.getElementById('bugDescription');
  descEl.innerHTML = descHtml;
  descEl.classList.add('markdown-body');

  // Meta
  document.getElementById('bugStatus').innerHTML = UI.getStatusBadge(bug.status);
  document.getElementById('bugSeverity').innerHTML = UI.getSeverityBadge(bug.severity);
  document.getElementById('bugPriority').innerHTML = UI.getPriorityBadge(bug.priority);
  document.getElementById('bugAssignee').textContent = bug.assignedTo || 'Unassigned';
  document.getElementById('bugReporter').textContent = bug.createdBy;
  document.getElementById('bugCreated').textContent = UI.formatDate(bug.createdAt);

  // Details
  document.getElementById('bugSteps').innerHTML = UI.sanitizeHTML(bug.stepsToReproduce).replace(
    /\n/g,
    '<br>'
  );
  document.getElementById('bugExpected').innerHTML = UI.sanitizeHTML(bug.expectedResult).replace(
    /\n/g,
    '<br>'
  );
  document.getElementById('bugActual').innerHTML = UI.sanitizeHTML(bug.actualResult).replace(
    /\n/g,
    '<br>'
  );

  const envText = [
    bug.environment.browser && `Browser: ${bug.environment.browser}`,
    bug.environment.os && `OS: ${bug.environment.os}`,
    bug.environment.device && `Device: ${bug.environment.device}`,
  ]
    .filter(Boolean)
    .join(' | ');
  document.getElementById('bugEnvironment').textContent =
    envText || 'No environment info specified';

  // Attachments
  const grid = document.getElementById('attachmentGrid');
  grid.innerHTML = '';
  if (bug.attachments && bug.attachments.length > 0) {
    bug.attachments.forEach(file => {
      // Supports object structure from recent update
      const src = file.data || file; // Backwards compatible
      const div = document.createElement('div');
      div.className = 'attachment-item';
      div.innerHTML = `<img src="${src}" class="attachment-img">`;
      div.onclick = () => openImage(src);
      grid.appendChild(div);
    });
    document.getElementById('noAttachments').classList.add('hidden');
  } else {
    document.getElementById('noAttachments').classList.remove('hidden');
  }

  // Timeline (Comments + History)
  renderTimeline(bug);

  // Actions
  await renderActions(bug);
}

function renderTimeline(bug) {
  const timeline = document.getElementById('activityTimeline');
  timeline.innerHTML = '';

  // Merge logs
  const historyItems = (bug.history || []).map(h => ({ ...h, type: 'history' }));
  const commentItems = (bug.comments || []).map(c => ({
    ...c,
    type: 'comment',
    action: 'Commented',
  }));

  const allItems = [...historyItems, ...commentItems].sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  );

  allItems.forEach(item => {
    const div = document.createElement('div');
    div.className = `timeline-item ${item.type}`;

    let content = '';

    if (item.type === 'comment') {
      // Render Markdown for comments
      content = `<div class="markdown-body text-sm">${Editor.render(item.text)}</div>`;
    } else {
      // History formatting
      if (item.action === 'status_change') {
        content = `Changed status from <strong>${item.fromStatus}</strong> to <strong>${item.toStatus}</strong>`;
      } else if (item.action === 'assigned') {
        content = `${item.comment}`;
      } else if (item.action === 'created') {
        content = `Created the bug`;
      } else {
        content = item.action;
      }

      if (item.comment && item.action !== 'assigned') {
        content += `<br><em>${UI.sanitizeHTML(item.comment)}</em>`;
      }
    }

    div.innerHTML = `
      <div class="timeline-marker"></div>
      <div class="timeline-header">
        <span class="timeline-user">${item.userName || item.user}</span>
        <span class="timeline-date">${UI.formatRelativeTime(item.timestamp)}</span>
      </div>
      <div class="timeline-content">${content}</div>
    `;

    timeline.appendChild(div);
  });
}

async function renderActions(bug) {
  const actionsContainer = document.getElementById('actionButtons');
  actionsContainer.innerHTML = '';

  const actions = await Workflow.getAvailableActions(bug.id);
  console.log('Available actions:', actions);

  actions.forEach(action => {
    if (action.type === 'comment') return; // Handled by editor

    if (action.type === 'transition') {
      const btn = document.createElement('button');
      const actionColor = getActionColorClass(action.toStatus);
      btn.className = `btn ${actionColor}`;
      btn.textContent = action.label;
      btn.onclick = () => handleTransition(bug.id, action.toStatus);
      actionsContainer.appendChild(btn);
    } else if (action.type === 'delete') {
      const btn = document.createElement('button');
      btn.className = 'btn btn-danger';
      btn.textContent = 'Delete';
      btn.addEventListener('click', e => {
        e.preventDefault();
        handleDelete(bug.id);
      });
      actionsContainer.appendChild(btn);
    } else if (action.type === 'assign') {
      const btn = document.createElement('button');
      btn.className = 'btn btn-secondary';
      btn.textContent = 'Assign';
      btn.addEventListener('click', e => {
        e.preventDefault();
        handleAssign(bug.id);
      });
      actionsContainer.appendChild(btn);
    }
  });
}

function getActionColorClass(status) {
  switch (status) {
    case 'Fixed':
      return 'btn-success';
    case 'Closed':
      return 'btn-success';
    case 'In Progress':
      return 'btn-primary';
    case 'Retest':
      return 'btn-warning';
    case 'Reopen':
      return 'btn-danger';
    default:
      return 'btn-secondary';
  }
}

async function handleTransition(bugId, toStatus) {
  let comment = '';
  if (['Reopen', 'Fixed', 'Closed'].includes(toStatus)) {
    comment = prompt(`(Optional) Add a comment for moving to ${toStatus}:`);
    if (comment === null) return;
  }

  const result = await Workflow.transitionBug(bugId, toStatus, comment || '');
  if (result.success) {
    UI.showToast('success', 'Status Updated', result.message);
    await loadBugDetails(bugId);
  } else {
    UI.showToast('error', 'Update Failed', result.message);
  }
}

async function handleAssign(bugId) {
  const users = ['admin', 'tester', 'developer'];
  const assignee = prompt(`Assign to user (${users.join(', ')}):`);
  if (!assignee) return;

  const result = await Workflow.assignBug(bugId, assignee);
  if (result.success) {
    UI.showToast('success', 'Assigned', result.message);
    await loadBugDetails(bugId);
  } else {
    UI.showToast('error', 'Assignment Failed', result.message);
  }
}

async function handleDelete(bugId) {
  showConfirmModal('Are you sure you want to delete this bug? This cannot be undone.', async () => {
    try {
      // UI.showLoading(true); // Optional
      await Storage.deleteBug(bugId);
      UI.showToast('success', 'Deleted', 'Bug deleted successfully');
      setTimeout(() => {
        window.location.href = 'bugs.html';
      }, 1000);
    } catch (error) {
      console.error('Delete failed:', error);
      UI.showToast('error', 'Error', 'Failed to delete bug');
    }
  });
}

// Modal Logic
let confirmCallback = null;

function setupConfirmModal() {
  const modal = document.getElementById('confirmModal');
  const closeBtn = document.getElementById('closeConfirmModal');
  const cancelBtn = document.getElementById('cancelConfirmBtn');
  const confirmBtn = document.getElementById('confirmActionBtn');

  function closeModal() {
    modal.classList.add('hidden');
    confirmCallback = null;
  }

  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);

  confirmBtn.addEventListener('click', () => {
    if (confirmCallback) confirmCallback();
    closeModal();
  });

  // Subtlety: Close on backdrop click (optional but good UX)
  modal.addEventListener('click', e => {
    if (e.target === modal) closeModal();
  });
}

function showConfirmModal(message, onConfirm) {
  const modal = document.getElementById('confirmModal');
  document.getElementById('confirmMessage').textContent = message;
  confirmCallback = onConfirm;
  modal.classList.remove('hidden');
}

function setupCommentBox(bugId) {
  document.getElementById('postCommentBtn').addEventListener('click', async () => {
    const text = window.commentEditor.getValue().trim();

    if (!text) {
      UI.showToast('warning', 'Empty Comment', 'Please enter a comment.');
      return;
    }

    try {
      await Storage.addComment(bugId, text);
      window.commentEditor.setValue(''); // Clear editor
      UI.showToast('success', 'Posted', 'Comment added successfully');
      await loadBugDetails(bugId);
    } catch (error) {
      console.error(error);
      UI.showToast('error', 'Error', 'Failed to add comment');
    }
  });
}

function openImage(src) {
  document.getElementById('modalImage').src = src;
  document.getElementById('imageModal').classList.remove('hidden');
}

function setupDragAndDrop() {
  // Optional additional drag and drop if implementing attachment adding in details view
}
