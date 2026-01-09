import { Auth } from '../services/auth.js';
import { Storage } from '../services/storage.js';
import { UI } from '../utils/ui.js';
import { setupSidebar } from '../components/layout.js';

document.addEventListener('DOMContentLoaded', async () => {
  try {
    console.log('Users page initializing...');
    // Initialize
    await Storage.init();
    console.log('Storage initialized');

    setupSidebar(); // Moved here as per instruction

    // Auth Check
    if (!Auth.requireAuth()) return;

    // Role Check - Only Admin can access
    const currentUser = Auth.getCurrentUser();
    if (currentUser.role !== 'Admin') {
      alert('Access Denied: You need Admin privileges to view this page.');
      window.location.href = 'dashboard.html';
      return;
    }

    setupSidebar();
    await loadUsers();
    setupModal();
    console.log('Users page setup complete');
  } catch (e) {
    console.error('Error initializing users page:', e);
  }
});

async function loadUsers() {
  const users = await Storage.getAllUsers();
  renderUsersTable(users);
}

function renderUsersTable(users) {
  const tbody = document.getElementById('usersTable');
  tbody.innerHTML = '';

  const currentUser = Auth.getCurrentUser();

  users.forEach(user => {
    const tr = document.createElement('tr');

    // Status Badge Style
    const statusClass = user.status === 'Active' ? 'badge-success' : 'badge-error';

    // Avoid Deleting Self
    const isSelf = user.username === currentUser.username;

    tr.innerHTML = `
            <td><span class="font-mono text-sm">${user.username}</span></td>
            <td><div class="font-medium">${user.name}</div></td>
            <td>${UI.getBadge(user.role, 'badge-primary')}</td>
            <td><span class="badge ${statusClass}">${user.status}</span></td>
            <td>
                <div class="flex gap-2">
                    <button class="btn btn-secondary btn-sm edit-btn" data-id="${user.id}">Edit</button>
                    ${!isSelf ? `<button class="btn btn-secondary btn-sm delete-btn text-error" data-id="${user.id}">Delete</button>` : ''}
                    ${!isSelf ? `<button class="btn btn-secondary btn-sm toggle-btn" data-id="${user.id}">${user.status === 'Active' ? 'Disable' : 'Enable'}</button>` : ''}
                </div>
            </td>
        `;

    // Edit
    tr.querySelector('.edit-btn').addEventListener('click', () => openEditModal(user));

    // Delete
    const delBtn = tr.querySelector('.delete-btn');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        if (confirm(`Are you sure you want to delete user ${user.username}?`)) {
          await Storage.deleteUser(user.id);
          UI.showToast('success', 'User Deleted');
          loadUsers();
        }
      });
    }

    // Toggle Status
    const toggleBtn = tr.querySelector('.toggle-btn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', async () => {
        const newStatus = user.status === 'Active' ? 'Disabled' : 'Active';
        await Storage.updateUser(user.id, { status: newStatus });
        UI.showToast('success', 'Status Updated');
        loadUsers();
      });
    }

    tbody.appendChild(tr);
  });
}

/**
 * Modal Management
 * Handles opening/closing of the Add/Edit User modal and form submission.
 */
function setupModal() {
  const modal = document.getElementById('userModal');
  const form = document.getElementById('userForm');

  if (!modal || !form) {
    console.error('Modal or form element not found!');
    return;
  }

  const addUserBtn = document.getElementById('addUserBtn');
  if (addUserBtn) {
    addUserBtn.addEventListener('click', () => {
      console.log('Add User clicked');
      openAddModal();
    });
  } else {
    console.error('addUserBtn not found in DOM');
  }

  const closeBtn = document.getElementById('closeModalBtn');
  if (closeBtn) closeBtn.addEventListener('click', () => closeModal());

  const cancelBtn = document.getElementById('cancelModalBtn');
  if (cancelBtn) cancelBtn.addEventListener('click', () => closeModal());

  const saveBtn = document.getElementById('saveUserBtn');
  if (saveBtn) {
    saveBtn.addEventListener('click', async () => {
      console.log('Save User clicked');
      const id = document.getElementById('userId').value;
      const username = document.getElementById('usernameInput').value;
      const name = document.getElementById('nameInput').value;
      const role = document.getElementById('roleInput').value;
      const password = document.getElementById('passwordInput').value;
      const status = document.getElementById('statusInput').value;

      if (!username || !name) {
        UI.showToast('error', 'Validation Error', 'Please fill in all required fields');
        return;
      }

      try {
        if (id) {
          // Update
          const updates = { name, role, status };
          if (password) updates.password = password; // Only update pw if provided

          await Storage.updateUser(id, updates);
          UI.showToast('success', 'User Updated');
        } else {
          // Create
          if (!password) {
            UI.showToast('error', 'Validation Error', 'Password is required for new users');
            return;
          }
          await Storage.createUser({ username, name, role, password });
          UI.showToast('success', 'User Created');
        }
        closeModal();
        loadUsers();
      } catch (e) {
        console.error('Error saving user:', e);
        UI.showToast('error', 'Operation Failed', e.message);
      }
    });
  } else {
    console.error('saveUserBtn not found');
  }
}

function openAddModal() {
  const modal = document.getElementById('userModal');
  const form = document.getElementById('userForm');

  document.getElementById('modalTitle').textContent = 'Add User';
  document.getElementById('userId').value = '';
  form.reset();
  document.getElementById('statusGroup').classList.add('hidden'); // Default active on create
  modal.classList.remove('hidden');
}

function openEditModal(user) {
  console.log('Edit User clicked:', user);
  const modal = document.getElementById('userModal');
  const form = document.getElementById('userForm');

  document.getElementById('modalTitle').textContent = 'Edit User';
  document.getElementById('userId').value = user.id;
  document.getElementById('usernameInput').value = user.username;
  // Username usually immutable in simple systems, but we allow viewing it. Maybe disable input?
  document.getElementById('usernameInput').disabled = true;

  document.getElementById('nameInput').value = user.name;
  document.getElementById('roleInput').value = user.role;
  document.getElementById('passwordInput').value = ''; // Don't show current pw
  document.getElementById('statusInput').value = user.status;

  document.getElementById('statusGroup').classList.remove('hidden');
  modal.classList.remove('hidden');
}

function closeModal() {
  const modal = document.getElementById('userModal');
  modal.classList.add('hidden');
  document.getElementById('usernameInput').disabled = false;
}
