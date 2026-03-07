# Article Lifecycle and Approval Workflow Specification

- **Type**: feat
- **Status**: Released
- **Issue**: feat-article-lifecycle
- **Related PRD**: FR2 - Article Lifecycle and Approval Workflow

## Problem Description

Articles currently exist only in a draft state. Authors need a way to submit content for review and automatically control publication based on safety analysis. Without a defined lifecycle and approval workflow, there is no mechanism to prevent unsafe material from being published or to track the moderation status of a submission.

### User Stories

- As an **author**, I want to **submit a draft for review** so that **my article can be evaluated for safety before going live**.
- As an **author**, I want to **see the current status of my article (draft, pending, published, rejected)** so that **I understand where in the process it is**.
- As a **platform**, I want to **automatically analyse content when an article is submitted** and **transition it to pending state until the result arrives**.
- As a **platform**, I want to **publish safe content and reject unsafe content based on a configurable score threshold**.

## Solution Overview

### User/App Interface

**REST API Endpoints:**

- `PUT /api/articles/:id/submit` - Submit a draft article for moderation
- `GET /api/articles/:id/status` - Retrieve the moderation status of an article
- (Reuses existing article CRUD endpoints from FR1 for creating and editing drafts)

**Request/Response Examples:**

```
PUT /api/articles/abc123/submit
Response: 200 OK
{
  "id": "abc123",
  "status": "pending",
  "submittedAt": "2026-03-07T12:00:00Z"
}
```

```
GET /api/articles/abc123/status
Response: 200 OK
{
  "id": "abc123",
  "status": "rejected",
  "score": 0.42,
  "reason": "below threshold",
  "scannedAt": "2026-03-07T12:01:15Z"
}
```

### Model and Logic

**Extended Article Entity:**

- `status`: Enum (`draft`, `pending`, `published`, `rejected`)
- `submittedAt`: ISO timestamp when author submitted for review
- `score`: Number (result from content security analysis)
- `reviewedAt`: ISO timestamp when score was returned
- `rejectionReason`: Optional string explaining why rejected

**Workflow Rules:**

- Only articles with status `draft` can be submitted.
- Submitting an article triggers:
  1. validate existing fields (title, content, category, tags)
  2. change status to `pending` and record `submittedAt`
  3. asynchronously send content to security service
- When analysis result is returned:
  - If `score >= config.minContentSecurityScore`, change status to `published` and set `reviewedAt`.
  - Otherwise, change status to `rejected`, set `reviewedAt`, record `score` and `rejectionReason`.
- Published articles remain immutable except for state transition (no further edits), unless a future feature allows reversion.
- Rejected articles may be edited and resubmitted; resetting status back to `draft` upon edit.

### Persistence Considerations

Update in-memory storage structure from FR1:

```
articles: {
  [id]: {
    ... existing fields,
    status, submittedAt?, score?, reviewedAt?, rejectionReason?
  }
}
```

Add ability to query articles by `status` and `authorEmail` to support inbox-like views of pending items.

### Integration with Security Service

Leverage pattern from TR3. The `ArticleService` (or similar) will call `SecurityService.analyze(content)` when an article moves to pending. The service should return a promise that resolves with a score; the controller or service layer then handles the state transition.

### Configuration

`minContentSecurityScore` defined in global config (already present in FR1 as platform configuration) is used here to decide publication vs rejection.

## Acceptance Criteria

- [ ] GIVEN an article exists in `draft` status WHEN `PUT /api/articles/:id/submit` is called WITH valid data THEN the article status SHALL transition to `pending`, the `submittedAt` timestamp SHALL be recorded, and the API SHALL respond 200 with the updated article.

- [ ] WHEN an article is submitted and the security service returns a score >= `minContentSecurityScore`, THEN the status SHALL become `published`, `reviewedAt` SHALL be set, and the score SHALL be stored. The change SHALL occur automatically without additional API calls.

- [ ] WHEN an article is submitted and the security service returns a score < `minContentSecurityScore`, THEN the status SHALL become `rejected`, `reviewedAt` and `score` SHALL be set, and `rejectionReason` SHALL indicate "score below threshold".

- [ ] WHEN retrieving the `/status` endpoint for any article, the response SHALL include current status plus score, review timestamps, and rejection reason if applicable.

- [ ] WHEN an article is in `pending`, attempts to edit title/content/category/tags SHALL be rejected with HTTP 400 and message explaining that pending articles cannot be modified.

- [ ] WHEN a rejected article is edited via existing `PUT /api/articles/:id`, the system SHALL reset its status to `draft` and clear previous score/rejection info.

- [ ] Articles with status `published` SHALL not be editable (returns 400 on update attempts).

- [ ] The service SHALL call the security analysis asynchronously using the mock implementation from TR3, and unit tests SHALL simulate both approval and rejection scenarios.

- [ ] The API SHALL allow filtering articles by `status` when using `GET /api/articles`.

- [ ] E2E tests SHALL cover the full lifecycle: create draft → submit → auto-publish or reject → (if rejected) edit & resubmit → publish.

---

_Note: This specification builds on the structure introduced in FR1; implementers should reuse existing models, controllers, and storage patterns wherever possible._
