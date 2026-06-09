// import { defineConfig } from 'vite';
// import react from '@vitejs/plugin-react';
// import { VitePWA } from 'vite-plugin-pwa';

// export default defineConfig({
//   plugins: [
//     react(),
//     VitePWA({
//       registerType: 'autoUpdate',       // otomatis update SW saat ada versi baru
//       includeAssets: ['logo.png', 'favicon.ico'],
      
//       // Manifest PWA
//       manifest: {
//         name: 'IT Helpdesk E-Ticket',
//         short_name: 'E-Ticket',
//         description: 'IT Support R-Ticket System',
//         theme_color: '#007AFF',
//         background_color: '#F2F2F7',
//         display: 'standalone',
//         orientation: 'portrait-primary',
//         start_url: '/',
//         scope: '/',
//         icons: [
//           {
//             src: '/logo.png',
//             sizes: '192x192',
//             type: 'image/png',
//             purpose: 'any maskable',
//           },
//           {
//             src: '/logo.png',
//             sizes: '512x512',
//             type: 'image/png',
//             purpose: 'any maskable',
//           },
//         ],
//       },

//       // Workbox config — strategi cache
//       workbox: {
//         // Cache API calls dengan network-first
//         runtimeCaching: [
//           {
//             urlPattern: /^https?:\/\/.*\/api\//,
//             handler: 'NetworkFirst',
//             options: {
//               cacheName: 'api-cache',
//               expiration: { maxEntries: 100, maxAgeSeconds: 60 * 5 }, // 5 menit
//               networkTimeoutSeconds: 10,
//             },
//           },
//           {
//             urlPattern: /^https?:\/\/.*\/uploads\//,
//             handler: 'CacheFirst',
//             options: {
//               cacheName: 'uploads-cache',
//               expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 7 }, // 7 hari
//             },
//           },
//         ],
//         // Cache semua asset static
//         globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
//         // Skip API calls dari precache
//         navigateFallback: '/index.html',
//         navigateFallbackDenylist: [/^\/api\//],
//       },

//       // Dev options — aktifkan SW di mode development
//       devOptions: {
//         enabled: true,
//         type: 'module',
//       },
//     }),
//   ],

//   server: {
//     port: 3000,
//     proxy: {
//       '/api':     { target: 'http://localhost:5000', changeOrigin: true },
//       '/uploads': { target: 'http://localhost:5000', changeOrigin: true },
      
//     },
//   },
// });
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo-192.png', 'logo-512.png', 'favicon.ico'],
      manifest: {
        name: 'R-Ticket - Jobs & Maintenance',
        short_name: 'R-Ticket',
        description: 'Jobs Handling & Maintenance Management System',
        theme_color: '#ffffff',
        background_color: '#F2F2F7',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/logo-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/logo-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          // Tambahkan ukuran tambahan agar kompatibel dengan semua perangkat
          {
            src: '/logo-72.png',
            sizes: '72x72',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/logo-96.png',
            sizes: '96x96',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/logo-128.png',
            sizes: '128x128',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/logo-384.png',
            sizes: '384x384',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
      },
      // Tambahkan konfigurasi splash screen
      splash: {
        image: '/splash.png',      // gambar splash screen (pastikan ada di public)
        media: 'screen and (min-width: 320px)',
        dark: {
          image: '/splash-dark.png',
          media: 'screen and (min-width: 320px) and (prefers-color-scheme: dark)',
        },
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  server: {
    port: 3000,
    proxy: {
      '/api':     { target: 'http://localhost:5000', changeOrigin: true },
      '/uploads': { target: 'http://localhost:5000', changeOrigin: true },
    },
  },
});