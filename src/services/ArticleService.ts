import { randomUUID } from 'crypto';
import { Article, Author, ArticleStatus } from '../models/types.js';
import { store } from '../db/inMemoryStore.js';
import { logger } from '../utils/logger.js';
import { ContentSecurityService } from './types.js';

export class ArticleService {
  constructor(private securityService?: ContentSecurityService) {}

  /**
   * Create a new article in draft status
   */
  createArticle(data: {
    title: string;
    content: string;
    category: string;
    tags?: string[];
    authorEmail: string;
  }): Article {
    const config = store.getConfig();
    
    // Validate required fields
    if (!data.title || !data.title.trim()) {
      throw new Error('Title is required');
    }
    if (!data.content || !data.content.trim()) {
      throw new Error('Content is required');
    }
    if (!data.category || !data.category.trim()) {
      throw new Error('Category is required');
    }
    if (!data.authorEmail || !this.isValidEmail(data.authorEmail)) {
      throw new Error('Valid author email is required');
    }

    // Validate content length
    if (data.content.length > config.maxArticleLength) {
      throw new Error(
        `Content exceeds maximum length of ${config.maxArticleLength} characters`
      );
    }

    // Validate tags
    const tags = data.tags || [];
    if (tags.length > config.maxTagsPerArticle) {
      throw new Error(
        `Too many tags. Maximum is ${config.maxTagsPerArticle}`
      );
    }

    // Validate tag format
    for (const tag of tags) {
      if (!this.isValidTag(tag)) {
        throw new Error(
          'Tags must contain only alphanumeric characters and hyphens'
        );
      }
    }

    // Generate slug
    const slug = this.generateSlug(data.title);
    if (!store.isSlugUnique(slug)) {
      const uniqueSlug = this.generateUniqueSlug(slug);
      const article = this.buildArticle(
        data,
        uniqueSlug,
        'draft'
      );
      store.saveArticle(article);
      logger.info(`Article created: ${article.id}`, { slug: article.slug });
      return article;
    }

    const article = this.buildArticle(data, slug, 'draft');
    store.saveArticle(article);
    logger.info(`Article created: ${article.id}`, { slug: article.slug });
    return article;
  }

  /**
   * Get article by ID
   */
  getArticle(id: string): Article | null {
    const article = store.getArticle(id);
    return article || null;
  }

  /**
   * Update article (title, content, category, tags only if in draft state)
   */
  updateArticle(
    id: string,
    updates: {
      title?: string;
      content?: string;
      category?: string;
      tags?: string[];
    }
  ): Article {
    const article = store.getArticle(id);
    if (!article) {
      throw new Error(`Article not found: ${id}`);
    }

    // Allow updates to draft and rejected articles; rejected ones get reset to draft
    let resetToDraft = false;
    if (article.status === 'rejected') {
      resetToDraft = true;
    } else if (article.status !== 'draft') {
      throw new Error(
        `Cannot update article in ${article.status} status. Only draft or rejected articles can be updated.`
      );
    }

    const config = store.getConfig();

    // Validate updates
    if (updates.title !== undefined && !updates.title.trim()) {
      throw new Error('Title cannot be empty');
    }

    if (updates.content !== undefined) {
      if (updates.content.length > config.maxArticleLength) {
        throw new Error(
          `Content exceeds maximum length of ${config.maxArticleLength} characters`
        );
      }
    }

    if (updates.tags !== undefined) {
      if (updates.tags.length > config.maxTagsPerArticle) {
        throw new Error(
          `Too many tags. Maximum is ${config.maxTagsPerArticle}`
        );
      }
      for (const tag of updates.tags) {
        if (!this.isValidTag(tag)) {
          throw new Error(
            'Tags must contain only alphanumeric characters and hyphens'
          );
        }
      }
    }

    // Update article
    const updatedArticle: Article = {
      ...article,
      ...Object.fromEntries(
        Object.entries(updates).filter(([_, value]) => value !== undefined)
      ),
      ...(resetToDraft && {
        status: 'draft' as ArticleStatus,
        score: undefined,
        reviewedAt: undefined,
        rejectionReason: undefined,
      }),
      updatedAt: new Date().toISOString(),
    };

    store.saveArticle(updatedArticle);
    logger.info(`Article updated: ${id}`);
    return updatedArticle;
  }

  /**
   * List articles with filters and pagination
   */
  listArticles(options: {
    category?: string;
    tags?: string[];
    authorEmail?: string;
    status?: ArticleStatus;
    page?: number;
    limit?: number;
  }): { articles: Article[]; pagination: any } {
    const page = Math.max(1, options.page || 1);
    const limit = Math.min(100, Math.max(1, options.limit || 20));

    // Query with filters
    const filtered = store.queryArticles({
      category: options.category,
      authorEmail: options.authorEmail,
      status: options.status,
      tags: options.tags,
    });

    // Sort by creation date (newest first)
    const sorted = filtered.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    // Paginate
    const start = (page - 1) * limit;
    const end = start + limit;
    const articles = sorted.slice(start, end);

    return {
      articles,
      pagination: {
        page,
        limit,
        total: sorted.length,
        totalPages: Math.ceil(sorted.length / limit),
      },
    };
  }

  /**
   * Submit article for review (changes status to pending)
   */
  submitForReview(id: string): Article {
    const article = store.getArticle(id);
    if (!article) {
      throw new Error(`Article not found: ${id}`);
    }

    if (article.status !== 'draft') {
      throw new Error(
        `Cannot submit ${article.status} article for review. Only drafts can be submitted.`
      );
    }

    // Check daily submission limit
    const today = new Date().toISOString().split('T')[0];
    const dailyCount = store.getDailySubmissions(article.authorEmail, today);
    const config = store.getConfig();

    if (dailyCount >= config.maxDailySubmissions) {
      throw new Error(
        `Daily submission limit (${config.maxDailySubmissions}) exceeded`
      );
    }

    const updatedArticle: Article = {
      ...article,
      status: 'pending',
      submittedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    store.saveArticle(updatedArticle);
    store.incrementDailySubmissions(article.authorEmail, today);
    logger.info(`Article submitted for review: ${id}`);
    return updatedArticle;
  }

  /**
   * Approve article (change status to published)
   */
  approveArticle(id: string, score?: number): Article {
    const article = store.getArticle(id);
    if (!article) {
      throw new Error(`Article not found: ${id}`);
    }

    if (article.status !== 'pending') {
      throw new Error(
        `Cannot approve ${article.status} article. Only pending articles can be approved.`
      );
    }

    const updatedArticle: Article = {
      ...article,
      status: 'published',
      score,
      reviewedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    store.saveArticle(updatedArticle);
    logger.info(`Article approved: ${id}`);
    return updatedArticle;
  }

  /**
   * Reject article (change status to rejected)
   */
  rejectArticle(id: string, reason?: string, score?: number): Article {
    const article = store.getArticle(id);
    if (!article) {
      throw new Error(`Article not found: ${id}`);
    }

    if (article.status !== 'pending') {
      throw new Error(
        `Cannot reject ${article.status} article. Only pending articles can be rejected.`
      );
    }

    const updatedArticle: Article = {
      ...article,
      status: 'rejected',
      score,
      reviewedAt: new Date().toISOString(),
      rejectionReason: reason,
      updatedAt: new Date().toISOString(),
    };

    store.saveArticle(updatedArticle);
    logger.info(`Article rejected: ${id}`, { reason });
    return updatedArticle;
  }

  /**
   * Analyze article content and automatically approve or reject based on security score
   * This is called after article is submitted for review
   * Returns the updated article or null if analysis failed (article remains pending)
   */
  async analyzeAndAutoReview(id: string): Promise<Article | null> {
    const config = store.getConfig();

    if (!this.securityService || !config.securityAnalysisEnabled) {
      logger.warn('Security analysis disabled or no service configured, skipping auto-review', { articleId: id });
      return null;
    }

    const article = store.getArticle(id);
    if (!article) {
      logger.error('Article not found for analysis', { articleId: id });
      return null;
    }

    if (article.status !== 'pending') {
      logger.warn('Article not in pending status, skipping analysis', { articleId: id, status: article.status });
      return null;
    }

    try {
      // Create a timeout promise
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Analysis timeout')), config.analysisTimeoutMs);
      });

      // Race the analysis against the timeout
      const analysis = await Promise.race([
        this.securityService.analyzeContent(article.content),
        timeoutPromise
      ]);

      // Log analysis result
      logger.info(`Content security analysis completed for article ${id}`, {
        score: analysis.score,
        threshold: config.minContentSecurityScore,
        isSafe: analysis.isSafe,
      });

      // Auto-approve if score meets threshold
      if (analysis.score >= config.minContentSecurityScore) {
        return this.approveArticle(id, analysis.score);
      } else {
        // Auto-reject if score below threshold
        return this.rejectArticle(id, `Content security score ${analysis.score.toFixed(2)} below threshold ${config.minContentSecurityScore}`, analysis.score);
      }
    } catch (error) {
      logger.error(`Failed to analyze article ${id}`, { error: (error as Error).message });
      // Return null on analysis failure - article remains pending for manual review
      return null;
    }
  }

  // Helper methods
  private generateSlug(title: string): string {
    const date = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const slug = title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `${date}-${slug}`;
  }

  private generateUniqueSlug(baseSlug: string): string {
    let counter = 1;
    let newSlug = `${baseSlug}-${counter}`;
    while (!store.isSlugUnique(newSlug)) {
      counter++;
      newSlug = `${baseSlug}-${counter}`;
    }
    return newSlug;
  }

  private buildArticle(
    data: {
      title: string;
      content: string;
      category: string;
      tags?: string[];
      authorEmail: string;
    },
    slug: string,
    status: ArticleStatus
  ): Article {
    const now = new Date().toISOString();
    return {
      id: randomUUID(),
      title: data.title,
      content: data.content,
      category: data.category,
      tags: data.tags || [],
      authorEmail: data.authorEmail,
      slug,
      status,
      createdAt: now,
      updatedAt: now,
    };
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private isValidTag(tag: string): boolean {
    return /^[a-z0-9-]+$/i.test(tag) && tag.length > 0;
  }
}