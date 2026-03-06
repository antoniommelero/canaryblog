import { ContentSecurityService, SecurityAnalysisResult, SecurityServiceConfig } from './types.js';
import { logger } from '../utils/logger.js';

/**
 * Wrapper around ContentSecurityService that adds:
 * - Timeout handling
 * - Retry logic
 * - Fallback behavior
 * - Error logging
 */
export class SecurityServiceWrapper implements ContentSecurityService {
  constructor(
    private service: ContentSecurityService,
    private config: SecurityServiceConfig
  ) {}

  /**
   * Analyze content with timeout, retry, and fallback handling
   */
  async analyzeContent(content: string): Promise<SecurityAnalysisResult> {
    let lastError: Error | null = null;

    // Retry loop
    for (let attempt = 1; attempt <= this.config.retries; attempt++) {
      try {
        const result = await this.callWithTimeout(
          () => this.service.analyzeContent(content),
          this.config.timeout
        );

        logger.debug(`Security analysis succeeded on attempt ${attempt}`, {
          score: result.score,
          isSafe: result.isSafe,
        });

        return result;
      } catch (error) {
        lastError = error as Error;
        logger.warn(`Security analysis attempt ${attempt} failed`, {
          error: (error as Error).message,
          attempt,
          maxRetries: this.config.retries,
        });

        // Wait before retry (exponential backoff)
        if (attempt < this.config.retries) {
          await this.sleep(Math.pow(2, attempt - 1) * 100);
        }
      }
    }

    // All retries failed - use fallback
    logger.error('Security analysis failed after all retries, using fallback', {
      error: lastError?.message,
      fallbackScore: this.config.fallbackScore,
    });

    return {
      score: this.config.fallbackScore,
      isSafe: this.config.fallbackScore >= 0.7,
      details: {
        toxicity: 1 - this.config.fallbackScore,
        categories: ['fallback'],
        confidence: 0, // Fallback has no confidence
      },
    };
  }

  /**
   * Call a function with timeout
   */
  private callWithTimeout<T>(
    fn: () => Promise<T>,
    timeoutMs: number
  ): Promise<T> {
    return Promise.race([
      fn(),
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error(`Timeout after ${timeoutMs}ms`)), timeoutMs)
      ),
    ]);
  }

  /**
   * Sleep helper
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}