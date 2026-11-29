import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.mjs'],
    globalSetup: ['tests/setup/global-setup.mjs'],
    fileParallelism: false,
    sequence: { concurrent: false },
    testTimeout: 30000,
    hookTimeout: 120000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'mysql://root:root@localhost:3306/sams_test',
      JWT_SECRET: 'sams_test_secret',
      LOGIN_RATE_LIMIT: '1000',
    },
  },
});
