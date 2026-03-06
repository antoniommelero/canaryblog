import { test, expect } from '@playwright/test';

test('home page loads', async ({ page }) => {
  await page.goto('/');
  const response = await page.textContent('body');
  expect(response).toContain('API v1.5.0 Running');
});
