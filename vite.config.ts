import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {BRAND_DESCRIPTION, BRAND_NAME, BRAND_TAGLINE} from './src/shared/brand';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // The loading screen is plain HTML, so the game's name is written into it here.
      {
        name: 'brand-name-in-html',
        transformIndexHtml: (html: string) =>
          html
            .replaceAll('%BRAND_NAME%', BRAND_NAME)
            .replaceAll('%BRAND_TAGLINE%', BRAND_TAGLINE)
            .replaceAll('%BRAND_DESCRIPTION%', BRAND_DESCRIPTION),
      },
      VitePWA({
        // A new version waits until nobody is in the middle of a game: see src/lib/appUpdate.ts.
        registerType: 'prompt',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: BRAND_NAME,
          short_name: BRAND_NAME,
          description: BRAND_DESCRIPTION,
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'any',
          theme_color: '#0a1c30',
          background_color: '#0a1c30',
          categories: ['games', 'entertainment', 'social'],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,webp,woff2}'],
          // Question pictures are fetched when needed, not all at once when the app installs.
          globIgnores: ['**/photos/**', '**/pictures/**', 'sw-handover.js'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          navigateFallbackDenylist: [/^\/api\//, /^\/auth\//, /^\/ws$/, /^\/(?:robots\.txt|sitemap\.xml|llms\.txt)$/],
          // Lets the page that installed the game save its pictures straight away.
          clientsClaim: true,
          importScripts: ['sw-handover.js'],
          runtimeCaching: [
            {
              // A picture never changes under the same name, so each one is downloaded once.
              urlPattern: /\/(?:photos|pictures)\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'question-pictures',
                // More than all sizes of all pictures together, so none is dropped.
                expiration: {maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 365, purgeOnQuotaError: true},
                plugins: [
                  {
                    // Without internet, a picture whose large copy was never seen is shown from the
                    // small copy saved by src/lib/offlinePictures.ts. This function is copied into
                    // the service worker as text, so it cannot use anything from outside itself.
                    handlerDidError: async ({request}) => {
                      const small = request.url.includes('/photos/') ? '-800.webp' : '-480.webp';
                      return caches.match(request.url.replace(/(-\d+)?\.(webp|jpg)$/, small));
                    },
                  },
                ],
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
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
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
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
