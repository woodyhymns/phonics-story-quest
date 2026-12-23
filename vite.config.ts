import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

function swCacheVersionPlugin(): Plugin {
  return {
    name: 'sw-cache-version',
    apply: 'build',
    closeBundle() {
      const swPath = path.resolve('dist/sw.js');
      if (!fs.existsSync(swPath)) return;
      const version = `phonics-story-quest-${Date.now()}`;
      const content = fs.readFileSync(swPath, 'utf8');
      const updated = content.replace(
        /const CACHE_NAME\s*=\s*['"][^'"]+['"];/,
        `const CACHE_NAME = '${version}';`
      );
      fs.writeFileSync(swPath, updated, 'utf8');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), swCacheVersionPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-icons': ['lucide-react'],
          'data-units': ['./src/data/units.ts'],
        },
      },
    },
  },
  server: {
    host: true,
    port: 5173,
  },
});
