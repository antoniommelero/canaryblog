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
}