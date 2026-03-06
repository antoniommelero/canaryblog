# setup-project.ps1 - Script para crear estructura del proyecto Express + TypeScript

Write-Host " Iniciando configuración del proyecto..." -ForegroundColor Green

# Crear carpetas
$folders = @(
    "src\utils",
    "src\db",
    "tests\unit",
    "tests\e2e",
    ".vscode"
)

foreach ($folder in $folders) {
    New-Item -ItemType Directory -Path $folder -Force | Out-Null
    Write-Host " Carpeta creada: $folder" -ForegroundColor Cyan
}

# Función para crear archivos con contenido
function Create-File {
    param($path, $content)
    Set-Content -Path $path -Value $content -Encoding UTF8
    Write-Host " Archivo creado: $path" -ForegroundColor Cyan
}

# 1. tsconfig.json
Create-File "tsconfig.json" @'
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
'@

# 2. .gitignore
Create-File ".gitignore" @'
node_modules
dist
.env
.playwright
test-results
*.log
.DS_Store
'@

# 3. CHANGELOG.md
Create-File "CHANGELOG.md" @'
# Changelog

## [1.5.0] - 2024-10-27
### Added
- Initial project setup with Express 4.21 and TypeScript 5.6.
- In-memory database implementation.
- E2E testing with Playwright 1.58.
- Unit testing with Vitest 4.0.
'@

# 4. .vscode/settings.json
Create-File ".vscode\settings.json" @'
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "files.exclude": {
    "**/node_modules": true,
    "**/dist": true
  },
  "playwright.reuseBrowser": true
}
'@

# 5. .vscode/extensions.json
Create-File ".vscode\extensions.json" @'
{
  "recommendations": [
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "ms-vscode.vscode-typescript-next",
    "playwright.playwright-test"
  ]
}
'@

# 6. .vscode/launch.json
Create-File ".vscode\launch.json" @'
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Server",
      "type": "node",
      "request": "launch",
      "cwd": "${workspaceFolder}",
      "runtimeExecutable": "nodemon",
      "runtimeArgs": ["--exec", "node", "--loader", "ts-node/esm", "src/index.ts"],
      "console": "integratedTerminal",
      "env": { "PORT": "3000" }
    },
    {
      "name": "Debug Vitest",
      "type": "node",
      "request": "launch",
      "cwd": "${workspaceFolder}",
      "runtimeExecutable": "npm",
      "runtimeArgs": ["run", "test:unit", "--", "--inspect-brk"],
      "console": "integratedTerminal",
      "skipFiles": ["<node_internals>/**"]
    }
  ]
}
'@

# 7. src/utils/logger.ts
Create-File "src\utils\logger.ts" @'
type LogLevel = 'info' | 'warn' | 'error' | 'debug';

const log = (level: LogLevel, message: string, data?: any) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [${level.toUpperCase()}]: ${message}`, data || '');
};

export const logger = {
  info: (msg: string, data?: any) => log('info', msg, data),
  warn: (msg: string, data?: any) => log('warn', msg, data),
  error: (msg: string, data?: any) => log('error', msg, data),
  debug: (msg: string, data?: any) => log('debug', msg, data),
};
'@

# 8. src/db/inMemoryStore.ts
Create-File "src\db\inMemoryStore.ts" @'
export const store = new Map<string, any>();

export const db = {
  set: (key: string, value: any) => store.set(key, value),
  get: (key: string) => store.get(key),
  delete: (key: string) => store.delete(key),
  clear: () => store.clear(),
};
'@

# 9. src/index.ts
Create-File "src\index.ts" @'
import express from 'express';
import { logger } from './utils/logger.js';
import { db } from './db/inMemoryStore.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (req, res) => {
  logger.info('Root endpoint accessed');
  res.json({ message: 'API v1.5.0 Running', status: 'ok' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy' });
});

app.post('/data', (req, res) => {
  const { key, value } = req.body;
  db.set(key, value);
  logger.debug('Data stored', { key });
  res.json({ success: true });
});

app.listen(PORT, () => {
  logger.info(`Server running on http://localhost:${PORT}`);
});
'@

# 10. vite.config.ts
Create-File "vite.config.ts" @'
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
'@

# 11. playwright.config.ts
Create-File "playwright.config.ts" @'
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30 * 1000,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'npm run build && npm run start',
    url: 'http://localhost:3000',
    timeout: 120 * 1000,
  },
});
'@

# 12. tests/unit/logger.test.ts
Create-File "tests\unit\logger.test.ts" @'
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
'@

# 13. tests/e2e/example.spec.ts
Create-File "tests\e2e\example.spec.ts" @'
import { test, expect } from '@playwright/test';

test('home page loads', async ({ page }) => {
  await page.goto('/');
  const response = await page.textContent('body');
  expect(response).toContain('API v1.5.0 Running');
});
'@


# 14. package.json
Create-File "package.json" @'
{
  "name": "mi-proyecto-web",
  "version": "1.5.0",
  "type": "module",
  "scripts": {
    "dev": "nodemon --exec node --loader ts-node/esm src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "test:unit": "vitest",
    "test:e2e": "playwright test",
    "test": "npm run test:unit && npm run test:e2e"
  },
  "dependencies": {
    "express": "4.21",
    "typescript": "5.6"
  },
  "devDependencies": {
    "@playwright/test": "1.58",
    "@types/express": "4.17",
    "@types/node": "22",
    "vitest": "4.0",
    "concurrently": "^9.0.0",
    "nodemon": "^3.0.0",
    "ts-node": "^10.9.0"
  }
}
'@

#  FINAL CORREGIDO:
Write-Host ""
Write-Host " ¡Proyecto creado exitosamente!" -ForegroundColor Green
Write-Host ""
Write-Host " Siguientes pasos:" -ForegroundColor Yellow
Write-Host "1. Ejecuta: npm install"
Write-Host "2. Ejecuta: npx playwright install"
Write-Host "3. Ejecuta: npm run dev"
Write-Host ""