/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

// GitHub Pages proje sitesi: https://<kullanici>.github.io/kemirgen-anatomi/
export default defineConfig({
  base: '/kemirgen-anatomi/',
  build: {
    target: 'es2022',
    sourcemap: false,
    // three.js parçası (~640 kB) yalnızca 3D sayfasında tembel yüklenir.
    chunkSizeWarningLimit: 700,
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
