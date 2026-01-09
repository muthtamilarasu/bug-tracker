/**
 * Notifications UI Module
 * Handles the display of the notification bell and modal
 */
import { Auth } from '../services/auth.js';
import { Storage } from '../services/storage.js';
import { UI } from '../utils/ui.js';

export const NotificationsUI = (function () {
  let currentUser = null;
  let checkInterval = null;

  function init() {
    currentUser = Auth.getCurrentUser();
    if (!currentUser) return;

    // Inject Bell into Sidebar Footer or Header
    // Finding .user-info to place it nearby, or .theme-toggle-container
    // Inject Bell into Sidebar Actions
    const sidebarActions = document.querySelector('.sidebar-actions');
    if (sidebarActions) {
      // Prevent duplicate bells
      if (document.querySelector('.notification-container')) return;

      const container = document.createElement('div');
      container.className = 'notification-container';
      container.style.cursor = 'pointer';

      // Create the notification button
      const btn = document.createElement('button');
      btn.className = 'btn btn-secondary btn-sm';
      btn.title = 'Notifications';
      btn.innerHTML = `
                <span>🔔</span>
                <span id="notifBadge" class="notif-badge hidden">0</span>
            `;

      container.appendChild(btn);

      // Insert at the beginning of actions
      sidebarActions.insertBefore(container, sidebarActions.firstChild);

      // Add spacing/margin via class or inline if needed, but flex gap handles it usually
      // container.style.marginRight = '0.5rem';

      btn.addEventListener('click', openModal);
    }

    // Initial check and set interval
    checkNotifications();
    if (checkInterval) clearInterval(checkInterval);
    checkInterval = setInterval(checkNotifications, 10000); // Check every 10s

    // Create Modal HTML
    createModal();
  }

  async function checkNotifications() {
    if (!currentUser) return;
    const notifs = await Storage.getUserNotifications(currentUser.username);
    const unread = notifs.filter(n => !n.read).length;

    const badge = document.getElementById('notifBadge');
    if (badge) {
      if (unread > 0) {
        badge.textContent = unread;
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    }
  }

  function createModal() {
    if (document.getElementById('notificationModal')) return;

    const modal = document.createElement('div');
    modal.id = 'notificationModal';
    modal.className = 'modal hidden';
    modal.style.display = 'none'; // Force inline hide to prevent FOUC
    modal.innerHTML = `
            <div class="modal-content" style="max-width: 500px;">
                <div class="modal-header">
                    <h2>Notifications</h2>
                    <div style="display: flex; gap: 10px;">
                         <button class="btn btn-sm btn-secondary" id="markAllReadBtn">Mark all read</button>
                         <button class="close-btn" id="closeNotifModal">&times;</button>
                    </div>
                </div>
                <div class="modal-body">
                    <div id="notificationList" class="notification-list">
                        <!-- Items -->
                    </div>
                </div>
            </div>
        `;
    document.body.appendChild(modal);

    document.getElementById('closeNotifModal').addEventListener('click', () => {
      modal.classList.add('hidden');
      modal.style.display = 'none';
    });

    document.getElementById('markAllReadBtn').addEventListener('click', async () => {
      await Storage.markAllNotificationsRead(currentUser.username);
      await checkNotifications();
      await renderList(); // Refresh list to show all read
    });

    modal.addEventListener('click', e => {
      if (e.target === modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
      }
    });
  }

  async function openModal() {
    await renderList();
    const modal = document.getElementById('notificationModal');
    modal.classList.remove('hidden');
    modal.style.display = ''; // Remove inline display:none to let CSS handle it (flex/block)
  }

  async function renderList() {
    const notifs = await Storage.getUserNotifications(currentUser.username);
    // Sort by timestamp desc
    notifs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const list = document.getElementById('notificationList');
    list.innerHTML = '';

    if (notifs.length === 0) {
      list.innerHTML = `
                <div class="empty-state" style="padding: 2rem; text-align: center;">
                    <div style="font-size: 2rem; margin-bottom: 0.5rem; color: var(--gray-300);">🔕</div>
                    <p style="color: var(--gray-500);">No notifications yet</p>
                </div>
            `;
      return;
    }

    notifs.forEach(n => {
      const item = document.createElement('div');
      item.className = `notification-item ${n.read ? 'read' : 'unread'}`;
      item.innerHTML = `
                <div class="notif-content">
                    <p class="notif-message">${UI.escapeHtml(n.message)}</p>
                    <small class="notif-time">${UI.formatRelativeTime(n.timestamp)}</small>
                </div>
                ${!n.read ? '<div class="notif-dot"></div>' : ''}
            `;

      item.addEventListener('click', async () => {
        if (!n.read) {
          await Storage.markNotificationRead(n.id);
          await checkNotifications();
        }
        if (n.link) {
          window.location.href = n.link;
        } else {
          // Just refresh list to show read status if no link
          renderList();
        }
      });

      list.appendChild(item);
    });
  }

  // Styles injection removed - moved to src/css/notifications.css

  return { init };
})();
