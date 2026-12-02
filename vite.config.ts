/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

// GitHub Pages proje sitesi: https://<kullanici>.github.io/kemirgen-anatomi/
export default defineConfig({
  base: '/kemirgen-anatomi/',
  build: {
    target: 'es2022',
    sourcemap: false,
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
