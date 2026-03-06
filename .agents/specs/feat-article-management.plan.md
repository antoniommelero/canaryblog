## Implementation Plan for feat-article-management

### Step 1: Define Data Models and Interfaces
Create TypeScript interfaces and types for Article, Author, and Config entities following the layered architecture.
- [ ] Create `src/models/` directory
- [ ] Define `Article` interface with all required fields (id, title, content, category, tags, authorEmail, slug, status, timestamps)
- [ ] Define `Author` interface (email, name, alias)
- [ ] Define `Config` interface for platform settings (maxArticleLength, maxTagsPerArticle, etc.)
- [ ] Define `ArticleStatus` enum (draft, pending, published, rejected)

### Step 2: Implement Storage Layer with Indexes
Enhance the in-memory storage to support Article and Author data with efficient querying and indexing.
- [ ] Update `src/db/inMemoryStore.ts` to include separate stores for articles, authors, and config
- [ ] Implement indexing system for articles (by category, author, status, tags)
- [ ] Add slug uniqueness tracking
- [ ] Implement daily submission tracking for anti-spam
- [ ] Add query methods for filtering and pagination

### Step 3: Create Business Logic Services
Implement ArticleService with validation, slug generation, and business rules.
- [ ] Create `src/services/` directory
- [ ] Implement `ArticleService` class with methods: createArticle, getArticle, updateArticle, listArticles
- [ ] Add input validation for all article fields (content length, tag count, email format)
- [ ] Implement slug generation logic (date + title slugification)
- [ ] Add category and tag validation against platform config
- [ ] Implement author lookup and creation

### Step 4: Implement REST API Routes
Create Express routes for article management with proper HTTP methods and error handling.
- [ ] Create `src/routes/` directory
- [ ] Implement article routes: POST /api/articles, GET /api/articles, GET /api/articles/:id, PUT /api/articles/:id
- [ ] Add query parameter handling for filtering (category, tags, author, status)
- [ ] Implement pagination (page, limit) with response metadata
- [ ] Add proper HTTP status codes and JSON responses
- [ ] Integrate with ArticleService for business logic

### Step 5: Add Platform Configuration Management
Implement configurable platform policies with validation.
- [ ] Create `ConfigService` for managing platform settings
- [ ] Add routes for config: GET /api/config, PUT /api/config (admin)
- [ ] Implement config validation (positive integers, score ranges)
- [ ] Integrate config checks in ArticleService validations
- [ ] Add default config values

### Step 6: Implement Comprehensive Validation and Error Handling
Add input validation middleware and structured error responses.
- [ ] Create validation middleware for request bodies
- [ ] Implement error response formatting (code, message, details)
- [ ] Add validation for all API endpoints
- [ ] Handle business logic errors (duplicate slugs, limits exceeded)
- [ ] Add proper error logging

### Step 7: Write Unit Tests
Create comprehensive unit tests for services and utilities.
- [ ] Create unit tests for ArticleService methods
- [ ] Test validation logic and error cases
- [ ] Test slug generation and uniqueness
- [ ] Test storage operations and indexing
- [ ] Test config management

### Step 8: Write End-to-End Tests
Implement E2E tests for critical user workflows using Playwright.
- [ ] Test article creation with validation
- [ ] Test article listing with filters and pagination
- [ ] Test article updates and error scenarios
- [ ] Test config management
- [ ] Verify API responses match specifications

### Step 9: Update Documentation and Status
Finalize implementation and update project status.
- [ ] Update PRD status: FR1 → Implemented
- [ ] Update spec status: Draft → Verified
- [ ] Add API documentation comments
- [ ] Commit all changes with conventional commit message