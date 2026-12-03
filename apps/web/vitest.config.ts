import { defineConfig } from 'vitest/config';

const testEnv = {
  BETTER_AUTH_SECRET: 'test-better-auth-secret-32chars-min',
  BETTER_AUTH_URL: 'http://localhost:3000',
  INTERNAL_JWT_SIGNING_SECRET: 'test-internal-jwt-secret-32chars!',
};

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  test: {
    projects: [
      {
        test: {
          name: 'node',
          environment: 'node',
          include: ['__tests__/**/*.test.ts'],
          env: testEnv,
        },
      },
      {
        esbuild: { jsx: 'automatic' },
        test: {
          name: 'dom',
          environment: 'jsdom',
          include: ['__tests__/**/*.test.tsx'],
          setupFiles: ['./vitest.setup.ts'],
          env: testEnv,
        },
      },
    ],
  },
});
