import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 4000 },
  server: {
    proxy: {
      '/chung-chi': 'http://127.0.0.1:8088',
      '/api': {
        target: 'http://127.0.0.1:8088',
        changeOrigin: true,
        configure(proxy) {
          // Browser requests come from Vite's port, while the API checks that
          // Origin matches its own host. Mark proxied dev requests as same-origin.
          proxy.on('proxyReq', (request) => request.setHeader('origin', 'http://127.0.0.1:8088'));
        },
      },
    },
  },
});
