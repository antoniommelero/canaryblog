# Article Management Specification
- **Type**: feat
- **Status**: Released
- **Issue**: feat-article-management
- **Related PRD**: FR1 - Article Management with Categories and Tags

## Problem Description

Content creators need a system to organize and manage their blog articles with meaningful categorization and tagging. Articles must support mandatory category classification and optional tags to enable better discoverability, organization, and filtering. Platform administrators need to enforce configurable limits on article content length and tag counts to maintain content quality and system performance.

### User Stories

- As a **content creator**, I want to **create articles with a category and optional tags** so that **my articles are properly organized and discoverable**.
- As a **platform administrator**, I want to **configure maximum article length and tag limits** so that **the platform maintains consistent quality standards**.
- As a **content creator**, I want to **retrieve articles filtered by category and tags** so that **I can manage and review my published content**.

## Solution Overview

### User/App Interface

**REST API Endpoints:**

- `POST /api/articles` - Create a new article (draft state)
- `GET /api/articles` - List articles with optional filters (category, tags, status, author)
- `GET /api/articles/:id` - Retrieve a specific article
- `PUT /api/articles/:id` - Update article metadata (category, tags, content)
- `GET /api/config/limits` - Retrieve platform-wide content limits

**Request/Response Examples:**

```
POST /api/articles
{
  "title": "Getting Started with Node.js",
  "content": "...",
  "category": "technology",
  "tags": ["nodejs", "javascript", "backend"],
  "authorEmail": "author@example.com"
}

Response: 201 Created
{
  "id": "article-001",
  "title": "Getting Started with Node.js",
  "category": "technology",
  "tags": ["nodejs", "javascript", "backend"],
  "slug": "2026-03-06-getting-started-nodejs",
  "status": "draft",
  "state": "draft",
  "createdAt": "2026-03-06T10:30:00Z"
}
```

### Model and Logic

**Article Entity:**
- `id`: Unique identifier (UUID or sequential)
- `title`: String (required, max length configurable)
- `content`: String (required, max length configurable)
- `category`: String (required, enum or free text)
- `tags`: Array of strings (optional, max count configurable)
- `authorEmail`: String (required, email format)
- `slug`: String (unique, auto-generated)
- `status`: Enum (draft, pending, published, rejected)
- `createdAt`: ISO timestamp
- `updatedAt`: ISO timestamp

**Business Logic Rules:**
- Article content length SHALL NOT exceed platform-configured maximum.
- Number of tags SHALL NOT exceed platform-configured maximum.
- Tags must be non-empty strings with no special characters (alphanumeric and hyphens only).
- Category is mandatory; can be restricted to a predefined list or allow free text.
- Each article can be in one category only.
- All articles start in "draft" status upon creation.

**Platform Configuration (Settings):**
- `maxArticleLength`: Maximum characters per article (default 50,000)
- `maxTagsPerArticle`: Maximum tags per article (default 10)
- `allowedCategories`: Optional list of valid categories (if needed)
- `minContentSecurityScore`: Minimum safety score for publication (used in workflow)

### Persistence

**In-Memory Storage Structure:**
```
articles: {
  [id]: {
    id, title, content, category, tags, authorEmail, 
    slug, status, createdAt, updatedAt
  }
}

config: {
  maxArticleLength: number,
  maxTagsPerArticle: number,
  minContentSecurityScore: number,
  allowedCategories: string[] (optional)
}

slugIndex: Set<string> // Track used slugs for uniqueness
```

**Retrieval Query Support:**
- Filter by `category`
- Filter by `tags` (articles containing any of the specified tags)
- Filter by `authorEmail`
- Filter by `status`
- Pagination support (limit, offset)

## Acceptance Criteria

- [ ] WHEN a valid article creation request is sent, THE system SHALL create an article with status "draft" and return HTTP 201 with the article object.

- [ ] WHEN an article has content exceeding `maxArticleLength`, THE system SHALL reject the request with HTTP 400 and error message indicating the limit.

- [ ] WHEN an article has more tags than `maxTagsPerArticle`, THE system SHALL reject the request with HTTP 400 and error message indicating the tag limit.

- [ ] WHEN an article is created, THE system SHALL auto-generate a unique slug combining the current date (YYYYMMDD) and a URL-friendly version of the title.

- [ ] WHEN retrieving articles WITH filter parameters (category, tags, authorEmail, status), THE system SHALL return only articles matching all provided filters.

- [ ] WHEN a PUT request updates an article's category or tags, THE system SHALL validate the new values against configured limits and reject invalid updates with HTTP 400.

- [ ] THE system SHALL provide a GET endpoint returning the current platform configuration limits (maxArticleLength, maxTagsPerArticle).

- [ ] WHILE an article is in "draft" status, THE system SHALL allow full updates to title, content, category, and tags without triggering content analysis.

- [ ] WHEN an article with a duplicate slug is detected, THE system SHALL append a numeric suffix to ensure uniqueness.
