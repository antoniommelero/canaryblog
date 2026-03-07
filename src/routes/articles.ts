import { Router, Request, Response } from 'express';
import { ArticleService } from '../services/ArticleService.js';
import { ConfigService } from '../services/ConfigService.js';
import { logger } from '../utils/logger.js';
import { formatErrorResponse, validateEmail, validateTags } from '../utils/validation.js';

const router = Router();
import { SecurityServiceFactory } from '../services/SecurityServiceFactory.js';

const securityService = SecurityServiceFactory.createService();
const articleService = new ArticleService(securityService);
const configService = new ConfigService();

/**
 * POST /api/articles - Create a new article
 */
router.post('/articles', (req: Request, res: Response) => {
  try {
    const { title, content, category, tags, authorEmail } = req.body;

    // Validate required fields
    const errors: any[] = [];

    if (!title || !title.trim()) {
      errors.push({
        field: 'title',
        message: 'Title is required',
      });
    }

    if (!content || !content.trim()) {
      errors.push({
        field: 'content',
        message: 'Content is required',
      });
    }

    if (!category || !category.trim()) {
      errors.push({
        field: 'category',
        message: 'Category is required',
      });
    }

    const emailError = validateEmail(authorEmail);
    if (emailError) {
      errors.push({
        field: 'authorEmail',
        message: emailError,
        value: authorEmail,
      });
    }

    // Validate content length
    const config = configService.getConfig();
    if (content && content.length > config.maxArticleLength) {
      errors.push({
        field: 'content',
        message: `Content exceeds maximum length of ${config.maxArticleLength} characters`,
        limit: config.maxArticleLength,
      });
    }

    // Validate tags
    if (tags && tags.length > 0) {
      const tagsValidation = validateTags(tags, config.maxTagsPerArticle);
      if (!tagsValidation.valid) {
        errors.push({
          field: 'tags',
          message: tagsValidation.error,
        });
      }
    }

    if (errors.length > 0) {
      return res.status(400).json(
        formatErrorResponse('VALIDATION_ERROR', 'Invalid input data', errors)
      );
    }

    const article = articleService.createArticle({
      title: title.trim(),
      content: content.trim(),
      category: category.trim(),
      tags: tags || [],
      authorEmail: authorEmail.trim(),
    });

    res.status(201).json({
      data: article,
      success: true,
    });
  } catch (error: any) {
    logger.error('Article creation failed', { error: error.message });
    res.status(400).json(
      formatErrorResponse('ARTICLE_ERROR', error.message || 'Failed to create article')
    );
  }
});

/**
 * GET /api/articles - List articles with filters and pagination
 */
router.get('/articles', (req: Request, res: Response) => {
  try {
    const {
      category,
      tags,
      authorEmail,
      status,
      page = 1,
      limit = 20,
    } = req.query;

    // Parse tags if provided
    let tagsArray: string[] | undefined;
    if (tags) {
      tagsArray = Array.isArray(tags)
        ? (tags as string[])
        : (tags as string).split(',').map(t => t.trim());
    }

    const result = articleService.listArticles({
      category: category ? (category as string) : undefined,
      tags: tagsArray,
      authorEmail: authorEmail ? (authorEmail as string) : undefined,
      status: status ? (status as any) : undefined,
      page: parseInt(page as string) || 1,
      limit: parseInt(limit as string) || 20,
    });

    res.json({
      data: result.articles,
      pagination: result.pagination,
      success: true,
    });
  } catch (error: any) {
    logger.error('Article listing failed', { error: error.message });
    res.status(500).json(
      formatErrorResponse('INTERNAL_ERROR', 'Failed to list articles')
    );
  }
});

/**
 * GET /api/articles/:id - Get specific article
 */
router.get('/articles/:id', (req: Request, res: Response) => {
  try {
    const article = articleService.getArticle(req.params.id);

    if (!article) {
      return res.status(404).json(
        formatErrorResponse('NOT_FOUND_ERROR', `Article not found: ${req.params.id}`)
      );
    }

    res.json({
      data: article,
      success: true,
    });
  } catch (error: any) {
    logger.error('Article retrieval failed', { error: error.message });
    res.status(500).json(
      formatErrorResponse('INTERNAL_ERROR', 'Failed to retrieve article')
    );
  }
});

/**
 * PUT /api/articles/:id - Update article
 */
router.put('/articles/:id', (req: Request, res: Response) => {
  try {
    const { title, content, category, tags } = req.body;
    const errors: any[] = [];

    // Validate updates
    const config = configService.getConfig();

    if (title !== undefined && !title.trim()) {
      errors.push({
        field: 'title',
        message: 'Title cannot be empty',
      });
    }

    if (content !== undefined && content.length > config.maxArticleLength) {
      errors.push({
        field: 'content',
        message: `Content exceeds maximum length of ${config.maxArticleLength} characters`,
        limit: config.maxArticleLength,
      });
    }

    if (tags !== undefined) {
      const tagsValidation = validateTags(tags, config.maxTagsPerArticle);
      if (!tagsValidation.valid) {
        errors.push({
          field: 'tags',
          message: tagsValidation.error,
        });
      }
    }

    if (errors.length > 0) {
      return res.status(400).json(
        formatErrorResponse('VALIDATION_ERROR', 'Invalid input data', errors)
      );
    }

    const article = articleService.updateArticle(req.params.id, {
      title: title?.trim(),
      content: content?.trim(),
      category: category?.trim(),
      tags,
    });

    res.json({
      data: article,
      success: true,
    });
  } catch (error: any) {
    if (error.message.includes('not found')) {
      return res.status(404).json(
        formatErrorResponse('NOT_FOUND_ERROR', error.message)
      );
    }

    logger.error('Article update failed', { error: error.message });
    res.status(400).json(
      formatErrorResponse('ARTICLE_ERROR', error.message)
    );
  }
});

/**
 * POST /api/articles/:id/submit - Submit article for review
 */
router.post('/articles/:id/submit', (req: Request, res: Response) => {
  try {
    const article = articleService.submitForReview(req.params.id);

    // trigger asynchronous analysis, do not block response
    (async () => {
      try {
        await articleService.analyzeAndAutoReview(article.id);
      } catch (err) {
        logger.warn('Auto review failed, article remains pending', { error: (err as Error).message, articleId: article.id });
      }
    })();

    res.json({
      data: article,
      success: true,
    });
  } catch (error: any) {
    logger.error('Article submission failed', { error: error.message });

    if (error.message.includes('not found')) {
      return res.status(404).json(
        formatErrorResponse('NOT_FOUND_ERROR', error.message)
      );
    }

    res.status(400).json(
      formatErrorResponse('ARTICLE_ERROR', error.message)
    );
  }
});

/**
 * GET /api/articles/:id/status - Get article moderation status
 */
router.get('/articles/:id/status', (req: Request, res: Response) => {
  try {
    const article = articleService.getArticle(req.params.id);

    if (!article) {
      return res.status(404).json(
        formatErrorResponse('NOT_FOUND_ERROR', `Article not found: ${req.params.id}`)
      );
    }

    res.json({
      data: {
        id: article.id,
        status: article.status,
        submittedAt: article.submittedAt,
        score: article.score,
        reviewedAt: article.reviewedAt,
        rejectionReason: article.rejectionReason,
      },
      success: true,
    });
  } catch (error: any) {
    logger.error('Article status retrieval failed', { error: error.message });
    res.status(500).json(
      formatErrorResponse('INTERNAL_ERROR', 'Failed to retrieve article status')
    );
  }
});

export default router;