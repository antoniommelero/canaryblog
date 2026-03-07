export type ArticleStatus = 'draft' | 'pending' | 'published' | 'rejected';

export interface Article {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  authorEmail: string;
  slug: string;
  status: ArticleStatus;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
  submittedAt?: string; // ISO timestamp when submitted for review
  score?: number; // content security score
  reviewedAt?: string; // ISO timestamp when reviewed
  rejectionReason?: string; // reason for rejection
}

export interface Author {
  email: string;
  name: string;
  alias?: string;
}

export interface PlatformConfig {
  maxArticleLength: number;
  maxTagsPerArticle: number;
  minContentSecurityScore: number;
  maxDailySubmissions: number;
  allowedCategories?: string[]; // optional restriction
  analysisTimeoutMs: number; // timeout for security analysis
  securityAnalysisEnabled: boolean; // whether to enable automatic analysis
}