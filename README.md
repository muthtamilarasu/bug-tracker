# 🐛 Bug Tracker - Enterprise Defect Management System

<div align="center">

![Bug Tracker Logo](https://via.placeholder.com/150x150/6366f1/ffffff?text=🐛)

**Production-ready defect tracking and management platform for QA teams**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)](https://nodejs.org/)
[![Vite](https://img.shields.io/badge/Vite-7.x-646CFF?logo=vite)](https://vitejs.dev/)

[Features](#features) • [Demo](#demo) • [Installation](#installation) • [Usage](#usage) • [Documentation](#documentation)

</div>

---

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Usage](#usage)
- [Security](#security)
- [Testing](#testing)
- [Deployment](#deployment)
- [Architecture](#architecture)
- [Contributing](#contributing)
- [License](#license)
- [Author](#author)

---

## ✨ Features

### Core Functionality
- 🐞 **Comprehensive Bug Tracking** - Create, edit, and manage defects with detailed metadata
- 📊 **Real-time Analytics** - Visual dashboards with Chart.js for bug statistics
- 🔐 **Role-Based Access Control** - Admin, Tester, and Developer roles with granular permissions
- 💬 **Collaborative Comments** - Team discussion on bug reports
- 📜 **Audit History** - Complete changelog for every bug status update
- 🔍 **Powerful Search** - Fuzzy search with Fuse.js across all bug attributes
- 🎯 **Advanced Filtering** - Filter by status, severity, priority, and assignee
- 📦 **Data Export** - CSV and JSON export capabilities

### UI/UX
- 🎨 **Modern Design** - Clean, professional interface with glassmorphism effects
- 🌓 **Dark Mode** - Toggle between light and dark themes
- 📱 **Fully Responsive** - Optimized for desktop, tablet, and mobile
- ⚡ **Fast & Smooth** - Optimized performance with code splitting
- 🎬 **Animated Transitions** - Polished user experience with smooth animations

### Security
- 🔒 **PBKDF2 Password Hashing** - 100,000 iterations with random salts
- 🛡️ **XSS Protection** - DOMPurify sanitization on all user inputs
- 🔐 **Encrypted Storage** - AES-GCM encryption for sensitive localStorage data
- 🚫 **CSP Headers** - Content Security Policy enforcement
- 🔑 **Session Management** - Secure 30-minute sessions with auto-expiry
- 🚦 **Rate Limiting** - Brute-force protection on login (3 attempts, 5-min lockout)

### Developer Experience
- ✅ **Comprehensive Testing** - Vitest (unit) + Playwright (E2E)
- 📏 **Code Quality** - ESLint + Prettier with pre-commit hooks
- 🚀 **CI/CD Pipeline** - GitHub Actions with automated testing and deployment
- 📦 **Docker Ready** - Multi-stage Dockerfile for containerized deployments
- 📖 **Full Documentation** - Architecture docs, API reference, and guides

---

## 🖥️ Interface Previews

### Login & Authentication
Secure login with role-based access.
![Login Page](src/assets/screenshots/login.png)

### Dashboard
Overview of project health and metrics.
![Dashboard](src/assets/screenshots/dashboard.png)

### Kanban Board
Drag-and-drop workflow management.
![Kanban Board](src/assets/screenshots/kanban.png)

### Bug Management
Comprehensive list with filters and search.
![Bug List](src/assets/screenshots/bugs.png)

### User Management
Role-based access control.
![User Management](src/assets/screenshots/users.png)

---

## �🛠️ Tech Stack

### Frontend
- **Framework**: Vanilla JavaScript (ES6+)
- **Bundler**: [Vite 7.x](https://vitejs.dev/) - Lightning-fast HMR and optimized builds
- **Styling**: Pure CSS with CSS Variables for theming
- **Database**: [SQL.js](https://sql.js.org/) - Client-side SQLite with localStorage persistence

### Libraries
- **Charts**: [Chart.js](https://www.chartjs.org/) - Data visualization
- **Search**: [Fuse.js](https://fusejs.io/) - Fuzzy search
- **Markdown**: [Marked](https://marked.js.org/) - Markdown rendering for bug descriptions
- **Syntax Highlighting**: [Highlight.js](https://highlightjs.org/)
- **Sanitization**: [DOMPurify](https://github.com/cure53/DOMPurify) - XSS prevention

### DevOps & Tooling
- **Testing**: Vitest + Playwright
- **Linting**: ESLint
- **Formatting**: Prettier
- **Git Hooks**: Husky + lint-staged
- **CI/CD**: GitHub Actions
- **Deployment**: Netlify / Vercel / Docker

---

## 📦 Prerequisites

Before you begin, ensure you have:

- **Node.js** >= 18.0.0
- **npm** >= 9.0.0
- Modern browser with [Web Crypto API](https://caniuse.com/cryptography) support

---

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/bug-tracker.git
cd bug-tracker
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Setup

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` and configure your settings (optional for local development):

```env
VITE_APP_NAME=Bug Tracker
VITE_ENCRYPTION_KEY=your-secure-key-here
```

> ⚠️ **Security Note**: Generate a strong encryption key for production:
> ```bash
> node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
> ```

### 4. Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

---

## 📖 Usage

### Login Credentials

The application comes with pre-seeded demo users:

| Role      | Username | Password   | Permissions                              |
|-----------|----------|------------|------------------------------------------|
| **Admin** | `admin`  | `admin123` | Full access - create, edit, delete, assign |
| **Tester** | `tester` | `test123`  | Create bugs, add comments, close/reopen  |
| **Developer** | `dev`    | `dev123`   | View, update progress, mark as fixed     |

### Creating a Bug

1. Navigate to **Report Bug** or click **+ New Bug**
2. Fill in the bug details:
   - Title (required)
   - Description (supports Markdown)
   - Severity: Blocker, Critical, Major, Minor, Trivial
   - Priority: High, Medium, Low
   - Environment: Browser, OS, Device
3. Click **Create Bug**

### Managing Bugs

- **Dashboard**: View statistics and recent bugs
- **Board**: Kanban-style board for visual workflow management
- **All Bugs**: Searchable, filterable table view
- **Bug Detail**: View full details, add comments, update status

### Exporting Data

From the Dashboard:
1. Click **Export Data**
2. Choose format:
   - **CSV** - For Excel/Sheets
   - **JSON** - Complete backup with full data

---

## 🔐 Security

### Password Requirements

Enforced on user creation (extendable to login):
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character (`@$!%*?&#`)

### Data Protection

- **Passwords**: Hashed with PBKDF2 (100,000 iterations)
- **Sessions**: Encrypted with AES-GCM before localStorage
- **Inputs**: Sanitized with DOMPurify to prevent XSS
- **SQL Injection**: Prevented via prepared statements

### Headers

When deployed, the app sets security headers:
- `Content-Security-Policy`
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `X-XSS-Protection`

---

## 🧪 Testing

### Unit Tests

```bash
# Run tests in watch mode
npm run test

# Run once with coverage
npm run test:coverage
```

Coverage reports are generated in `./coverage/`

### E2E Tests

```bash
# Install Playwright browsers (first time only)
npx playwright install

# Run E2E tests
npm run test:e2e
```

Test results available in `playwright-report/`

### Linting & Formatting

```bash
# Check for linting errors
npm run lint

# Auto-fix linting errors
npm run lint:fix

# Check formatting
npm run format:check

# Auto-format code
npm run format
```

---

## 🚀 Deployment

### Netlify (Recommended)

1. Push code to GitHub
2. Connect repository to Netlify
3. Build settings are auto-detected from `netlify.toml`
4. Deploy!

**One-click deploy:**

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy)

### Vercel

```bash
npm i -g vercel
vercel
```

Configuration in `vercel.json` is auto-detected.

### Docker

```bash
# Build image
docker build -t bug-tracker:latest .

# Run container
docker run -p 8080:80 bug-tracker:latest
```

Access at `http://localhost:8080`

### Manual Build

```bash
# Production build
npm run build:prod

# Files in ./dist can be served by any static host
```

---

## 🏗️ Architecture

### Folder Structure

```
bug-tracker/
├── src/
│   ├── components/      # Reusable UI components
│   ├── pages/           # Page-specific logic
│   ├── services/        # Business logic and data layer
│   │   ├── auth.js      # Authentication & RBAC
│   │   ├── storage.js   # CRUD operations
│   │   ├── database.js  # SQL.js database wrapper
│   │   └── workflow.js  # Bug lifecycle management
│   ├── utils/           # Utility functions
│   │   ├── crypto.js    # Password hashing (PBKDF2)
│   │   ├── encryption.js # AES-GCM encryption
│   │   ├── sanitizer.js  # Input validation & XSS prevention
│   │   └── ui.js        # UI helpers (toasts, modals)
│   ├── assets/          # Static assets (images, fonts)
│   └── css/             # Stylesheets
│       ├── variables.css # Design tokens
│       └── global.css   # Base styles
├── tests/
│   ├── unit/            # Vitest unit tests
│   └── e2e/             # Playwright E2E tests
├── .github/workflows/   # CI/CD pipelines
├── vite.config.js       # Vite configuration
├── Dockerfile           # Docker container
└── README.md            # You are here!
```

### Database Schema

```sql
-- Users table with salted password hashing
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,  -- PBKDF2 hash
  salt TEXT NOT NULL,      -- Random salt
  name TEXT NOT NULL,
  role TEXT NOT NULL,      -- Admin | Tester | Developer
  status TEXT DEFAULT 'Active',
  createdAt TEXT
);

-- Bugs table
CREATE TABLE bugs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT,             -- New | Assigned | In Progress | Fixed | Closed
  severity TEXT,           -- Blocker | Critical | Major | Minor | Trivial
  priority TEXT,           -- High | Medium | Low
  assignedTo TEXT,
  createdBy TEXT,
  createdAt TEXT,
  updatedAt TEXT,
  environment TEXT,        -- JSON
  attachments TEXT         -- JSON
);

-- Comments (relational)
CREATE TABLE comments (
  id TEXT PRIMARY KEY,
  bugId TEXT,
  userName TEXT,
  user TEXT,
  text TEXT,
  timestamp TEXT,
  FOREIGN KEY(bugId) REFERENCES bugs(id) ON DELETE CASCADE
);

-- Audit history
CREATE TABLE history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bugId TEXT,
  userName TEXT,
  user TEXT,
  action TEXT,
  fromStatus TEXT,
  toStatus TEXT,
  comment TEXT,
  timestamp TEXT,
  FOREIGN KEY(bugId) REFERENCES bugs(id) ON DELETE CASCADE
);
```

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style

- Follow ESLint rules
- Run `npm run format` before committing
- Write tests for new features
- Update documentation as needed

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Muthtamil Arasu E**

- Portfolio: [muthtamilarasu.in](https://muthtamilarasu.in/)
- Role: Quality Assurance Engineer | Software Testing Enthusiast
- LinkedIn: [Muthtamil Arasu E](https://www.linkedin.com/in/muthtamil-arasu-e/)
- GitHub: [@muthtamilarasu](https://github.com/muthtamilarasu)

---

## 🙏 Acknowledgments

- [Vite](https://vitejs.dev/) - Amazing build tool
- [Chart.js](https://www.chartjs.org/) - Beautiful charts
- [DOMPurify](https://github.com/cure53/DOMPurify) - XSS protection
- [SQL.js](https://sql.js.org/) - SQLite in the browser
- All open-source contributors

---

<div align="center">

**If you find this project helpful, please ⭐ star it!**

Made with ❤️ by [Muthtamil Arasu E](https://muthtamilarasu.in/)

</div>


