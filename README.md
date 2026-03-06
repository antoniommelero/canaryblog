# AutoBlog

A backend API for managed blog article publication with automated content moderation, enabling individual bloggers to publish articles safely with security-based approval workflows.

## Overview

AutoBlog solves the challenge of content safety and quality control for individual bloggers by automating the content moderation process through security scoring. Instead of manual reviews, articles are analyzed for toxicity and safety before publication, allowing creators to maintain a safe, quality blog with minimal friction.

### Key Features

- **Article Management**: Create, update, and manage blog articles with categories and tags
- **Automated Content Security**: External service integration for toxicity and safety analysis
- **Approval Workflow**: Articles follow a strict lifecycle from draft to published/rejected
- **Author Management**: Track authors with configurable submission limits
- **RESTful API**: Clean REST endpoints with proper HTTP status codes and error handling

## Quick Start

### Prerequisites

- Node.js 22+
- npm or yarn

### Installation

```bash
npm install
```

### Development

```bash
# Start development server
npm run dev

# Run tests
npm run test

# Run E2E tests
npm run test:e2e

# Build for production
npm run build
```

### API Usage

#### Create Article
```bash
curl -X POST http://localhost:3000/api/articles \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My Blog Post",
    "content": "This is the content...",
    "category": "Technology",
    "tags": ["javascript", "web"],
    "authorEmail": "author@example.com"
  }'
```

#### Submit for Review
```bash
curl -X POST http://localhost:3000/api/articles/{id}/submit
```

Articles are automatically analyzed for content safety and approved/rejected based on security scores.

## Architecture

### Tech Stack

- **Language**: TypeScript 5.6
- **Framework**: Express 4.21
- **Runtime**: Node.js 22
- **Database**: In-memory storage (initial phase)
- **Testing**: Vitest (unit), Playwright (E2E)

### Design Patterns

- **Layered Architecture**: Routes → Services → Models → Storage
- **Repository Pattern**: Data access abstraction
- **Dependency Injection**: Service composition
- **External Service Integration**: Pluggable security analysis with mock/real implementations

### Security Features

- **Content Analysis**: Automated toxicity detection using configurable security services
- **Input Validation**: Comprehensive validation at route level
- **Error Handling**: Consistent error responses with proper HTTP status codes
- **Rate Limiting**: Configurable daily submission limits per author

## Configuration

Platform settings are configurable via the config system:

- `maxArticleLength`: Maximum characters per article
- `maxTagsPerArticle`: Maximum tags per article
- `maxDailySubmissions`: Daily submission limit per author
- `minContentSecurityScore`: Minimum security score for auto-approval

## Development

### Project Structure

```
src/
├── routes/          # HTTP route handlers
├── services/        # Business logic services
├── db/             # Data storage layer
├── models/         # TypeScript interfaces
└── utils/          # Utility functions

tests/
├── unit/           # Unit tests
└── e2e/            # End-to-end tests
```

### Adding New Features

1. Create specification in `.agents/specs/`
2. Implement following layered architecture
3. Add comprehensive tests
4. Update documentation

## API Reference

### Articles

- `POST /api/articles` - Create article
- `GET /api/articles` - List articles with filters
- `GET /api/articles/:id` - Get specific article
- `PUT /api/articles/:id` - Update article
- `POST /api/articles/:id/submit` - Submit for review

### Configuration

- `GET /api/config/limits` - Get platform limits

## Contributing

1. Follow the specification-driven development process
2. Maintain test coverage above 90%
3. Use conventional commits
4. Update documentation for API changes

## License

This project is part of a development course and is for educational purposes.