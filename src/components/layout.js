import { Auth } from '../services/auth.js';
import { NotificationsUI } from './notifications.js';

export function setupSidebar() {
  const user = Auth.getCurrentUser();
  if (user) {
    const nameEl = document.getElementById('userName');
    const roleEl = document.getElementById('userRole');
    const avatarEl = document.getElementById('userAvatar');

    if (nameEl) nameEl.textContent = user.name;
    if (roleEl) roleEl.textContent = user.role;
    if (avatarEl) avatarEl.textContent = user.name.charAt(0);

    // Highlight active link
    const currentPath = window.location.pathname.split('/').pop();

    // Admin Link Injection
    if (user.role === 'Admin') {
      const nav = document.querySelector('.sidebar-nav');
      if (nav && !document.getElementById('nav-users')) {
        // Create Users Link
        const usersItem = document.createElement('div');
        usersItem.className = 'nav-item';
        usersItem.id = 'nav-users';
        usersItem.innerHTML = `
                    <a href="users.html" class="nav-link ${currentPath === 'users.html' ? 'active' : ''}">
                        <span>👥</span> Users
                    </a>
                `;

        // Insert before 'Report Bug' (last item usually) or just append
        // Let's insert before the "Report Bug" link if possible, strictly for ordering
        // Finding "Report Bug" by href or just text content is brittle, appending is safer.
        // But ideally: Dashboard -> Board -> Bugs -> [Users] -> Report
        // Let's try to insert before the last child?
        // Or just append to nav.

        // Let's look for create-bug.html link parent
        const createBugLink = nav.querySelector('a[href="create-bug.html"]');
        if (createBugLink && createBugLink.parentNode) {
          nav.insertBefore(usersItem, createBugLink.parentNode);
        } else {
          nav.appendChild(usersItem);
        }
      }
    }

    document.querySelectorAll('.nav-link').forEach(link => {
      const linkHref = link.getAttribute('href');
      // Check if exact match or if both are empty/index
      if (linkHref === currentPath || (linkHref === 'index.html' && !currentPath)) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    // Logout handler
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      // Remove old listeners to avoid duplicates if re-run
      const newBtn = logoutBtn.cloneNode(true);
      logoutBtn.parentNode.replaceChild(newBtn, logoutBtn);
      newBtn.addEventListener('click', () => {
        Auth.logout();
      });
    }

    // Theme Toggle
    const themeBtn = document.getElementById('themeToggleBtn');
    if (themeBtn) {
      // Remove old listeners
      const newThemeBtn = themeBtn.cloneNode(true);
      themeBtn.parentNode.replaceChild(newThemeBtn, themeBtn);
      newThemeBtn.addEventListener('click', () => {
        import('../utils/ui.js').then(({ UI }) => UI.toggleTheme());
      });
    }

    // Initialize Notifications
    NotificationsUI.init();

    // Branding Injection
    const sidebarFooter = document.querySelector('.sidebar-footer');
    if (sidebarFooter && !document.getElementById('qa-branding')) {
      const branding = document.createElement('div');
      branding.id = 'qa-branding';
      branding.className = 'qa-branding';
      branding.innerHTML = `
                <div class="qa-badge">QA Engineer Edition</div>
                <div class="qa-credit">Built by <a href="https://muthtamilarasu.in/" target="_blank" style="color: inherit; text-decoration: underline;">Muthtamil Arasu E</a></div>
            `;
      // Insert before user-info or append?
      // The footer usually contains user info. Let's append after user info.
      sidebarFooter.appendChild(branding);
    }
  }
}
