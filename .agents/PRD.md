# AutoBlog Product Requirements Document

AutoBlog is a backend API for managed blog article publication with automated content moderation, enabling individual bloggers to publish articles safely with security-based approval workflows.

## Vision and Scope

AutoBlog solves the challenge of content safety and quality control for individual bloggers by automating the content moderation process through security scoring. Instead of manual reviews, articles are analyzed for toxicity and safety before publication, allowing creators to maintain a safe, quality blog with minimal friction.

**Target Users:** Individual bloggers and content creators who want to publish articles with confidence that content meets safety standards.

**Scope:** The platform manages the complete article lifecycle from draft creation to publication, including:
- Article management with categories and tags
- Automated security/toxicity content analysis
- Approval workflow with moderation states
- Author management with anti-spam protection
- Article metadata and slug generation

**Out of Scope (Initial Release):**
- User authentication/authorization
- SEO optimization tools
- Analytics and metrics tracking
- Multi-language support
- Scheduled publishing
- Reader comments system

## Functional Requirements

### FR1: Article Management with Categories and Tags
Articles are created with mandatory category classification and optional tags for better organization. Each article has configurable character limits and tag limits enforced platform-wide. Articles include descriptive metadata (title, content, author) used to generate URL-friendly slugs combining publication date and title.
- **Status**: Released
- **Spec**: [feat-article-management.spec.md](.agents/specs/feat-article-management.spec.md)

### FR2: Article Lifecycle and Approval Workflow
Articles follow a strict state cycle: Draft → Pending → Published/Rejected. Authors submit drafts for review, which automatically triggers content analysis. Articles move to Pending state awaiting moderation results, then transition to Published if approved or Rejected if content safety score is insufficient.
- **Status**: Released
- **Spec**: [feat-article-lifecycle.spec.md](.agents/specs/feat-article-lifecycle.spec.md)

### FR3: Automated Content Security Analysis
When articles are submitted for review, they are sent to an external security analysis service (mock implementation) that returns a toxicity/safety score. The score must meet or exceed a configurable minimum threshold required for publication, enabling automated rejection of unsafe content.
- **Status**: Released
- **Spec**: [feat-content-security-analysis.spec.md](.agents/specs/feat-content-security-analysis.spec.md)

### FR4: Author Management and Anti-Spam Protection
Authors are identified by email address and include name and alias properties. Each author can submit multiple articles but is limited by a configurable daily submission threshold to prevent spam and abuse. The system tracks daily submission counts per author.
- **Status**: NotStarted

### FR5: Unique Article Slug Generation
Articles require unique, URL-friendly identifiers (slugs) automatically generated from publication date and article title to support clean, SEO-friendly URLs and prevent ID collisions.
- **Status**: NotStarted

### FR6: Configurable Platform Policies
Platform administrators can configure:
- Maximum character limit per article
- Maximum number of tags per article
- Minimum content security score threshold
- Maximum daily article submissions per author
These settings apply globally across all articles and authors.
- **Status**: NotStarted

## Technical Requirements

### TR1: RESTful API Architecture
Implement a clean REST API with standard HTTP methods (POST, GET, PUT) for article and author management. The API should support filtering, pagination, and proper HTTP status codes with meaningful error responses.
- **Status**: Coded
- **Spec**: [feat-rest-api-architecture.spec.md](.agents/specs/feat-rest-api-architecture.spec.md)

### TR2: In-Memory Data Storage
Use in-memory data structures for persistence during the initial phase (no database required). Data should be properly structured to support efficient queries for articles by author, category, status, and date.
- **Status**: Coded
- **Spec**: [feat-in-memory-storage.spec.md](.agents/specs/feat-in-memory-storage.spec.md)

### TR3: External Service Integration Pattern
Design a mockable integration pattern for the content security analysis service that allows easy substitution between mock implementation and real service without code changes.
- **Status**: Released
- **Spec**: [feat-external-service-integration.spec.md](.agents/specs/feat-external-service-integration.spec.md)

### TR4: Input Validation and Error Handling
Implement comprehensive input validation for:
- Email format for authors
- Article content length and tag count limits
- Duplicate slug prevention
- Character requirements for slugs and identifiers
Provide clear, actionable error messages for all validation failures.
- **Status**: Coded
- **Spec**: [feat-input-validation-error-handling.spec.md](.agents/specs/feat-input-validation-error-handling.spec.md)
