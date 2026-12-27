import { defineConfig } from 'vite';

// relative paths, so the build works at any address (GitHub Pages serves it from /SDSZ-Campus/)
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 } });
