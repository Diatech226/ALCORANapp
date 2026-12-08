import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function scannerAssets(): Plugin {
  const model = path.resolve(import.meta.dirname, 'node_modules/@tesseract.js-data/ara/4.0.0_best_int/ara.traineddata.gz');
  const verses = () => JSON.stringify(Array.from({ length: 114 }, (_, index) => {
    const surah = index + 1;
    const data = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, `public/data/surahs/${surah}.json`), 'utf8'));
    return data.ayahs.map(({ n, ar }: { n: number; ar: string }) => ({ surah, verse: n, arabic: ar }));
  }).flat());
  return {
    name: 'quran-scanner-assets',
    configureServer(server) {
      server.middlewares.use('/ocr/ara.traineddata.gz', (_request, response) => {
        response.setHeader('Content-Type', 'application/octet-stream');
        response.end(fs.readFileSync(model));
      });
      server.middlewares.use('/ocr/verses.json', (_request, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.end(verses());
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'ocr/ara.traineddata.gz', source: fs.readFileSync(model) });
      this.emitFile({ type: 'asset', fileName: 'ocr/verses.json', source: verses() });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      scannerAssets(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    optimizeDeps: {
      entries: ['index.html'],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
