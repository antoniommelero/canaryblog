import { ContentSecurityService, SecurityAnalysisResult, SecurityServiceConfig } from './types.js';
import { logger } from '../utils/logger.js';
import { sleep } from '../utils/common.js';
import { MOCK_SERVICE_CONSTANTS } from './mockConstants.js';

/**
 * Mock implementation of ContentSecurityService for development and testing
 * Returns configurable security scores without calling external services
 */
export class MockContentSecurityService implements ContentSecurityService {
  private defaultScore: number = MOCK_SERVICE_CONSTANTS.DEFAULT_SCORE; // Default safe score
  private delay: number = MOCK_SERVICE_CONSTANTS.DEFAULT_DELAY_MS; // Simulate network delay in ms
  private failureMode: boolean = false;

  constructor(private config: SecurityServiceConfig) {}

  /**
   * Analyze content and return security score
   * Can be configured for different test scenarios
   */
  async analyzeContent(content: string): Promise<SecurityAnalysisResult> {
    // Input validation
    if (!content || typeof content !== 'string') {
      throw new Error('Content must be a non-empty string');
    }

    if (content.length > 10000) { // Reasonable limit for mock service
      throw new Error('Content exceeds maximum length for analysis');
    }

    // Simulate network delay
    await sleep(this.delay);

    // Simulate service failure if enabled
    if (this.failureMode) {
      throw new Error('Mock security service failure');
    }

    // Generate score based on content analysis heuristics
    const score = this.calculateScore(content);

    return {
      score,
      isSafe: score >= MOCK_SERVICE_CONSTANTS.SAFETY_THRESHOLD, // Safety threshold
      details: {
        toxicity: 1 - score,
        categories: this.detectCategories(content),
        confidence: MOCK_SERVICE_CONSTANTS.DEFAULT_CONFIDENCE, // Mock confidence
      },
    };
  }

  /**
   * Set mock score for testing - returns this exact score
   */
  setMockScore(score: number): void {
    this.defaultScore = Math.max(0, Math.min(1, score)); // Clamp between 0 and 1
  }

  /**
   * Enable failure mode to test error handling
   */
  enableFailure(enable: boolean = true): void {
    this.failureMode = enable;
  }

  /**
   * Set simulation delay in milliseconds
   */
  setDelay(ms: number): void {
    this.delay = ms;
  }

  // Private methods
  private calculateScore(content: string): number {
    // Simple heuristic: check for prohibited words
    const lowerContent = content.toLowerCase();

    let suspiciousCount = 0;
    for (const word of MOCK_SERVICE_CONSTANTS.PROHIBITED_WORDS) {
      const regex = new RegExp(`\\b${word}\\b`, 'g');
      const matches = lowerContent.match(regex);
      if (matches) {
        suspiciousCount += matches.length;
      }
    }

    // Penalize based on suspicious words (max penalty 0.4)
    const penalty = Math.min(MOCK_SERVICE_CONSTANTS.MAX_PENALTY, suspiciousCount * MOCK_SERVICE_CONSTANTS.PENALTY_PER_WORD);
    const calculatedScore = Math.max(0, 1 - penalty);

    // Return pre-configured score if set (for testing), otherwise calculated
    return this.defaultScore !== MOCK_SERVICE_CONSTANTS.DEFAULT_SCORE ? this.defaultScore : calculatedScore;
  }

  private detectCategories(content: string): string[] {
    const categories: string[] = [];
    const lowerContent = content.toLowerCase();

    if (/\bspam\b/.test(lowerContent)) categories.push('spam');
    if (/\bhate\b/.test(lowerContent)) categories.push('hate_speech');
    if (/\bviolence\b/.test(lowerContent)) categories.push('violence');
    if (/\badult\b/.test(lowerContent)) categories.push('adult_content');
    if (/\bharassment\b/.test(lowerContent)) categories.push('harassment');

    return categories.length > 0 ? categories : ['safe'];
  }
}