import { describe, it, expect } from 'vitest';
import { MockContentSecurityService } from '../../src/services/MockContentSecurityService.js';
import { SecurityServiceWrapper } from '../../src/services/SecurityServiceWrapper.js';

describe('MockContentSecurityService', () => {
  const config = { timeout: 1000, retries: 1, fallbackScore: 0.5 };
  it('returns default score when no bad words', async () => {
    const svc = new MockContentSecurityService(config);
    const result = await svc.analyzeContent('This is safe content');
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.isSafe).toBe(true);
  });

  it('penalizes prohibited words', async () => {
    const svc = new MockContentSecurityService(config);
    const result = await svc.analyzeContent('spam spam abuse');
    expect(result.score).toBeLessThan(1);
    expect(result.isSafe).toBe(false);
  });

  it('can be forced to specific score', async () => {
    const svc = new MockContentSecurityService(config);
    svc.setMockScore(0.1);
    const result = await svc.analyzeContent('anything');
    expect(result.score).toBeCloseTo(0.1);
  });

  it('can simulate failure', async () => {
    const svc = new MockContentSecurityService(config);
    svc.enableFailure(true);
    await expect(svc.analyzeContent('test')).rejects.toThrow();
  });
});

describe('SecurityServiceWrapper', () => {
  const baseConfig = { timeout: 50, retries: 2, fallbackScore: 0.2 };
  it('returns analysis from base service', async () => {
    const mock = new MockContentSecurityService(baseConfig);
    const wrapped = new SecurityServiceWrapper(mock, baseConfig);
    const result = await wrapped.analyzeContent('safe');
    expect(result.score).toBeGreaterThanOrEqual(0);
  });

  it('times out if service too slow', async () => {
    const mock = new MockContentSecurityService(baseConfig);
    mock.setDelay(200); // exceed timeout
    const wrapped = new SecurityServiceWrapper(mock, baseConfig);
    const result = await wrapped.analyzeContent('anything');
    // Expect fallback score due to timeout
    expect(result.score).toBe(baseConfig.fallbackScore);
    expect(result.isSafe).toBe(baseConfig.fallbackScore >= 0.7);
  });

  it('retries on failure and then falls back', async () => {
    const mock = new MockContentSecurityService(baseConfig);
    mock.enableFailure(true);
    const wrapped = new SecurityServiceWrapper(mock, baseConfig);
    const result = await wrapped.analyzeContent('test');
    expect(result.score).toBe(baseConfig.fallbackScore);
  });
});
