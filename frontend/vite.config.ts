import { localApi } from './server/dev-api.mjs';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react(),localApi()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy: { '/api': 'http://localhost:8080' } },
  test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'], css: false },
});
