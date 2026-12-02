import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/stroke-lookup/',
  server: {
    port: 4317,
    host: '127.0.0.1',
  },
  preview: {
    port: 4317,
    host: '127.0.0.1',
  },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: '筆劃輸入查詢',
        short_name: '筆劃',
        description: '查詢中文筆劃輸入法鍵序（iPhone / Gboard）',
        lang: 'zh-Hant',
        theme_color: '#0f1419',
        background_color: '#0f1419',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/stroke-lookup/',
        icons: [
          {
            src: 'pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        cacheId: 'stroke-lookup-pwa-v2',
        globPatterns: ['**/*.{js,css,html,ico,svg,png,woff2}'],
        navigateFallback: '/stroke-lookup/index.html',
        navigateFallbackDenylist: [/^\/stroke-lookup\/data\//],
        runtimeCaching: [
          {
            urlPattern: /\/stroke-lookup\/data\/.*\.json$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'stroke-data-v2',
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
});