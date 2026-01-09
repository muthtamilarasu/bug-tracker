import { Auth } from '../services/auth.js';
import { Storage } from '../services/storage.js';
import { UI } from '../utils/ui.js';
import { setupSidebar } from '../components/layout.js';

document.addEventListener('DOMContentLoaded', async () => {
  if (!Auth.requireAuth()) return;

  // Init Storage FIRST
  await Storage.init();

  // Then Setup Sidebar (which needs DB for notifications)
  setupSidebar();

  // Check Duplicate Title Debounce
  const titleInput = document.getElementById('title');
  titleInput.addEventListener('input', () => {
    document.getElementById('titleCount').textContent = titleInput.value.length;
    checkDuplicateTitle(titleInput.value);
  });

  setupForm();
  setupFileUpload();
});

// Attachments storage
let attachedFiles = [];

function setupForm() {
  const form = document.getElementById('createBugForm');

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (validateForm()) {
      await createBug();
    }
  });
}

const checkDuplicateTitle = UI.debounce(async title => {
  if (title.length < 5) return;

  const duplicate = await Storage.findDuplicateByTitle(title);
  const errorSpan = document.getElementById('titleError');
  const titleInput = document.getElementById('title');

  if (duplicate) {
    errorSpan.textContent = `Warning: A similar bug already exists (${duplicate.id})`;
    titleInput.classList.add('warning');
  } else {
    errorSpan.textContent = '';
    titleInput.classList.remove('warning');
  }
}, 500);

function validateForm() {
  let isValid = true;
  const requiredIds = [
    'title',
    'description',
    'severity',
    'priority',
    'steps',
    'expected',
    'actual',
  ];

  // Clear errors
  document.querySelectorAll('.form-error').forEach(e => (e.textContent = ''));
  document
    .querySelectorAll('.form-input, .form-select, .form-textarea')
    .forEach(e => e.classList.remove('error'));

  // Check required inputs
  requiredIds.forEach(id => {
    const el = document.getElementById(id);
    if (!el.value.trim()) {
      el.classList.add('error');
      isValid = false;
    }
  });

  if (!isValid) {
    UI.showToast('error', 'Validation Error', 'Please fill in all required fields.');
  }

  return isValid;
}

function setupFileUpload() {
  const dropZone = document.getElementById('dropZone');
  const fileInput = document.getElementById('fileInput');
  const previewList = document.getElementById('previewList');

  // Drag & Drop
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, preventDefaults, false);
  });

  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
  });

  dropZone.addEventListener('drop', handleDrop, false);
  dropZone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', handleFiles);

  function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;
    handleFiles({ target: { files: files } });
  }

  function handleFiles(e) {
    const files = [...e.target.files];
    files.forEach(uploadFile);
  }

  function uploadFile(file) {
    // Validate type and size (Max 5MB)
    if (!file.type.startsWith('image/')) {
      UI.showToast('error', 'Invalid File', 'Only image files are allowed.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      UI.showToast('error', 'File Too Large', 'Max file size is 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = () => {
      const base64data = reader.result;
      attachedFiles.push(base64data);
      renderPreview(base64data, attachedFiles.length - 1);
    };
  }

  function renderPreview(src, index) {
    const div = document.createElement('div');
    div.className = 'file-preview-item';
    div.innerHTML = `
      <img src="${src}" class="file-preview-image">
      <button type="button" class="file-remove-btn" data-index="${index}">&times;</button>
    `;
    previewList.appendChild(div);

    // Add event listener to remove button
    div.querySelector('.file-remove-btn').addEventListener('click', function (e) {
      e.stopPropagation(); // prevent triggering dropzone
      attachedFiles.splice(index, 1);
      div.remove();
      // Re-render whole list or just handle array? Splice messes up indices of subsequent items if we used index in attribute.
      // For safety in this demo, let's just clear and re-render all to keep indices synced.
      // Or simpler: filter visually.
      // Let's re-render all to be safe.
      previewList.innerHTML = '';
      attachedFiles.forEach((f, i) => renderPreview(f, i));
    });
  }
}

async function createBug() {
  const bugData = {
    title: document.getElementById('title').value.trim(),
    severity: document.getElementById('severity').value,
    priority: document.getElementById('priority').value,
    description: document.getElementById('description').value.trim(), // Use textarea directly
    stepsToReproduce: document.getElementById('steps').value,
    expectedResult: document.getElementById('expected').value,
    actualResult: document.getElementById('actual').value,
    browser: document.getElementById('browser').value,
    os: document.getElementById('os').value,
    device: document.getElementById('device').value,
    attachments: attachedFiles,
  };

  try {
    const newBug = await Storage.createBug(bugData);

    UI.showToast('success', 'Bug Created', `Bug ${newBug.id} has been reported successfully.`);

    // Redirect after delay
    setTimeout(() => {
      window.location.href = `bug-detail.html?id=${newBug.id}`;
    }, 1500);
  } catch (error) {
    console.error(error);
    UI.showToast('error', 'Creation Failed', 'An error occurred while creating the bug.');
  }
}
