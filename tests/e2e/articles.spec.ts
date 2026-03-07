import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:3000/api';

test.describe('Article Management API', () => {
  test('should create an article', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/articles`, {
      data: {
        title: 'E2E Test Article',
        content: 'This is test content for E2E testing',
        category: 'testing',
        tags: ['e2e', 'test'],
        authorEmail: 'e2e@example.com',
      },
    });

    expect(response.status()).toBe(201);
    const data = await response.json();
    expect(data.success).toBe(true);
    expect(data.data.title).toBe('E2E Test Article');
    expect(data.data.status).toBe('draft');
    expect(data.data.slug).toContain('e2e-test-article');
  });

  test('should list articles', async ({ request }) => {
    // Create an article first
    const createResponse = await request.post(`${BASE_URL}/articles`, {
      data: {
        title: 'List Test Article',
        content: 'Content for list test',
        category: 'testing',
        authorEmail: 'list@example.com',
      },
    });

    const createdArticle = await createResponse.json();

    // List articles
    const listResponse = await request.get(`${BASE_URL}/articles`);
    expect(listResponse.status()).toBe(200);
    const data = await listResponse.json();
    expect(data.success).toBe(true);
    expect(Array.isArray(data.data)).toBe(true);
    expect(data.pagination).toBeDefined();
  });

  test('should filter articles by category', async ({ request }) => {
    // Create articles
    await request.post(`${BASE_URL}/articles`, {
      data: {
        title: 'Tech Article',
        content: 'Content',
        category: 'technology',
        authorEmail: 'tech@example.com',
      },
    });

    await request.post(`${BASE_URL}/articles`, {
      data: {
        title: 'Design Article',
        content: 'Content',
        category: 'design',
        authorEmail: 'design@example.com',
      },
    });

    // Filter by category
    const response = await request.get(`${BASE_URL}/articles?category=technology`);
    const data = await response.json();
    expect(data.success).toBe(true);
    // All returned articles should be in technology category
    expect(data.data.every((a: any) => a.category === 'technology')).toBe(true);
  });

  test('should get a specific article', async ({ request }) => {
    // Create an article
    const createResponse = await request.post(`${BASE_URL}/articles`, {
      data: {
        title: 'Get Test Article',
        content: 'Content',
        category: 'test',
        authorEmail: 'get@example.com',
      },
    });

    const created = await createResponse.json();
    const articleId = created.data.id;

    // Get the article
    const getResponse = await request.get(`${BASE_URL}/articles/${articleId}`);
    expect(getResponse.status()).toBe(200);
    const data = await getResponse.json();
    expect(data.success).toBe(true);
    expect(data.data.id).toBe(articleId);
    expect(data.data.title).toBe('Get Test Article');
  });

  test('should return 404 for non-existent article', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/articles/non-existent-id`);
    expect(response.status()).toBe(404);
    const data = await response.json();
    expect(data.success).toBe(false);
  });

  test('should update an article', async ({ request }) => {
    // Create an article
    const createResponse = await request.post(`${BASE_URL}/articles`, {
      data: {
        title: 'Original Title',
        content: 'Original content',
        category: 'test',
        authorEmail: 'update@example.com',
      },
    });

    const created = await createResponse.json();
    const articleId = created.data.id;

    // Update the article
    const updateResponse = await request.put(`${BASE_URL}/articles/${articleId}`, {
      data: {
        title: 'Updated Title',
        tags: ['updated'],
      },
    });

    expect(updateResponse.status()).toBe(200);
    const data = await updateResponse.json();
    expect(data.success).toBe(true);
    expect(data.data.title).toBe('Updated Title');
    expect(data.data.tags).toContain('updated');
  });

  test('should submit article for review', async ({ request }) => {
    // Create an article
    const createResponse = await request.post(`${BASE_URL}/articles`, {
      data: {
        title: 'Submit Test Article',
        content: 'Content',
        category: 'test',
        authorEmail: 'submit@example.com',
      },
    });

    const created = await createResponse.json();
    const articleId = created.data.id;

    // Submit for review
    const submitResponse = await request.post(`${BASE_URL}/articles/${articleId}/submit`);
    expect(submitResponse.status()).toBe(200);
    const data = await submitResponse.json();
    expect(data.success).toBe(true);
    expect(data.data.status).toBe('pending');
  });

  test('should get article status', async ({ request }) => {
    // Create an article
    const createResponse = await request.post(`${BASE_URL}/articles`, {
      data: {
        title: 'Status Test Article',
        content: 'Content',
        category: 'test',
        authorEmail: 'status@example.com',
      },
    });

    const created = await createResponse.json();
    const articleId = created.data.id;

    // Submit for review
    await request.post(`${BASE_URL}/articles/${articleId}/submit`);

    // Get status
    const statusResponse = await request.get(`${BASE_URL}/articles/${articleId}/status`);
    expect(statusResponse.status()).toBe(200);
    const data = await statusResponse.json();
    expect(data.success).toBe(true);
    expect(data.data.status).toBeDefined();
    expect(data.data.submittedAt).toBeDefined();
  });

  test('should get platform configuration', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/config`);
    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data.success).toBe(true);
    expect(data.data.maxArticleLength).toBeDefined();
    expect(data.data.maxTagsPerArticle).toBeDefined();
  });

  test('should get security configuration', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/config/security`);
    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data.success).toBe(true);
    expect(data.data.minContentSecurityScore).toBeDefined();
    expect(data.data.analysisTimeoutMs).toBeDefined();
    expect(data.data.securityAnalysisEnabled).toBeDefined();
  });

  test('should update security configuration', async ({ request }) => {
    const response = await request.put(`${BASE_URL}/config/security`, {
      data: {
        minContentSecurityScore: 0.8,
        analysisTimeoutMs: 45000,
        securityAnalysisEnabled: false,
      },
    });

    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data.success).toBe(true);
    expect(data.data.minContentSecurityScore).toBe(0.8);
    expect(data.data.analysisTimeoutMs).toBe(45000);
    expect(data.data.securityAnalysisEnabled).toBe(false);
  });

  test('should return validation error for invalid input', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/articles`, {
      data: {
        title: '',
        content: 'Content',
        category: 'test',
        authorEmail: 'invalid',
      },
    });

    expect(response.status()).toBe(400);
    const data = await response.json();
    expect(data.success).toBe(false);
    expect(data.error.code).toBe('VALIDATION_ERROR');
  });
});