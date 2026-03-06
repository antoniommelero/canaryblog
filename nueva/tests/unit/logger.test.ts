import { describe, it, expect } from 'vitest';
import { logger } from '../../src/utils/logger';

describe('Logger', () => {
  it('should have all log levels', () => {
    expect(logger).toHaveProperty('info');
    expect(logger).toHaveProperty('warn');
    expect(logger).toHaveProperty('error');
    expect(logger).toHaveProperty('debug');
  });
});
