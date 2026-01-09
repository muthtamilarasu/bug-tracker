# Contributing to Bug Tracker

Thank you for your interest in contributing to Bug Tracker! We welcome contributions from the community.

## Code of Conduct

- Be respectful and inclusive
- Provide constructive feedback
- Focus on the issue, not the person
- Help create a positive environment

## How to Contribute

### Reporting Bugs

1. Check if the bug has already been reported
2. Use the bug report template
3. Include steps to reproduce
4. Provide screenshots if applicable
5. Mention your environment (Browser, OS)

### Suggesting Features

1. Check existing feature requests
2. Clearly describe the feature and its benefits
3. Provide examples or mockups if possible

### Pull Requests

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Make your changes
4. Write/update tests
5. Run linting and tests locally
6. Commit with clear messages
7. Push and create a PR

## Development Setup

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/bug-tracker.git
cd bug-tracker

# Install dependencies
npm install

# Start dev server
npm run dev
```

## Code Standards

### JavaScript

- Use ES6+ features
- Follow ESLint rules
- Add JSDoc comments for functions
- Keep functions small and focused
- Prefer `const` over `let`

### CSS

- Use CSS variables for colors
- Follow BEM naming convention
- Keep selectors specific but not over-specific
- Mobile-first responsive design

### Commits

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add user profile page
fix: resolve login redirect issue
docs: update README installation steps
test: add unit tests for auth service
refactor: simplify bug filtering logic
```

## Testing Requirements

- Write unit tests for new utilities and services
- Add E2E tests for new user flows
- Maintain minimum 70% code coverage
- All tests must pass before PR approval

```bash
# Run tests
npm run test:unit
npm run test:e2e
npm run test:coverage
```

## Review Process

1. Automated checks run on PR (linting, tests, build)
2. Code review by maintainer
3. Address feedback
4. Approval and merge

## Questions?

Feel free to open an issue with the `question` label.

Thank you for contributing! 🎉
