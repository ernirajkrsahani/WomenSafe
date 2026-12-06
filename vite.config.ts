/// <reference types="vitest" />
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// Strips crossorigin attributes on built script/link tags for reliable Capacitor WebView loading
function removeCrossOriginPlugin(): Plugin {
  return {
    name: 'remove-crossorigin',
    apply: 'build',
    transformIndexHtml(html: string) {
      return html.replace(/ crossorigin(?:="")?/g, '');
    },
  };
}

export default defineConfig(({ command }) => ({
  base: command === 'build' ? './' : '/',
  plugins: [react(), removeCrossOriginPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react_vendor: ['react', 'react-dom'],
          motion_vendor: ['framer-motion'],
          map_vendor: ['leaflet'],
          supabase_vendor: ['@supabase/supabase-js'],
          icons_vendor: ['lucide-react'],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
}));
