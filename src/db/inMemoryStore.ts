import { Article, Author, PlatformConfig } from '../models/types.js';

interface ArticleIndexes {
  byCategory: Map<string, Set<string>>; // category -> article IDs
  byAuthor: Map<string, Set<string>>;   // authorEmail -> article IDs
  byStatus: Map<string, Set<string>>;   // status -> article IDs
  byTag: Map<string, Set<string>>;      // tag -> article IDs
}

interface DailySubmissions {
  [date: string]: { // YYYY-MM-DD
    [email: string]: number; // email -> count
  };
}

class InMemoryStore {
  private articles = new Map<string, Article>();
  private authors = new Map<string, Author>();
  private config: PlatformConfig;
  private indexes: ArticleIndexes;
  private slugs = new Set<string>();
  private dailySubmissions: DailySubmissions = {};

  constructor() {
    this.config = {
      maxArticleLength: 50000,
      maxTagsPerArticle: 10,
      minContentSecurityScore: 0.7,
      maxDailySubmissions: 5,
      analysisTimeoutMs: 30000,
      securityAnalysisEnabled: true,
    };

    this.indexes = {
      byCategory: new Map(),
      byAuthor: new Map(),
      byStatus: new Map(),
      byTag: new Map(),
    };
  }

  // Article operations
  saveArticle(article: Article): void {
    const isNew = !this.articles.has(article.id);
    this.articles.set(article.id, article);

    if (isNew) {
      this.addToIndexes(article);
      this.slugs.add(article.slug);
    } else {
      // Update indexes if fields changed
      this.updateIndexes(article);
    }
  }

  getArticle(id: string): Article | undefined {
    return this.articles.get(id);
  }

  getAllArticles(): Article[] {
    return Array.from(this.articles.values());
  }

  deleteArticle(id: string): boolean {
    const article = this.articles.get(id);
    if (!article) return false;

    this.articles.delete(id);
    this.removeFromIndexes(article);
    this.slugs.delete(article.slug);
    return true;
  }

  // Author operations
  saveAuthor(author: Author): void {
    this.authors.set(author.email, author);
  }

  getAuthor(email: string): Author | undefined {
    return this.authors.get(email);
  }

  // Config operations
  getConfig(): PlatformConfig {
    return { ...this.config };
  }

  updateConfig(newConfig: Partial<PlatformConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  // Slug operations
  isSlugUnique(slug: string): boolean {
    return !this.slugs.has(slug);
  }

  // Daily submissions
  getDailySubmissions(email: string, date: string): number {
    return this.dailySubmissions[date]?.[email] || 0;
  }

  incrementDailySubmissions(email: string, date: string): void {
    if (!this.dailySubmissions[date]) {
      this.dailySubmissions[date] = {};
    }
    this.dailySubmissions[date][email] = (this.dailySubmissions[date][email] || 0) + 1;
  }

  // Query methods
  queryArticles(filters: {
    category?: string;
    authorEmail?: string;
    status?: string;
    tags?: string[];
  }): Article[] {
    let articleIds = new Set(this.articles.keys());

    if (filters.category) {
      articleIds = this.intersectSets(articleIds, this.indexes.byCategory.get(filters.category) || new Set());
    }

    if (filters.authorEmail) {
      articleIds = this.intersectSets(articleIds, this.indexes.byAuthor.get(filters.authorEmail) || new Set());
    }

    if (filters.status) {
      articleIds = this.intersectSets(articleIds, this.indexes.byStatus.get(filters.status) || new Set());
    }

    if (filters.tags && filters.tags.length > 0) {
      const tagSets = filters.tags.map(tag => this.indexes.byTag.get(tag) || new Set<string>());
      const tagIntersection = tagSets.reduce((acc: Set<string>, set) => this.intersectSets(acc, set as Set<string>), new Set(this.articles.keys()));
      articleIds = this.intersectSets(articleIds, tagIntersection);
    }

    return Array.from(articleIds).map(id => this.articles.get(id)!).filter(Boolean);
  }

  // Index management
  private addToIndexes(article: Article): void {
    this.addToIndex(this.indexes.byCategory, article.category, article.id);
    this.addToIndex(this.indexes.byAuthor, article.authorEmail, article.id);
    this.addToIndex(this.indexes.byStatus, article.status, article.id);
    article.tags.forEach(tag => {
      this.addToIndex(this.indexes.byTag, tag, article.id);
    });
  }

  private updateIndexes(article: Article): void {
    // For simplicity, rebuild indexes (could be optimized)
    this.rebuildIndexes();
  }

  private removeFromIndexes(article: Article): void {
    this.removeFromIndex(this.indexes.byCategory, article.category, article.id);
    this.removeFromIndex(this.indexes.byAuthor, article.authorEmail, article.id);
    this.removeFromIndex(this.indexes.byStatus, article.status, article.id);
    article.tags.forEach(tag => {
      this.removeFromIndex(this.indexes.byTag, tag, article.id);
    });
  }

  private rebuildIndexes(): void {
    this.indexes.byCategory.clear();
    this.indexes.byAuthor.clear();
    this.indexes.byStatus.clear();
    this.indexes.byTag.clear();

    for (const article of this.articles.values()) {
      this.addToIndexes(article);
    }
  }

  private addToIndex(index: Map<string, Set<string>>, key: string, id: string): void {
    if (!index.has(key)) {
      index.set(key, new Set());
    }
    index.get(key)!.add(id);
  }

  private removeFromIndex(index: Map<string, Set<string>>, key: string, id: string): void {
    const set = index.get(key);
    if (set) {
      set.delete(id);
      if (set.size === 0) {
        index.delete(key);
      }
    }
  }

  private intersectSets(a: Set<string>, b: Set<string>): Set<string> {
    return new Set([...a].filter(x => b.has(x)));
  }

  // Clear all data (for testing)
  clear(): void {
    this.articles.clear();
    this.authors.clear();
    this.config = {
      maxArticleLength: 50000,
      maxTagsPerArticle: 10,
      minContentSecurityScore: 0.7,
      maxDailySubmissions: 5,
      analysisTimeoutMs: 30000,
      securityAnalysisEnabled: true,
    };
    this.indexes.byCategory.clear();
    this.indexes.byAuthor.clear();
    this.indexes.byStatus.clear();
    this.indexes.byTag.clear();
    this.slugs.clear();
    this.dailySubmissions = {};
  }
}

export const store = new InMemoryStore();
