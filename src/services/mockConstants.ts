/**
 * Constants for MockContentSecurityService
 */

export const MOCK_SERVICE_CONSTANTS = {
  // Default simulation settings
  DEFAULT_DELAY_MS: 100,
  DEFAULT_SCORE: 0.8,

  // Scoring parameters
  MAX_PENALTY: 0.4,
  PENALTY_PER_WORD: 0.1,
  SAFETY_THRESHOLD: 0.7,

  // Prohibited words for content analysis
  PROHIBITED_WORDS: ['spam', 'abuse', 'hate', 'violence', 'explicit'],

  // Category detection words
  CATEGORY_WORDS: {
    spam: 'spam',
    hate_speech: 'hate',
    violence: 'violence',
    adult_content: 'adult',
    harassment: 'harassment',
  },

  // Mock confidence and other defaults
  DEFAULT_CONFIDENCE: 0.95,
} as const;