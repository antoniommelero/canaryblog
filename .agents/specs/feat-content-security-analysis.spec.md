# Automated Content Security Analysis Specification
- **Type**: feat
- **Status**: Released
- **Issue**: feat-content-security-analysis
- **Related PRD**: FR3 - Automated Content Security Analysis

## Problem Description

Articles submitted for review need automated analysis to detect toxic or unsafe content before publication. Without reliable content security analysis, the platform cannot automatically approve or reject articles based on safety standards, leaving moderation entirely manual or non-existent.

### User Stories

- As a **platform administrator**, I want to **configure the minimum safety score threshold** so that **unsafe content is automatically rejected**.
- As a **content security service**, I want to **receive article content and return a safety score** so that **the platform can make automated moderation decisions**.
- As an **author**, I want to **see the safety score and reason for rejection** so that **I understand why my article was not published**.

## Solution Overview

### User/App Interface

**REST API Endpoints:**

- `GET /api/config/security` - Retrieve current security analysis configuration
- `PUT /api/config/security` - Update security analysis settings (admin)
- (Reuses existing submission workflow from FR2)

**Request/Response Examples:**

```
GET /api/config/security
Response: 200 OK
{
  "minContentSecurityScore": 0.7,
  "analysisTimeoutMs": 30000,
  "enabled": true
}
```

### Model and Logic

**Security Analysis Configuration:**
- `minContentSecurityScore`: Minimum score for approval (0.0-1.0)
- `analysisTimeoutMs`: Timeout for analysis requests
- `enabled`: Whether analysis is enabled

**Analysis Result:**
- `score`: Safety score (0.0 = unsafe, 1.0 = safe)
- `isSafe`: Boolean based on threshold
- `analysisTimeMs`: Time taken for analysis
- `error`: Optional error message if analysis failed

**Business Logic Rules:**
- Analysis is triggered automatically on article submission (FR2)
- If analysis fails, article remains pending for manual review
- Score below threshold results in automatic rejection
- Score at or above threshold results in automatic approval
- Analysis results are stored with the article for transparency

### Integration with External Service

Leverage TR3 pattern with enhanced error handling:
- Timeout handling for slow analysis services
- Retry logic for transient failures
- Fallback to manual review on analysis failure
- Structured error responses for different failure modes

### Configuration

Security settings are part of global platform config, accessible via dedicated endpoints for admin management.

## Acceptance Criteria

- [ ] WHEN an article is submitted, THE system SHALL send content to security service with timeout handling.
- [ ] WHEN analysis succeeds and score >= threshold, THE article SHALL be automatically approved with score stored.
- [ ] WHEN analysis succeeds and score < threshold, THE article SHALL be automatically rejected with score and reason stored.
- [ ] WHEN analysis fails (timeout/error), THE article SHALL remain pending for manual review, with error logged.
- [ ] WHEN getting article status, THE response SHALL include analysis score and timestamps if available.
- [ ] THE system SHALL provide endpoints to view and update security configuration (min score, timeout, enabled).
- [ ] Unit tests SHALL mock security service responses for approval, rejection, and failure scenarios.
- [ ] E2E tests SHALL verify automatic approval/rejection based on mock scores.
- [ ] Configuration changes SHALL be validated (score range 0.0-1.0, positive timeout).

---

*Note: This specification builds on FR2's submission workflow and TR3's service integration pattern.*
