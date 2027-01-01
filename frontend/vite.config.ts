import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// 앱 배경색(--px-deep). manifest 의 theme/background 와 index.html 의 theme-color 가 같은 값이어야 한다
const APP_BACKGROUND = '#0a0f1d';

// 배포마다 달라지는 값. 실행 중인 앱에 심고 version.json 으로도 내보내, 둘을 비교해 최신인지 판단한다
const BUILD_ID =
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? Date.now().toString(36);

const versionFile = (): Plugin => {
  const source = JSON.stringify({ buildId: BUILD_ID });
  return {
    name: 'version-file',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source });
    },
    // 개발 서버에서도 같은 주소로 응답한다
    configureServer(server) {
      server.middlewares.use('/version.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.end(source);
      });
    },
  };
};

// https://vite.dev/config/
export default defineConfig({
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  plugins: [
    react(),
    tailwindcss(),
    versionFile(),
    VitePWA({
      // 플러그인의 autoUpdate 는 입력 중에도 바로 새로고침한다. 새로고침할 때를 직접 정하려고 prompt 로 둔다
      registerType: 'prompt',
      // 등록은 features/update/appUpdate.ts 가 한다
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
        globIgnores: ['dodoripyo/**'],
        // 라우트 이동은 index.html 로 처리하되 /api 는 제외한다 (로그인 리다이렉트 /api/auth/github 포함)
        navigateFallback: '/index.html',
        // /dodoripyo 는 앱과 별개인 공개 정적 페이지(개인정보처리방침)다
        navigateFallbackDenylist: [/^\/api\//, /^\/dodoripyo\//],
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
