import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// 앱 배경색(--px-deep). manifest 의 theme/background 와 index.html 의 theme-color 가 같은 값이어야 한다
const APP_BACKGROUND = '#0a0f1d';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // 자동 새로고침은 입력 중인 내용을 날릴 수 있어서, 사용자가 [업데이트]를 눌러야 반영한다
      registerType: 'prompt',
      // 등록은 PwaUpdatePrompt(useRegisterSW)가 한다
      injectRegister: false,
      // 개발 서버(pnpm dev)에서는 서비스 워커를 끈다. pnpm build && pnpm preview 로 확인한다
      devOptions: { enabled: false },
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Waypoint',
        short_name: 'Waypoint',
        description: '개인용 프로젝트 관리 앱',
        lang: 'ko',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        theme_color: APP_BACKGROUND,
        background_color: APP_BACKGROUND,
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          {
            name: '티켓 추가',
            url: '/tickets/new',
            icons: [
              {
                src: '/icons/icon-192.png',
                sizes: '192x192',
                type: 'image/png',
              },
            ],
          },
        ],
      },
      workbox: {
        // 앱 셸(JS/CSS/HTML/아이콘/폰트)만 미리 캐시한다
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,ico}'],
        // 라우트 이동은 index.html 로 처리하되 /api 는 제외한다 (로그인 리다이렉트 /api/auth/github 포함)
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        // /api 는 어떤 캐시도 쓰지 않고 항상 네트워크로 보낸다 (오래된 데이터 방지)
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
            handler: 'NetworkOnly',
          },
        ],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: {
    port: 5173,
    strictPort: true,
    // 로컬도 같은 origin 으로 맞춰 세션 쿠키와 XSRF 헤더가 그대로 동작하게 한다.
    // changeOrigin 은 false 여야 백엔드가 Host(localhost:5173)로 GitHub redirect_uri 를 만든다
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: false },
    },
  },
  // pnpm build && pnpm preview 로 PWA(설치 버튼, 서비스 워커)를 확인할 때도 개발과 같은 포트/프록시를 쓴다.
  // (개발 서버는 서비스 워커를 끄므로 설치 버튼이 뜨지 않는다. dev 와 preview 는 동시에 못 띄운다)
  preview: {
    port: 5173,
    strictPort: true,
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
