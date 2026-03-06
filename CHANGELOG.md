# Changelog

## [1.6.0] - 2026-03-06
### Added
- **TR3: External Service Integration Pattern** - Pluggable content security analysis
  - MockContentSecurityService for development and testing
  - SecurityServiceWrapper with timeout, retry, and fallback logic
  - RealContentSecurityService placeholder for production API integration
  - Automatic content analysis during article submission
  - Configurable security score thresholds for auto-approval/rejection
- Enhanced error handling and input validation across security services
- Comprehensive E2E test coverage for security analysis workflow
- Common utilities module for shared functionality

### Changed
- Improved ArticleService with async content analysis integration
- Enhanced logging consistency and structured error responses
- Refactored security service configuration for better maintainability

### Technical
- Added service layer abstractions for external API integration
- Implemented circuit breaker pattern foundations
- Extracted hardcoded values to configuration constants
- Improved TypeScript strict mode compliance

## [1.5.0] - 2024-10-27
### Added
- Initial project setup with Express 4.21 and TypeScript 5.6.
- In-memory database implementation.
- E2E testing with Playwright 1.58.
- Unit testing with Vitest 4.0.
