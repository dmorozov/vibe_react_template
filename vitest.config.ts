import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    // Use 'node' environment for Playwright integration tests
    // Playwright manages its own browser instances
    environment: 'node',

    // Include integration tests from the tests directory
    include: ['tests/**/*.test.ts', 'tests/**/*.spec.ts'],

    // Global test timeout (integration tests may need more time)
    testTimeout: 30000,

    // Hook timeout for beforeAll/afterAll
    hookTimeout: 30000,

    // Run tests sequentially to avoid port conflicts
    fileParallelism: false,

    // Reporter configuration
    reporters: ['verbose'],

    // Setup file for browser and server management
    setupFiles: ['./tests/setup.ts'],
  },
})
