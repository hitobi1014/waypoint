import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    // 로컬도 같은 origin 으로 맞춰 세션 쿠키와 XSRF 헤더가 그대로 동작하게 한다.
    // changeOrigin 은 false 여야 백엔드가 Host(localhost:5173)로 GitHub redirect_uri 를 만든다
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: false },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
