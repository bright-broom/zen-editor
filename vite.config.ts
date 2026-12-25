import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'path';
import type { Plugin } from 'vite';
import { fileURLToPath } from 'url';

const injectPrecacheManifest = (): Plugin => ({
  name: 'inject-precache-manifest',
  apply: 'build',
  async writeBundle() {
    const outDir = path.resolve(__dirname, 'dist');
    const assets = (await readdir(path.join(outDir, 'assets'))).sort().map((f) => `/assets/${f}`);
    const swPath = path.join(outDir, 'sw.js');
    const source = await readFile(swPath, 'utf8');
    const html = await readFile(path.join(outDir, 'index.html'), 'utf8');
    const buildId = createHash('sha256')
      .update(html + assets.join())
      .digest('hex')
      .slice(0, 12);
    await writeFile(
      swPath,
      `self.__PRECACHE_ASSETS__ = ${JSON.stringify(assets)};\n${source.replace('__BUILD_ID__', buildId)}`
    );
  },
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), injectPrecacheManifest()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('.worker') || id.includes('/languages/definitions/')) return;
          if (/node_modules\/(@monaco-editor|monaco-editor)\//.test(id)) {
            return 'monaco';
          }
          if (/node_modules\/(marked|dompurify)\//.test(id)) {
            return 'markdown-vendor';
          }
          if (id.includes('node_modules/@radix-ui')) {
            return 'radix';
          }
          if (id.includes('node_modules/')) {
            return 'vendor';
          }
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    include: ['**/*.{test,spec}.{ts,tsx}'],
    exclude: ['node_modules', 'dist', '.next', 'out'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'dist/',
        '.next/',
        'out/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/types/',
      ],
      thresholds: {
        'lib/utils/security.ts': {
          statements: 50,
          branches: 50,
          functions: 60,
          lines: 50,
        },
        'lib/store/announcer-store.ts': {
          statements: 90,
          branches: 90,
          functions: 90,
          lines: 90,
        },
        'lib/store/search-store.ts': {
          statements: 90,
          branches: 90,
          functions: 90,
          lines: 90,
        },
        'lib/store/split-view-store.ts': {
          statements: 90,
          branches: 80,
          functions: 80,
          lines: 90,
        },
        'lib/store/file-store.ts': {
          statements: 90,
          branches: 75,
          functions: 90,
          lines: 90,
        },
        'lib/store/storage.ts': {
          statements: 70,
          branches: 60,
          functions: 50,
          lines: 70,
        },
        'hooks/platform/use-mobile-detection.ts': {
          statements: 90,
          branches: 90,
          functions: 90,
          lines: 90,
        },
        'hooks/core/use-focus-trap.ts': {
          statements: 50,
          branches: 50,
          functions: 40,
          lines: 50,
        },
      },
    },
  },
});
