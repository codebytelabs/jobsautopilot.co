import { defineConfig } from 'vitest/config';

export default defineConfig({
  define: {
    __JA_ALLOW_LOOPBACK_HTTP__: JSON.stringify(true),
  },
  test: {
    environment: 'node',
    include: ['__tests__/**/*.test.ts'],
  },
});