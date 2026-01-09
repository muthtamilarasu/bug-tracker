/**
 * Markdown Editor Module
 * Wraps marked.js and DOMPurify for safe rendering
 * Adds Syntax Highlighting via highlight.js
 */
import { marked } from 'marked';
import { gfmHeadingId } from 'marked-gfm-heading-id';
import { markedHighlight } from 'marked-highlight';
import hljs from 'highlight.js';
import DOMPurify from 'dompurify';

class EditorModule {
  constructor() {
    this.configureMarked();
  }

  configureMarked() {
    marked.use(
      {
        gfm: true,
        breaks: true,
      },
      gfmHeadingId(),
      markedHighlight({
        langPrefix: 'hljs language-',
        highlight(code, lang) {
          const language = hljs.getLanguage(lang) ? lang : 'plaintext';
          return hljs.highlight(code, { language }).value;
        },
      })
    );
  }

  /**
   * Initialize an editor instance on a container
   * @param {string} containerId - ID of the container element
   * @param {string} initialValue - Initial markdown content
   * @returns {Object} Editor instance
   */
  init(containerId, initialValue = '') {
    const container = document.getElementById(containerId);
    if (!container) return null;

    // Create DOM structure
    container.innerHTML = `
            <div class="markdown-editor">
                <div class="editor-toolbar">
                    <button type="button" class="editor-btn" title="Bold" data-action="bold"><strong>B</strong></button>
                    <button type="button" class="editor-btn" title="Italic" data-action="italic"><em>I</em></button>
                    <div class="divider text-gray-300 mx-1">|</div>
                    <button type="button" class="editor-btn" title="Heading 1" data-action="h1">H1</button>
                    <button type="button" class="editor-btn" title="Heading 2" data-action="h2">H2</button>
                    <button type="button" class="editor-btn" title="Heading 3" data-action="h3">H3</button>
                    <div class="divider text-gray-300 mx-1">|</div>
                    <button type="button" class="editor-btn" title="Code Block" data-action="code-block">Code</button>
                    <button type="button" class="editor-btn" title="Quote" data-action="quote">""</button>
                    <button type="button" class="editor-btn" title="List" data-action="list">•</button>
                    <div class="divider text-gray-300 mx-1">|</div>
                    <button type="button" class="editor-btn toggle-preview" title="Preview">👁️ Preview</button>
                </div>
                <div class="editor-content-area">
                    <textarea class="editor-textarea" placeholder="Type with Markdown...">${initialValue}</textarea>
                    <div class="editor-preview markdown-body"></div>
                </div>
            </div>
        `;

    const textarea = container.querySelector('.editor-textarea');
    const preview = container.querySelector('.editor-preview');
    const previewBtn = container.querySelector('.toggle-preview');
    let isPreviewMode = false;

    // Toolbar Actions
    container.querySelectorAll('.editor-btn[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        this.insertMarkdown(textarea, action);
        textarea.focus();
      });
    });

    // Toggle Preview
    previewBtn.addEventListener('click', () => {
      isPreviewMode = !isPreviewMode;

      if (isPreviewMode) {
        const html = this.render(textarea.value);
        preview.innerHTML = html;
        preview.classList.add('active');
        textarea.classList.add('hidden');
        previewBtn.classList.add('active');
      } else {
        preview.classList.remove('active');
        textarea.classList.remove('hidden');
        previewBtn.classList.remove('active');
      }
    });

    return {
      getValue: () => textarea.value,
      setValue: val => {
        textarea.value = val;
        if (isPreviewMode) {
          preview.innerHTML = this.render(val);
        }
      },
      getTextarea: () => textarea,
    };
  }

  /**
   * Insert markdown syntax at cursor position
   */
  insertMarkdown(textarea, action) {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end);

    let wrapper = '';
    let placeholder = '';

    switch (action) {
      case 'bold':
        wrapper = '**';
        placeholder = 'bold text';
        break;
      case 'italic':
        wrapper = '_';
        placeholder = 'italic text';
        break;
      case 'code':
        wrapper = '`';
        placeholder = 'code';
        break;
      case 'code-block':
        wrapper = '```\n';
        placeholder = 'code here';
        break;
      case 'quote':
        wrapper = '> ';
        placeholder = 'quote';
        break;
      case 'list':
        wrapper = '- ';
        placeholder = 'list item';
        break;
      case 'h1':
        wrapper = '# ';
        placeholder = 'Heading 1';
        break;
      case 'h2':
        wrapper = '## ';
        placeholder = 'Heading 2';
        break;
      case 'h3':
        wrapper = '### ';
        placeholder = 'Heading 3';
        break;
    }

    // Special handling for block vs inline
    let newText;
    const blockActions = ['quote', 'list', 'h1', 'h2', 'h3', 'code-block'];

    if (blockActions.includes(action)) {
      // Block level
      const before = text.substring(0, start);
      const after = text.substring(end);
      const needsNewline = before.length > 0 && !before.endsWith('\n');
      let prefix = needsNewline ? '\n' + wrapper : wrapper;
      let suffix = '';

      if (action === 'code-block') {
        suffix = '\n```';
      }

      newText = before + prefix + (selected || placeholder) + suffix + after;
      textarea.value = newText;
    } else {
      // Inline
      newText =
        text.substring(0, start) +
        wrapper +
        (selected || placeholder) +
        wrapper +
        text.substring(end);
      textarea.value = newText;
    }
  }

  /**
   * Parse and sanitize markdown with syntax highlighting
   * @param {string} markdown
   * @returns {string} Sanitized HTML
   */
  render(markdown) {
    if (!markdown) return '';
    const rawHtml = marked.parse(markdown);
    return DOMPurify.sanitize(rawHtml);
  }
}

export const Editor = new EditorModule();
