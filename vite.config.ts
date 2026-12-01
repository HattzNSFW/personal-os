import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// VITE_BASE_PATH permite publicar em usuario.github.io/repo/ sem alterar código.
const base = process.env.VITE_BASE_PATH || '/personal-os/';

export default defineConfig({
  base,
  plugins: [react()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
  },
});
