import { test, expect } from '@playwright/test';

test.describe('Article Management API', () => {
  test('should create article successfully', async ({ request }) => {
    const response = await request.post('/api/articles', {
      data: {
        title: 'Test Article',
        content: 'This is a test article content.',
        category: 'technology',
        tags: ['test', 'article'],
        authorEmail: 'author@example.com'
      }
    });

    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data).toHaveProperty('id');
    expect(body.data.title).toBe('Test Article');
    expect(body.data.status).toBe('draft');
    expect(body.data.category).toBe('technology');
    expect(body.data.tags).toEqual(['test', 'article']);
  });

  test('should reject article with content exceeding max length', async ({ request }) => {
    // First get config
    const configResponse = await request.get('/api/config/limits');
    expect(configResponse.status()).toBe(200);
    const config = await configResponse.json();
    const maxLength = config.data.maxArticleLength;

    const longContent = 'a'.repeat(maxLength + 1);

    const response = await request.post('/api/articles', {
      data: {
        title: 'Long Article',
        content: longContent,
        category: 'technology',
        authorEmail: 'author@example.com'
      }
    });

    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  test('should reject article with too many tags', async ({ request }) => {
    // Get config
    const configResponse = await request.get('/api/config/limits');
    const config = await configResponse.json();
    const maxTags = config.data.maxTagsPerArticle;

    const tags = Array.from({ length: maxTags + 1 }, (_, i) => `tag${i}`);

    const response = await request.post('/api/articles', {
      data: {
        title: 'Tagged Article',
        content: 'Content',
        category: 'technology',
        tags,
        authorEmail: 'author@example.com'
      }
    });

    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  test('should generate unique slug', async ({ request }) => {
    // Create first article
    const response1 = await request.post('/api/articles', {
      data: {
        title: 'Unique Slug Test',
        content: 'Content 1',
        category: 'technology',
        authorEmail: 'author@example.com'
      }
    });
    const body1 = await response1.json();
    expect(body1.data.slug).toMatch(/^20260306-unique-slug-test$/);

    // Create second article with same title
    const response2 = await request.post('/api/articles', {
      data: {
        title: 'Unique Slug Test',
        content: 'Content 2',
        category: 'technology',
        authorEmail: 'author@example.com'
      }
    });
    const body2 = await response2.json();
    expect(body2.data.slug).toMatch(/^20260306-unique-slug-test-\d+$/);
  });

  test('should list articles with filters', async ({ request }) => {
    // Create test articles with unique titles to avoid conflicts
    const techResponse = await request.post('/api/articles', {
      data: {
        title: `Tech Article ${Date.now()}`,
        content: 'Tech content',
        category: 'technology',
        tags: ['tech'],
        authorEmail: 'tech@example.com'
      }
    });

    const blogResponse = await request.post('/api/articles', {
      data: {
        title: `Blog Article ${Date.now()}`,
        content: 'Blog content',
        category: 'blog',
        tags: ['blog'],
        authorEmail: 'blog@example.com'
      }
    });

    // Filter by category
    const categoryResponse = await request.get('/api/articles?category=technology');
    expect(categoryResponse.status()).toBe(200);
    const categoryBody = await categoryResponse.json();
    expect(categoryBody.data.length).toBeGreaterThan(0);
    expect(categoryBody.data.some((article: any) => article.category === 'technology')).toBe(true);

    // Filter by author
    const authorResponse = await request.get('/api/articles?authorEmail=tech@example.com');
    const authorBody = await authorResponse.json();
    expect(authorBody.data.length).toBeGreaterThan(0);
    expect(authorBody.data.some((article: any) => article.authorEmail === 'tech@example.com')).toBe(true);
  });

  test('should update article', async ({ request }) => {
    // Create article
    const createResponse = await request.post('/api/articles', {
      data: {
        title: 'Original Title',
        content: 'Original content',
        category: 'technology',
        authorEmail: 'author@example.com'
      }
    });
    expect(createResponse.status()).toBe(201);
    const createBody = await createResponse.json();
    const articleId = createBody.data.id;

    // Update article
    const updateResponse = await request.put(`/api/articles/${articleId}`, {
      data: {
        title: 'Updated Title',
        category: 'blog'
      }
    });

    if (updateResponse.status() !== 200) {
      const errorBody = await updateResponse.json();
      console.log('Update error:', errorBody);
    }
    expect(updateResponse.status()).toBe(200);
    const updateBody = await updateResponse.json();
    expect(updateBody.data.title).toBe('Updated Title');
    expect(updateBody.data.category).toBe('blog');
  });

  test('should submit article for review and auto-approve safe content', async ({ request }) => {
    // Create article with safe content
    const createResponse = await request.post('/api/articles', {
      data: {
        title: 'Safe Article',
        content: 'This is safe content without any prohibited words.',
        category: 'technology',
        authorEmail: `safe${Date.now()}@example.com`
      }
    });
    expect(createResponse.status()).toBe(201);
    const createBody = await createResponse.json();
    const articleId = createBody.data.id;

    // Submit for review
    const submitResponse = await request.post(`/api/articles/${articleId}/submit`);
    if (submitResponse.status() !== 200) {
      const errorBody = await submitResponse.json();
      console.log('Submit error:', errorBody);
    }
    expect(submitResponse.status()).toBe(200);
    const submitBody = await submitResponse.json();
    expect(submitBody.data.status).toBe('pending');

    // Wait a bit for async analysis
    await new Promise(resolve => setTimeout(resolve, 200));

    // Check status - should be approved
    const getResponse = await request.get(`/api/articles/${articleId}`);
    const getBody = await getResponse.json();
    expect(getBody.data.status).toBe('published');
  });

  test('should submit article for review and auto-reject unsafe content', async ({ request }) => {
    // Create article with unsafe content
    const createResponse = await request.post('/api/articles', {
      data: {
        title: 'Unsafe Article',
        content: 'This content contains spam, hate, violence, and abuse speech.',
        category: 'technology',
        authorEmail: `unsafe${Date.now()}@example.com`
      }
    });
    expect(createResponse.status()).toBe(201);
    const createBody = await createResponse.json();
    const articleId = createBody.data.id;

    // Submit for review
    const submitResponse = await request.post(`/api/articles/${articleId}/submit`);
    expect(submitResponse.status()).toBe(200);

    // Wait for analysis
    await new Promise(resolve => setTimeout(resolve, 200));

    // Check status - should be rejected
    const getResponse = await request.get(`/api/articles/${articleId}`);
    const getBody = await getResponse.json();
    expect(getBody.data.status).toBe('rejected');
  });

  test('should get platform config limits', async ({ request }) => {
    const response = await request.get('/api/config/limits');
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data).toHaveProperty('maxArticleLength');
    expect(body.data).toHaveProperty('maxTagsPerArticle');
    expect(body.data).toHaveProperty('minContentSecurityScore');
  });
});
