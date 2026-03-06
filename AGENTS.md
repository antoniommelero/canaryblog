# Agents Instructions

## Product Overview
- AutoBlog is a backend API for managed blog article publication with automated content moderation.
- Enables individual bloggers to publish articles safely with security-based approval workflows.
- Key features: article management with categories/tags, automated content security analysis, approval workflow, author management with anti-spam protection.

## Technical Implementation

### Tech Stack
- **Language**: TypeScript 5.6
- **Framework**: Express 4.21
- **Runtime**: Node.js 22
- **Database**: In-memory storage (initial phase)
- **Security**: Input validation, content security analysis
- **Testing**: Vitest (unit), Playwright (e2e)

### Development workflow

```bash
# Set up the project
npm install

# Build/Compile the project
npm run build

# Run the project
npm run dev

# Test the project
npm run test
```

### Folder structure
```text
.                         # Project root
├── AGENTS.md             # This file with instructions for AI agents
├── .agents/              # Agents related files (skills, specs, etc)
|   ├── PRD.md            # Product Requirements Document
|   ├── ADD.md            # Architectural Design Document
|   └── specs/            # Feature specifications
├── CHANGELOG.md          # Project history and changelog
├── README.md             # Human friendly project overview
├── src/                  # Source code folder
├── tests/                # Test files
└── package.json          # Project dependencies and scripts
```

## Environment
- This is a Windows environment using PowerShell terminal.
- Default git branch is `main`.
- Mind the available agent skills when performing tasks.

## Behavior Guidelines
- Code and documentation must be in English.
- Chat responses must be in the language of the user prompt.
- Sacrifice grammar for conciseness when needed to fit response limits.
- When using templates, ensure to replace {placeholders} with actual values.

### Naming Conventions

Use slugs with hyphens for any identifiers or non code file names.

Use this table to determine the prefixes :

| Spec        | GitHub Label  | Git Branch    | Commit  |
|-------------|---------------|---------------|---------|
| feat-<slug> | enhancement   | feat/<slug>   | feat:   |
| bug-<slug>  | bug           | fix/<slug>    | fix:    |
| chore-<slug>| chore         | chore/<slug>  | chore:  |

### Architecture Rules
- Follow layered architecture: routes → services → models → storage
- Use TypeScript interfaces for all data models
- Implement repository pattern for data access
- Use dependency injection for services
- Validate all inputs at route level
- Return consistent error responses with proper HTTP status codes
- Keep business logic in service classes, not routes
- Use async/await for all asynchronous operations
- Follow REST conventions for API endpoints
- Implement comprehensive unit tests for all services
- Use E2E tests for critical user workflows

### Implementation Guidelines
- Start with FR1 (Article Management) as it's marked Planned
- Implement one feature at a time following the spec
- Create unit tests before implementation
- Update PRD status as features are completed
- Use conventional commits for all changes
- Ensure code follows TypeScript strict mode
- Document API endpoints with examples
- Handle edge cases in validation logic
- Implement proper error handling throughout
