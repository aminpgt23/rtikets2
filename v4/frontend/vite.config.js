import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      injectRegister: false,

      manifest: {
        name: 'R-Ticket - Jobs & Maintenance',
        short_name: 'R-Ticket',
        description: 'Jobs Handling & Maintenance Management System',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait-primary',
        
        // ✅ TEMA PUTIH
        background_color: '#ffffff',
        theme_color: '#ffffff',
        
        lang: 'id',
        categories: ['productivity', 'utilities'],
        
        icons: [
          {
            src: '/logo-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable', // 'any' untuk icon biasa, 'maskable' untuk adaptive
          },
          {
            src: '/logo-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          // ✅ Icon khusus untuk maskable (dengan padding aman)
          {
            src: '/logo-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable', // Khusus untuk Android adaptive icons
          },
        ],
        
        screenshots: [
          {
            src: '/screenshot-wide.png',
            sizes: '1280x720',
            type: 'image/png',
            form_factor: 'wide',
            label: 'R-Ticket Dashboard',
          },
        ],
        
        shortcuts: [
          {
            name: 'Buat Ticket',
            short_name: 'Ticket',
            url: '/tickets/new',
            icons: [{ src: '/logo-192.png', sizes: '192x192' }],
          },
          {
            name: 'Maintenance',
            short_name: 'Maint',
            url: '/maintenance',
            icons: [{ src: '/logo-192.png', sizes: '192x192' }],
          },
          {
            name: 'Daily Jobs',
            short_name: 'Jobs',
            url: '/daily-jobs',
            icons: [{ src: '/logo-192.png', sizes: '192x192' }],
          },
        ],
      },

      injectManifestOptions: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },

      devOptions: {
        enabled: true,
        type: 'module',
      },

      workbox: {
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
    }),
  ],

  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
});