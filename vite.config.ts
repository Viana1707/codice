/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { obsidianSyncPlugin } from './vite-plugin-obsidian-sync';

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), obsidianSyncPlugin()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
});
