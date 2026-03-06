import { describe, it, expect, beforeEach } from 'vitest';
import { ArticleService } from '../src/services/ArticleService';
import { store } from '../src/db/inMemoryStore';
import { MockContentSecurityService } from '../src/services/MockContentSecurityService';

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
            expect(result.articles.every(a => a.category === 'technology')).toBe(true);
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
        it('should change article status to pending', () => {
            const article = service.createArticle({
                title: 'Test',
                content: 'Content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });

            const submitted = service.submitForReview(article.id);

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
            const approved = service.approveArticle(article.id);

            expect(approved.status).toBe('published');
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
            const rejected = service.rejectArticle(article.id);

            expect(rejected.status).toBe('rejected');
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

    // new tests for security analysis
    describe('analyzeAndAutoReview', () => {
        it('should auto-approve when score meets threshold', async () => {
            const article = service.createArticle({
                title: 'Safe Content',
                content: 'Some safe content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });
            service.submitForReview(article.id);

            // wrap with mock service that returns high score
            const config = store.getConfig();
            const mockService = new MockContentSecurityService({
                timeout: 100,
                retries: 0,
                fallbackScore: 0,
            });
            mockService.setMockScore(config.minContentSecurityScore + 0.1);
            // attach security service to the existing service instance
            service['securityService'] = mockService;

            const approved = await service.analyzeAndAutoReview(article.id);
            expect(approved.status).toBe('published');
        });

        it('should auto-reject when score below threshold', async () => {
            const article = service.createArticle({
                title: 'Unsafe Content',
                content: 'Some unsafe content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });
            service.submitForReview(article.id);

            const config = store.getConfig();
            const mockService = new MockContentSecurityService({
                timeout: 100,
                retries: 0,
                fallbackScore: 1,
            });
            mockService.setMockScore(config.minContentSecurityScore - 0.1);
            service['securityService'] = mockService;

            const rejected = await service.analyzeAndAutoReview(article.id);
            expect(rejected.status).toBe('rejected');
            expect(rejected.updatedAt).not.toBe(article.updatedAt);
        });

        it('should throw when analysis fails and leave status pending', async () => {
            const article = service.createArticle({
                title: 'Broken Service',
                content: 'some content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });
            service.submitForReview(article.id);

            const mockService = new MockContentSecurityService({
                timeout: 100,
                retries: 0,
                fallbackScore: 0,
            });
            mockService.enableFailure(true);
            service['securityService'] = mockService;

            await expect(service.analyzeAndAutoReview(article.id)).rejects.toThrow('Security analysis failed');
            const stillPending = service.getArticle(article.id);
            expect(stillPending!.status).toBe('pending');
        });

        it('should warn and return article unchanged when no service configured', async () => {
            const article = service.createArticle({
                title: 'No Service',
                content: 'some content',
                category: 'tech',
                authorEmail: 'author@example.com',
            });
            service.submitForReview(article.id);

            // use existing service which has no security service configured
            const result = await service.analyzeAndAutoReview(article.id);
            expect(result.id).toBe(article.id);
            expect(result.status).toBe('pending');
        });
    });
});