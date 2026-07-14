import { defineConfig } from 'vitest/config';

// Standalone vitest config: vite.config.ts sets root to ./client for the site
// build, which would break test discovery if vitest fell back to it.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
