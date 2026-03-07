import { PlatformConfig } from '../models/types.js';
import { store } from '../db/inMemoryStore.js';
import { logger } from '../utils/logger.js';

export class ConfigService {
    /**
     * Get current platform configuration
     */
    getConfig(): PlatformConfig {
        return store.getConfig();
    }

    /**
     * Update platform configuration
     */
    updateConfig(updates: Partial<PlatformConfig>): PlatformConfig {
        // Validate updates
        if (updates.maxArticleLength !== undefined) {
            if (
                !Number.isInteger(updates.maxArticleLength) ||
                updates.maxArticleLength <= 0
            ) {
                throw new Error('maxArticleLength must be a positive integer');
            }
        }

        if (updates.maxTagsPerArticle !== undefined) {
            if (
                !Number.isInteger(updates.maxTagsPerArticle) ||
                updates.maxTagsPerArticle < 1 ||
                updates.maxTagsPerArticle > 50
            ) {
                throw new Error('maxTagsPerArticle must be between 1 and 50');
            }
        }

        if (updates.minContentSecurityScore !== undefined) {
            const score = updates.minContentSecurityScore;
            if (typeof score !== 'number' || score < 0 || score > 1) {
                throw new Error('minContentSecurityScore must be between 0 and 1');
            }
        }

        if (updates.maxDailySubmissions !== undefined) {
            if (
                !Number.isInteger(updates.maxDailySubmissions) ||
                updates.maxDailySubmissions <= 0
            ) {
                throw new Error('maxDailySubmissions must be a positive integer');
            }
        }

        if (updates.analysisTimeoutMs !== undefined) {
            if (
                !Number.isInteger(updates.analysisTimeoutMs) ||
                updates.analysisTimeoutMs < 1000 ||
                updates.analysisTimeoutMs > 300000
            ) {
                throw new Error('analysisTimeoutMs must be between 1000 and 300000 ms');
            }
        }

        if (updates.securityAnalysisEnabled !== undefined) {
            if (typeof updates.securityAnalysisEnabled !== 'boolean') {
                throw new Error('securityAnalysisEnabled must be a boolean');
            }
        }

        store.updateConfig(updates);
        logger.info('Configuration updated', updates);
        return store.getConfig();
    }
}