# AutoBlog Architectural Design Document

AutoBlog is a backend API for managed blog article publication with automated content moderation, enabling individual bloggers to publish articles safely with security-based approval workflows.

### Table of Contents
- Stack and tooling
- Systems Architecture
- Software Architecture
- Architecture Decisions Record (ADR)

## Stack and tooling

### Technology Stack
- **Runtime**: Node.js 22
- **Framework**: Express 4.21
- **Language**: TypeScript 5.6
- **Testing**: Vitest 4.0 (unit tests), Playwright 1.58 (e2e tests)
- **Data Storage**: In-memory data structures (initial phase)
- **Build Tool**: TypeScript compiler (tsc)
- **Package Manager**: npm

### Development Tools
- **IDE**: VS Code
- **Version Control**: Git
- **Development Server**: nodemon with ts-node/esm
- **Testing Framework**: Vitest for unit tests, Playwright for e2e tests
- **CI/CD**: Not specified (can be added later)
- **Deployment**: Node.js runtime environment (Docker or serverless)

**Development Workflow:**
```bash
# Setup
npm install

# Development
npm run dev  # Runs with nodemon and ts-node

# Build
npm run build  # Compiles TypeScript to JavaScript

# Testing
npm run test:unit  # Runs Vitest unit tests
npm run test:e2e   # Runs Playwright e2e tests
npm run test       # Runs both unit and e2e tests

# Production
npm run start  # Runs compiled JavaScript
```

## Systems Architecture

AutoBlog is a monolithic backend API service that provides REST endpoints for article and author management. The system consists of:

- **API Layer**: Express.js REST API handling HTTP requests/responses
- **Business Logic Layer**: Service classes implementing article lifecycle, validation, and moderation
- **Data Layer**: In-memory storage with structured data models
- **External Integration**: Mockable content security analysis service

**System Context Diagram (C4 Level 1):**

```
[Bloggers] --> [AutoBlog API]
[AutoBlog API] --> [Content Security Service (Mock)]
[AutoBlog API] --> [In-Memory Storage]
```

**Container Diagram (C4 Level 2):**

```
[Express API Container]
├── Routes (article, author, config)
├── Services (ArticleService, AuthorService, SecurityService)
├── Models (Article, Author, Config)
└── Storage (InMemoryStore)
```

## Software Architecture

AutoBlog follows a layered architecture pattern with clear separation of concerns:

### Layered Architecture

1. **Presentation Layer (Routes)**:
   - Express route handlers
   - Request validation and response formatting
   - HTTP status code management

2. **Application Layer (Services)**:
   - Business logic implementation
   - Article lifecycle management
   - Author validation and anti-spam logic
   - Content security analysis integration

3. **Domain Layer (Models)**:
   - Data models (Article, Author, Config)
   - Business rules and validations
   - Entity relationships

4. **Infrastructure Layer (Storage)**:
   - In-memory data persistence
   - Query interfaces
   - External service integrations

### Design Patterns Used

- **Repository Pattern**: Abstracts data access for articles and authors
- **Service Layer Pattern**: Encapsulates business logic
- **Factory Pattern**: Creates service instances with dependencies
- **Strategy Pattern**: Pluggable content security analysis (mock vs real)
- **Observer Pattern**: Event-driven article state transitions

### Data Flow

1. **Article Creation**: Client → Route → Service → Validation → Storage → Response
2. **Article Submission**: Service → Security Analysis → State Update → Storage
3. **Article Retrieval**: Client → Route → Service → Query → Storage → Response

## Architecture Decisions Record (ADR)

### ADR 1: In-Memory Data Storage
- **Decision**: Use in-memory data structures for initial implementation instead of a database
- **Status**: Accepted
- **Context**: The PRD specifies no database required for initial phase. This allows faster development and testing without database setup complexity.
- **Consequences**: 
  - Pros: Simple, fast, no external dependencies
  - Cons: Data loss on restart, limited scalability, no persistence
  - Mitigation: Design interfaces to allow easy database migration later

### ADR 2: RESTful API Design
- **Decision**: Implement REST API with standard HTTP methods and JSON responses
- **Status**: Accepted
- **Context**: TR1 requires RESTful architecture with filtering and pagination support.
- **Consequences**: 
  - Pros: Standard, familiar to developers, good tooling support
  - Cons: May require HATEOAS for complex workflows
  - Mitigation: Include pagination and filtering in initial implementation

### ADR 3: TypeScript for Type Safety
- **Decision**: Use TypeScript instead of plain JavaScript
- **Status**: Accepted
- **Context**: Project uses TypeScript compiler and types. Provides compile-time type checking.
- **Consequences**: 
  - Pros: Better code quality, IDE support, reduced runtime errors
  - Cons: Learning curve, compilation step
  - Mitigation: Use strict TypeScript configuration

### ADR 4: Mockable External Service Integration
- **Decision**: Design content security service with interface-based abstraction
- **Status**: Accepted
- **Context**: TR3 requires easy substitution between mock and real service implementations.
- **Consequences**: 
  - Pros: Enables testing, allows gradual rollout of real service
  - Cons: Additional abstraction layer complexity
  - Mitigation: Use dependency injection pattern

### ADR 5: Layered Architecture with Services
- **Decision**: Separate business logic into service classes
- **Status**: Accepted
- **Context**: Complex business rules for article lifecycle, validation, and moderation require organized code structure.
- **Consequences**: 
  - Pros: Testable business logic, clear separation of concerns
  - Cons: More files and classes
  - Mitigation: Keep services focused on single responsibilities
