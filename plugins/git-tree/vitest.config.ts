import { defineConfig } from 'vitest/config';

// Tests use the real plugin SDK test harness (`@zana-ai/zcc-plugin-sdk/testing`), which CI links
// from `.zana-sdk`, so no SDK stub alias is needed here.
export default defineConfig({
  test: {
    environment: 'node',
    testTimeout: 15_000,
    // Node 25+ defines a global `localStorage` that hides jsdom's; turn it off so both behave alike.
    execArgv: ['--no-experimental-webstorage'],
    include: ['src/__tests__/**/*.test.ts', 'src/__tests__/**/*.test.tsx'],
    coverage: {
      provider: 'v8',
      include: ['server.ts', 'app.tsx', 'src/**/*.ts', 'src/**/*.tsx'],
      exclude: ['src/__tests__/**']
    }
  }
});
