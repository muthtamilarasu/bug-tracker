// Workflow Module - Bug Lifecycle Management
import { Auth } from './auth.js';
import { Storage } from './storage.js';

// Valid state transitions
const TRANSITIONS = {
  New: ['Assigned'],
  Assigned: ['In Progress'],
  'In Progress': ['Fixed'],
  Fixed: ['Retest'],
  Retest: ['Closed', 'Reopen'],
  Reopen: ['Assigned'],
  Closed: [],
};

// Role permissions for transitions
const ROLE_PERMISSIONS = {
  Admin: {
    canTransition: () => true, // Admin can do everything
    actions: ['assign', 'progress', 'fix', 'retest', 'close', 'reopen', 'delete'],
  },
  Tester: {
    canTransition: (from, to) => {
      // Tester can close or reopen from Retest
      if (from === 'Retest' && (to === 'Closed' || to === 'Reopen')) {
        return true;
      }
      return false;
    },
    actions: ['close', 'reopen'],
  },
  Developer: {
    canTransition: (from, to) => {
      // Developer can: Assigned -> In Progress, In Progress -> Fixed, assign to self
      const validTransitions = [
        ['New', 'Assigned'],
        ['Assigned', 'In Progress'],
        ['In Progress', 'Fixed'],
        ['Reopen', 'Assigned'],
      ];
      return validTransitions.some(([f, t]) => f === from && t === to);
    },
    actions: ['assign', 'progress', 'fix'],
  },
};

/**
 * Check if transition is valid
 * @param {string} fromStatus - Current status
 * @param {string} toStatus - Target status
 * @returns {boolean} True if transition is valid
 */
function isValidTransition(fromStatus, toStatus) {
  const allowedTransitions = TRANSITIONS[fromStatus] || [];
  return allowedTransitions.includes(toStatus);
}

/**
 * Check if user can perform transition
 * @param {string} fromStatus - Current status
 * @param {string} toStatus - Target status
 * @param {string} userRole - User's role
 * @returns {Object} Result with can perform and message
 */
function canPerformTransition(fromStatus, toStatus, userRole) {
  // Check if transition is valid in workflow
  if (!isValidTransition(fromStatus, toStatus)) {
    return {
      allowed: false,
      message: `Invalid transition from ${fromStatus} to ${toStatus}`,
    };
  }

  // Check role permissions
  const rolePermission = ROLE_PERMISSIONS[userRole];
  if (!rolePermission) {
    return {
      allowed: false,
      message: 'Invalid user role',
    };
  }

  if (!rolePermission.canTransition(fromStatus, toStatus)) {
    return {
      allowed: false,
      message: `${userRole} is not authorized to transition from ${fromStatus} to ${toStatus}`,
    };
  }

  return {
    allowed: true,
    message: 'Transition allowed',
  };
}

/**
 * Transition bug to new status
 * @param {string} bugId - Bug ID
 * @param {string} toStatus - Target status
 * @param {string} comment - Optional comment
 * @returns {Promise<Object>} Result object
 */
async function transitionBug(bugId, toStatus, comment = '') {
  const bug = await Storage.getBugById(bugId);
  if (!bug) {
    return {
      success: false,
      message: 'Bug not found',
    };
  }

  const currentUser = Auth.getCurrentUser();
  if (!currentUser) {
    return {
      success: false,
      message: 'User not authenticated',
    };
  }

  const fromStatus = bug.status;

  // Check if user can perform this transition
  const permissionCheck = canPerformTransition(fromStatus, toStatus, currentUser.role);
  if (!permissionCheck.allowed) {
    return {
      success: false,
      message: permissionCheck.message,
    };
  }

  // Perform transition
  const updates = {
    status: toStatus,
    updatedAt: new Date().toISOString(),
  };

  // Auto-assign to current user for certain transitions
  if (toStatus === 'Assigned' && !bug.assignedTo) {
    updates.assignedTo = currentUser.username;
  }

  // Update bug
  const updatedBug = await Storage.updateBug(bugId, updates);

  // Add history entry
  await Storage.addHistory(bugId, 'status_change', fromStatus, toStatus, comment);

  // Notification Logic
  if (bug.assignedTo && bug.assignedTo !== currentUser.username) {
    await Storage.createNotification({
      userId: bug.assignedTo,
      message: `Bug ${bugId}: Status changed to ${toStatus} by ${currentUser.name}`,
      type: 'status',
      link: `bug-detail.html?id=${bugId}`,
    });
  }
  if (bug.createdBy !== currentUser.username && ['Fixed', 'Closed', 'Retest'].includes(toStatus)) {
    await Storage.createNotification({
      userId: bug.createdBy,
      message: `Bug ${bugId} reported by you is now ${toStatus}`,
      type: 'status',
      link: `bug-detail.html?id=${bugId}`,
    });
  }

  return {
    success: true,
    message: `Bug status changed from ${fromStatus} to ${toStatus}`,
    bug: updatedBug,
  };
}

/**
 * Assign bug to user
 * @param {string} bugId - Bug ID
 * @param {string} assignee - Username to assign to
 * @returns {Promise<Object>} Result object
 */
async function assignBug(bugId, assignee) {
  const bug = await Storage.getBugById(bugId);
  if (!bug) {
    return {
      success: false,
      message: 'Bug not found',
    };
  }

  const currentUser = Auth.getCurrentUser();
  if (!currentUser) {
    return {
      success: false,
      message: 'User not authenticated',
    };
  }

  // Check permissions
  if (!['Admin', 'Developer'].includes(currentUser.role)) {
    return {
      success: false,
      message: 'You do not have permission to assign bugs',
    };
  }

  // For developers, they can only assign to themselves
  if (currentUser.role === 'Developer' && assignee !== currentUser.username) {
    return {
      success: false,
      message: 'Developers can only assign bugs to themselves',
    };
  }

  // Update bug
  const updates = {
    assignedTo: assignee,
    status: bug.status === 'New' ? 'Assigned' : bug.status,
  };

  const updatedBug = await Storage.updateBug(bugId, updates);

  // Add history
  await Storage.addHistory(
    bugId,
    'assigned',
    bug.status,
    updates.status,
    `Assigned to ${assignee}`
  );

  // Notification
  if (assignee !== currentUser.username) {
    await Storage.createNotification({
      userId: assignee,
      message: `You have been assigned Bug ${bugId} by ${currentUser.name}`,
      type: 'assign',
      link: `bug-detail.html?id=${bugId}`,
    });
  }

  return {
    success: true,
    message: `Bug assigned to ${assignee}`,
    bug: updatedBug,
  };
}

/**
 * Get available actions for bug based on current user role
 * @param {string} bugId - Bug ID
 * @returns {Promise<Array>} Array of available actions
 */
async function getAvailableActions(bugId) {
  const bug = await Storage.getBugById(bugId);
  if (!bug) return [];

  const currentUser = Auth.getCurrentUser();
  if (!currentUser) return [];

  const actions = [];
  const currentStatus = bug.status;

  // Get possible next statuses
  const possibleTransitions = TRANSITIONS[currentStatus] || [];

  possibleTransitions.forEach(nextStatus => {
    const permissionCheck = canPerformTransition(currentStatus, nextStatus, currentUser.role);
    if (permissionCheck.allowed) {
      actions.push({
        type: 'transition',
        label: getTransitionLabel(currentStatus, nextStatus),
        toStatus: nextStatus,
        fromStatus: currentStatus,
      });
    }
  });

  // Add other actions based on role
  if (currentUser.role === 'Admin') {
    actions.push({ type: 'delete', label: 'Delete Bug' });
    actions.push({ type: 'edit', label: 'Edit Bug' });
  }

  if (['Admin', 'Developer'].includes(currentUser.role) && currentStatus !== 'Closed') {
    actions.push({ type: 'assign', label: 'Assign Bug' });
  }

  // Everyone can comment
  actions.push({ type: 'comment', label: 'Add Comment' });

  return actions;
}

/**
 * Get human-readable label for transition
 * @param {string} from - From status
 * @param {string} to - To status
 * @returns {string} Label
 */
function getTransitionLabel(from, to) {
  const labels = {
    'New-Assigned': 'Assign',
    'Assigned-In Progress': 'Start Progress',
    'In Progress-Fixed': 'Mark as Fixed',
    'Fixed-Retest': 'Ready for Retest',
    'Retest-Closed': 'Close Bug',
    'Retest-Reopen': 'Reopen Bug',
    'Reopen-Assigned': 'Reassign',
  };

  const key = `${from}-${to}`;
  return labels[key] || `Move to ${to}`;
}

/**
 * Get workflow status color
 * @param {string} status - Status
 * @returns {string} Color class
 */
function getStatusColor(status) {
  const colors = {
    New: 'gray',
    Assigned: 'primary',
    'In Progress': 'warning',
    Fixed: 'purple',
    Retest: 'pink',
    Closed: 'success',
    Reopen: 'error',
  };

  return colors[status] || 'gray';
}

export const Workflow = {
  isValidTransition,
  canPerformTransition,
  transitionBug,
  assignBug,
  getAvailableActions,
  getTransitionLabel,
  getStatusColor,
  TRANSITIONS,
};
