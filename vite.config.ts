/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { obsidianSyncPlugin } from './vite-plugin-obsidian-sync';

export default defineConfig({
  plugins: [react(), obsidianSyncPlugin()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
});
