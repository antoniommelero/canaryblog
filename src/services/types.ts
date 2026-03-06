/**
 * Content Security Service Types and Interfaces
 */

export interface SecurityAnalysisResult {
  score: number; // 0.0 to 1.0, higher is safer
  isSafe: boolean;
  details?: {
    toxicity: number;
    categories: string[];
    confidence: number;
  };
}

export interface ContentSecurityService {
  analyzeContent(content: string): Promise<SecurityAnalysisResult>;
}

export interface SecurityServiceConfig {
  timeout: number; // milliseconds
  retries: number;
  fallbackScore: number; // Score to use if service fails
}