import { Auth } from '../services/auth.js';
import { UI } from '../utils/ui.js';

document.getElementById('loginForm').addEventListener('submit', async e => {
  e.preventDefault();

  // Clear previous errors
  document.querySelectorAll('.form-error').forEach(el => (el.textContent = ''));
  document
    .querySelectorAll('.form-input, .form-select')
    .forEach(el => el.classList.remove('error'));

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  // Validation
  let hasError = false;

  if (!username) {
    document.getElementById('usernameError').textContent = 'Username is required';
    document.getElementById('username').classList.add('error');
    hasError = true;
  }

  if (!password) {
    document.getElementById('passwordError').textContent = 'Password is required';
    document.getElementById('password').classList.add('error');
    hasError = true;
  }

  if (hasError) return;

  // Attempt login
  const result = await Auth.login(username, password);

  if (result.success) {
    UI.showToast('success', 'Login Successful', `Welcome back, ${result.user.name}!`);
    setTimeout(() => {
      window.location.href = 'pages/dashboard.html';
    }, 500);
  } else {
    UI.showToast('error', 'Login Failed', result.message);

    if (result.field === 'credentials') {
      document.getElementById('username').classList.add('error');
      document.getElementById('password').classList.add('error');
      document.getElementById('passwordError').textContent = result.message;
    }
  }
});
