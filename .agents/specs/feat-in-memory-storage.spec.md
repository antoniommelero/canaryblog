# In-Memory Data Storage Specification
- **Type**: feat
- **Status**: Draft
- **Issue**: feat-in-memory-storage
- **Related PRD**: TR2 - In-Memory Data Storage

## Problem Description

The AutoBlog platform needs a simple, fast data storage solution for the initial development phase that doesn't require external database setup. The storage must support efficient querying of articles by multiple criteria while maintaining data integrity and providing a foundation for future database migration.

### User Stories

- As a **developer**, I want to **store data in memory** so that **I can develop without database setup complexity**.
- As a **system**, I want to **query articles efficiently** so that **API responses are fast**.
- As a **platform administrator**, I want to **ensure data integrity** so that **business rules are maintained**.

## Solution Overview

### User/App Interface

**No direct user interface** - This is an internal storage layer accessed through service classes.

### Model and Logic

**Data Structures:**

```typescript
// Articles storage
interface ArticleStore {
  [id: string]: Article;
}

// Authors storage  
interface AuthorStore {
  [email: string]: Author;
}

// Configuration storage
interface ConfigStore {
  maxArticleLength: number;
  maxTagsPerArticle: number;
  minContentSecurityScore: number;
  maxDailySubmissions: number;
}

// Indexes for efficient querying
interface ArticleIndexes {
  byCategory: Map<string, Set<string>>; // category -> article IDs
  byAuthor: Map<string, Set<string>>;   // authorEmail -> article IDs
  byStatus: Map<string, Set<string>>;   // status -> article IDs
  byTag: Map<string, Set<string>>;      // tag -> article IDs
  slugs: Set<string>;                   // unique slugs
}

// Daily submission tracking
interface DailySubmissions {
  [date: string]: { // YYYY-MM-DD
    [email: string]: number; // email -> count
  };
}
```

**Core Operations:**
- CRUD operations for articles and authors
- Efficient querying with indexes
- Slug uniqueness validation
- Daily submission limits tracking
- Configuration management

**Query Capabilities:**
- Filter by single/multiple categories
- Filter by author email
- Filter by status (draft, pending, published, rejected)
- Filter by tags (articles containing any specified tag)
- Sort by creation date
- Pagination support

### Persistence

**In-Memory Implementation:**
- Data stored in JavaScript Maps and Sets
- Indexes maintained automatically on data changes
- No persistence across restarts (acceptable for initial phase)
- Thread-safe operations (single-threaded Node.js)

**Migration Path:**
- Interface-based design allows easy replacement with database
- Repository pattern abstracts storage operations
- Indexes can be replaced with database indexes

## Acceptance Criteria

- [ ] THE system SHALL store articles in memory with unique IDs and maintain all required fields.

- [ ] THE system SHALL maintain indexes for efficient querying by category, author, status, and tags.

- [ ] WHEN querying articles with filters, THE system SHALL use indexes to return results quickly.

- [ ] THE system SHALL enforce slug uniqueness across all articles.

- [ ] WHEN storing daily submission counts, THE system SHALL track per-author limits with date-based keys.

- [ ] THE system SHALL provide atomic operations for data consistency during concurrent requests.

- [ ] WHEN retrieving articles, THE system SHALL support sorting by creation date and pagination.

- [ ] THE system SHALL store and retrieve platform configuration settings in memory.

- [ ] WHEN the application restarts, THE system SHALL start with empty storage (no persistence required).
