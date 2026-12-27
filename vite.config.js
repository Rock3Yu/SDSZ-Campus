import { defineConfig } from 'vite';

// relative paths, so the build works at any address
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 } });
