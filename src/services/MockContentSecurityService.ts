import { ContentSecurityService, SecurityAnalysisResult, SecurityServiceConfig } from './types.js';
import { logger } from '../utils/logger.js';

/**
 * Mock implementation of ContentSecurityService for development and testing
 * Returns configurable security scores without calling external services
 */
export class MockContentSecurityService implements ContentSecurityService {
  private defaultScore: number = 0.8; // Default safe score
  private delay: number = 100; // Simulate network delay in ms
  private failureMode: boolean = false;

  constructor(private config: SecurityServiceConfig) {}

  /**
   * Analyze content and return security score
   * Can be configured for different test scenarios
   */
  async analyzeContent(content: string): Promise<SecurityAnalysisResult> {
    // Simulate network delay
    await this.sleep(this.delay);

    // Simulate service failure if enabled
    if (this.failureMode) {
      throw new Error('Mock security service failure');
    }

    // Generate score based on content analysis heuristics
    const score = this.calculateScore(content);

    return {
      score,
      isSafe: score >= 0.7, // Safety threshold
      details: {
        toxicity: 1 - score,
        categories: this.detectCategories(content),
        confidence: 0.95, // Mock confidence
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
    const prohibitedWords = ['spam', 'abuse', 'hate', 'violence', 'explicit'];
    const lowerContent = content.toLowerCase();

    let suspiciousCount = 0;
    for (const word of prohibitedWords) {
      const regex = new RegExp(`\\b${word}\\b`, 'g');
      const matches = content.match(regex);
      if (matches) {
        suspiciousCount += matches.length;
      }
    }

    // Penalize based on suspicious words (max penalty 0.4)
    const penalty = Math.min(0.4, suspiciousCount * 0.1);
    const calculatedScore = Math.max(0, 1 - penalty);

    // Return pre-configured score if set, otherwise calculated
    if (this.defaultScore !== 0.8) {
      return this.defaultScore;
    }

    return calculatedScore;
  }

  private detectCategories(content: string): string[] {
    const categories: string[] = [];
    const lowerContent = content.toLowerCase();

    if (lowerContent.includes('spam')) categories.push('spam');
    if (lowerContent.includes('hate')) categories.push('hate_speech');
    if (lowerContent.includes('violence')) categories.push('violence');
    if (lowerContent.includes('adult')) categories.push('adult_content');
    if (lowerContent.includes('harassment')) categories.push('harassment');

    return categories.length > 0 ? categories : ['safe'];
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}