import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@zana-ai/zcc-plugin-sdk/app': fileURLToPath(
        new URL('./src/__tests__/sdk-app-stub.ts', import.meta.url)
      )
    }
  },
  test: {
    environment: 'node',
    include: ['src/__tests__/**/*.test.ts', 'src/__tests__/**/*.test.tsx'],
    coverage: {
      provider: 'v8',
      include: ['server.ts', 'app.tsx', 'src/shared/**/*.ts', 'src/server/**/*.ts', 'src/app/**/*.ts', 'src/app/**/*.tsx'],
      exclude: ['src/__tests__/**', 'src/app/SqlEditor.tsx'],
      thresholds: {
        lines: 80,
        statements: 80,
        functions: 80,
        branches: 65
      }
    }
  }
});
