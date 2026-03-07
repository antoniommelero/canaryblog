import { Router, Request, Response } from 'express';
import { ConfigService } from '../services/ConfigService.js';
import { logger } from '../utils/logger.js';
import { formatErrorResponse } from '../utils/validation.js';

const router = Router();
const configService = new ConfigService();

/**
 * GET /api/config - Get platform configuration
 */
router.get('/config', (req: Request, res: Response) => {
  try {
    const config = configService.getConfig();

    res.json({
      data: config,
      success: true,
    });
  } catch (error: any) {
    logger.error('Config retrieval failed', { error: error.message });
    res.status(500).json(
      formatErrorResponse('INTERNAL_ERROR', 'Failed to retrieve configuration')
    );
  }
});

/**
 * GET /api/config/limits - Get platform content limits
 */
router.get('/config/limits', (req: Request, res: Response) => {
  try {
    const config = configService.getConfig();

    res.json({
      data: {
        maxArticleLength: config.maxArticleLength,
        maxTagsPerArticle: config.maxTagsPerArticle,
        minContentSecurityScore: config.minContentSecurityScore,
      },
      success: true,
    });
  } catch (error: any) {
    logger.error('Config limits retrieval failed', { error: error.message });
    res.status(500).json(
      formatErrorResponse('INTERNAL_ERROR', 'Failed to retrieve configuration limits')
    );
  }
});

/**
 * PUT /api/config - Update platform configuration
 */
router.put('/config', (req: Request, res: Response) => {
  try {
    const updates = req.body;

    // Validate update fields
    const errors: any[] = [];

    if (
      updates.maxArticleLength !== undefined &&
      (!Number.isInteger(updates.maxArticleLength) || updates.maxArticleLength <= 0)
    ) {
      errors.push({
        field: 'maxArticleLength',
        message: 'Must be a positive integer',
      });
    }

    if (
      updates.maxTagsPerArticle !== undefined &&
      (!Number.isInteger(updates.maxTagsPerArticle) ||
        updates.maxTagsPerArticle < 1 ||
        updates.maxTagsPerArticle > 50)
    ) {
      errors.push({
        field: 'maxTagsPerArticle',
        message: 'Must be an integer between 1 and 50',
      });
    }

    if (
      updates.minContentSecurityScore !== undefined &&
      (typeof updates.minContentSecurityScore !== 'number' ||
        updates.minContentSecurityScore < 0 ||
        updates.minContentSecurityScore > 1)
    ) {
      errors.push({
        field: 'minContentSecurityScore',
        message: 'Must be a number between 0 and 1',
      });
    }

    if (
      updates.maxDailySubmissions !== undefined &&
      (!Number.isInteger(updates.maxDailySubmissions) || updates.maxDailySubmissions <= 0)
    ) {
      errors.push({
        field: 'maxDailySubmissions',
        message: 'Must be a positive integer',
      });
    }

    if (errors.length > 0) {
      return res.status(400).json(
        formatErrorResponse('VALIDATION_ERROR', 'Invalid configuration', errors)
      );
    }

    const config = configService.updateConfig(updates);

    res.json({
      data: config,
      success: true,
    });
  } catch (error: any) {
    logger.error('Config update failed', { error: error.message });
    res.status(400).json(
      formatErrorResponse('CONFIG_ERROR', error.message || 'Failed to update configuration')
    );
  }
});

/**
 * GET /api/config/security - Get security analysis configuration
 */
router.get('/config/security', (req: Request, res: Response) => {
  try {
    const config = configService.getConfig();
    res.json({
      data: {
        minContentSecurityScore: config.minContentSecurityScore,
        analysisTimeoutMs: config.analysisTimeoutMs,
        securityAnalysisEnabled: config.securityAnalysisEnabled,
      },
      success: true,
    });
  } catch (error: any) {
    logger.error('Security config retrieval failed', { error: error.message });
    res.status(500).json(
      formatErrorResponse('INTERNAL_ERROR', 'Failed to retrieve security configuration')
    );
  }
});

/**
 * PUT /api/config/security - Update security analysis configuration
 */
router.put('/config/security', (req: Request, res: Response) => {
  try {
    const { minContentSecurityScore, analysisTimeoutMs, securityAnalysisEnabled } = req.body;
    const errors: any[] = [];

    if (minContentSecurityScore !== undefined) {
      if (typeof minContentSecurityScore !== 'number' || minContentSecurityScore < 0 || minContentSecurityScore > 1) {
        errors.push({
          field: 'minContentSecurityScore',
          message: 'Must be a number between 0 and 1',
        });
      }
    }

    if (analysisTimeoutMs !== undefined) {
      if (!Number.isInteger(analysisTimeoutMs) || analysisTimeoutMs < 1000 || analysisTimeoutMs > 300000) {
        errors.push({
          field: 'analysisTimeoutMs',
          message: 'Must be an integer between 1000 and 300000 ms',
        });
      }
    }

    if (securityAnalysisEnabled !== undefined) {
      if (typeof securityAnalysisEnabled !== 'boolean') {
        errors.push({
          field: 'securityAnalysisEnabled',
          message: 'Must be a boolean',
        });
      }
    }

    if (errors.length > 0) {
      return res.status(400).json(
        formatErrorResponse('VALIDATION_ERROR', 'Invalid security configuration', errors)
      );
    }

    const config = configService.updateConfig({
      minContentSecurityScore,
      analysisTimeoutMs,
      securityAnalysisEnabled,
    });

    res.json({
      data: {
        minContentSecurityScore: config.minContentSecurityScore,
        analysisTimeoutMs: config.analysisTimeoutMs,
        securityAnalysisEnabled: config.securityAnalysisEnabled,
      },
      success: true,
    });
  } catch (error: any) {
    logger.error('Security config update failed', { error: error.message });
    res.status(400).json(
      formatErrorResponse('CONFIG_ERROR', error.message || 'Failed to update security configuration')
    );
  }
});

export default router;