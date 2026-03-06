import { ContentSecurityService } from './types.js';
import { MockContentSecurityService } from './MockContentSecurityService.js';
import { SecurityServiceWrapper } from './SecurityServiceWrapper.js';
import { store } from '../db/inMemoryStore.js';

/**
 * Factory for obtaining the configured security service.
 * Current options: 'mock' or 'real' (real not implemented yet).
 * Falls back to mock if configuration is missing or invalid.
 */
export class SecurityServiceFactory {
  static createService(): ContentSecurityService {
    const cfg = store.getConfig();
    const type = process.env.SECURITY_SERVICE || 'mock';

    // Basic wrapper configuration
    const wrapperConfig = {
      timeout: 2000,
      retries: 2,
      fallbackScore: cfg.minContentSecurityScore || 0.5,
    };

    let baseService: ContentSecurityService;

    switch (type.toLowerCase()) {
      case 'mock':
      default:
        baseService = new MockContentSecurityService(wrapperConfig);
        break;
    }

    return new SecurityServiceWrapper(baseService, wrapperConfig);
  }
}
