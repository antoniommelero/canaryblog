import { describe, it, expect, beforeEach } from 'vitest';
import { ArticleService } from './services/ArticleService.js';
import { store } from './db/inMemoryStore.js';

describe('ArticleService', () => {
    let service: ArticleService;

    beforeEach(() => {
        service = new ArticleService();
        store.clear();
    });

    describe('createArticle', () => {
        it('should create an article in draft status', () => {
            const article = service.createArticle({
                title: 'Test Article',
                content: 'This is test content',
                category: 'technology',
                tags: ['test', 'article'],
                authorEmail: 'author@example.com',
            });

            expect(article).toBeDefined();
            expect(article.status).toBe('draft');
            expect(article.title).toBe('Test Article');
            expect(article.slug).toContain('test-article');
            expect(article.authorEmail).toBe('author@example.com');
        });

        it('should throw error if title is missing', () => {
            expect(() => {
                service.createArticle({
                    title: '',
                    content: 'Content',
                    category: 'tech',
                    authorEmail: 'author@example.com',
                });
            }).toThrow('Title is required');
        });

        it('should throw error if content exceeds max length', () => {
            const config = store.getConfig();
            const longContent = 'a'.repeat(config.maxArticleLength + 1);

            expect(() => {
                service.createArticle({
                    title: 'Test',
                    content: longContent,
                    category: 'tech',
                    authorEmail: 'author@example.com',
                });
            }).toThrow('Content exceeds maximum length');
        });

        it('should throw error if too many tags', () => {
            const config = store.getConfig();
            const manyTags = Array.from({ length: config.maxTagsPerArticle + 1 }, (_, i) => `tag${i}`);

            expect(() => {
                service.createArticle({
                    title: 'Test',
                    content: 'Content',
                    category: 'tech',
                    tags: manyTags,
                    authorEmail: 'author@example.com',
                });
            }).toThrow('Too many tags');
        });

        it('should throw error if invalid email', () => {
            expect(() => {
                service.createArticle({
                    title: 'Test',
                    content: 'Content',
                    category: 'tech',
                    authorEmail: 'invalid-email',
                });
            }).toThrow('Valid author email is required');
        });

        it('should generate unique slugs for duplicate titles', () => {
            const article1 = service.createArticle({
                title: 'Duplicate Title',
                content: 'Content 1',
                category: 'tech',
                authorEmail: 'author1@example.com',
            });

            const article2 = service.createArticle({
                title: 'Duplicate Title',
                content: 'Content 2',
                category: 'tech',
                authorEmail: 'author2@example.com',
            });

            expect(article1.slug).not.toBe(article2.slug);
            expect(article2.slug).toMatch(/-\d+$/); // ends with -1
        });
    });

    describe('getArticle', () => {
        it('should retrieve an article by id', () => {
            const created = service.createArticle({
                title: 'Test',
                content: 'Content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });

            const retrieved = service.getArticle(created.id);

            expect(retrieved).toBeDefined();
            expect(retrieved!.id).toBe(created.id);
            expect(retrieved!.title).toBe('Test');
        });

        it('should return null if article not found', () => {
            const result = service.getArticle('nonexistent-id');
            expect(result).toBeNull();
        });
    });

    describe('updateArticle', () => {
        it('should update article fields in draft status', () => {
            const article = service.createArticle({
                title: 'Original Title',
                content: 'Original Content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });

            const updated = service.updateArticle(article.id, {
                title: 'Updated Title',
                tags: ['updated'],
            });

            expect(updated.title).toBe('Updated Title');
            expect(updated.tags).toContain('updated');
        });

        it('should throw error if updating non-draft article', () => {
            const article = service.createArticle({
                title: 'Test',
                content: 'Content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });

            service.submitForReview(article.id);

            expect(() => {
                service.updateArticle(article.id, { title: 'Updated' });
            }).toThrow('Cannot update article in pending status');
        });

        it('should allow updating rejected article and reset to draft', () => {
            const article = service.createArticle({
                title: 'Test',
                content: 'Content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });

            service.submitForReview(article.id);
            service.rejectArticle(article.id, 'Bad content', 0.3);

            const updated = service.updateArticle(article.id, { title: 'Updated Title' });

            expect(updated.status).toBe('draft');
            expect(updated.title).toBe('Updated Title');
            expect(updated.score).toBeUndefined();
            expect(updated.reviewedAt).toBeUndefined();
            expect(updated.rejectionReason).toBeUndefined();
        });

        it('should throw error if content exceeds max length', () => {
            const article = service.createArticle({
                title: 'Test',
                content: 'Content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });

            const config = store.getConfig();
            const longContent = 'a'.repeat(config.maxArticleLength + 1);

            expect(() => {
                service.updateArticle(article.id, { content: longContent });
            }).toThrow('Content exceeds maximum length');
        });
    });

    describe('listArticles', () => {
        beforeEach(() => {
            service.createArticle({
                title: 'Tech Article 1',
                content: 'Content',
                category: 'technology',
                tags: ['nodejs', 'backend'],
                authorEmail: 'author1@example.com',
            });

            service.createArticle({
                title: 'Tech Article 2',
                content: 'Content',
                category: 'technology',
                tags: ['typescript'],
                authorEmail: 'author2@example.com',
            });

            service.createArticle({
                title: 'Design Article',
                content: 'Content',
                category: 'design',
                tags: ['ui', 'ux'],
                authorEmail: 'author1@example.com',
            });
        });

        it('should list all articles', () => {
            const result = service.listArticles({});
            expect(result.articles.length).toBe(3);
            expect(result.pagination.total).toBe(3);
        });

        it('should filter articles by category', () => {
            const result = service.listArticles({ category: 'technology' });
            expect(result.articles.length).toBe(2);
            expect(result.articles.every((a: any) => a.category === 'technology')).toBe(true);
        });

        it('should filter articles by author', () => {
            const result = service.listArticles({ authorEmail: 'author1@example.com' });
            expect(result.articles.length).toBe(2);
        });

        it('should filter articles by tags', () => {
            const result = service.listArticles({ tags: ['nodejs'] });
            expect(result.articles.length).toBe(1);
            expect(result.articles[0].title).toContain('Tech Article 1');
        });

        it('should paginate results', () => {
            const result = service.listArticles({ page: 1, limit: 2 });
            expect(result.articles.length).toBe(2);
            expect(result.pagination.page).toBe(1);
            expect(result.pagination.totalPages).toBe(2);
            expect(result.pagination.total).toBe(3);
        });
    });

    describe('submitForReview', () => {
        it('should set submittedAt when submitting for review', () => {
            const article = service.createArticle({
                title: 'Test',
                content: 'Content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });

            const submitted = service.submitForReview(article.id);

            expect(submitted.submittedAt).toBeDefined();
            expect(submitted.status).toBe('pending');
        });

        it('should throw error if article not in draft status', () => {
            const article = service.createArticle({
                title: 'Test',
                content: 'Content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });

            service.submitForReview(article.id);

            expect(() => {
                service.submitForReview(article.id);
            }).toThrow('Cannot submit pending article for review');
        });

        it('should track daily submissions', () => {
            const article1 = service.createArticle({
                title: 'Article 1',
                content: 'Content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });

            service.submitForReview(article1.id);
            expect(() => {
                // Create and submit 4 more to hit limit
                for (let i = 0; i < 4; i++) {
                    const article = service.createArticle({
                        title: `Article ${i + 2}`,
                        content: 'Content',
                        category: 'tech',
                        authorEmail: 'author@example.com',
                    });
                    service.submitForReview(article.id);
                }
            }).toThrow('Daily submission limit');
        });
    });

    describe('approveArticle', () => {
        it('should change article status to published', () => {
            const article = service.createArticle({
                title: 'Test',
                content: 'Content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });

            service.submitForReview(article.id);
            const approved = service.approveArticle(article.id, 0.9);

            expect(approved.status).toBe('published');
            expect(approved.reviewedAt).toBeDefined();
            expect(approved.score).toBe(0.9);
        });

        it('should throw error if article not pending', () => {
            const article = service.createArticle({
                title: 'Test',
                content: 'Content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });

            expect(() => {
                service.approveArticle(article.id);
            }).toThrow('Cannot approve draft article');
        });
    });

    describe('rejectArticle', () => {
        it('should change article status to rejected', () => {
            const article = service.createArticle({
                title: 'Test',
                content: 'Content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });

            service.submitForReview(article.id);
            const rejected = service.rejectArticle(article.id, 'Test reason', 0.4);

            expect(rejected.status).toBe('rejected');
            expect(rejected.reviewedAt).toBeDefined();
            expect(rejected.score).toBe(0.4);
            expect(rejected.rejectionReason).toBe('Test reason');
        });

        it('should throw error if article not pending', () => {
            const article = service.createArticle({
                title: 'Test',
                content: 'Content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });

            expect(() => {
                service.rejectArticle(article.id);
            }).toThrow('Cannot reject draft article');
        });
    });

    describe('analyzeAndAutoReview', () => {
        it('should skip analysis if disabled', async () => {
            const config = store.getConfig();
            store.updateConfig({ securityAnalysisEnabled: false });

            const article = service.createArticle({
                title: 'Test',
                content: 'Content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });

            service.submitForReview(article.id);
            const result = await service.analyzeAndAutoReview(article.id);

            expect(result).toBeNull();

            // Reset
            store.updateConfig({ securityAnalysisEnabled: config.securityAnalysisEnabled });
        });
    });
});