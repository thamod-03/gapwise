import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// GitHub Pages serves the app from /<repo-name>/, so every URL needs this prefix.
const base = '/gapwise/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      // Ask before updating, so a new version never reloads the page mid-edit.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      // The font has to be stored too, or it is missing offline.
      workbox: { globPatterns: ['**/*.{js,css,html,woff2}'] },
      manifest: {
        id: base,
        name: 'Gapwise',
        short_name: 'Gapwise',
        description: 'Exam planner that turns your timetable into a daily study plan.',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#f4f2ee',
        theme_color: '#f4f2ee',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
  },
});
