import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true,
    strictPort: true,
    proxy: {
      '/live-api': {
        target: 'https://deploytest-400542225228.asia-south1.run.app',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/live-api/, ''),
      },
      '/local-api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/local-api/, ''),
      },
    },
  },
  preview: {
    port: 3000,
    host: true,
    strictPort: true,
  },
});
