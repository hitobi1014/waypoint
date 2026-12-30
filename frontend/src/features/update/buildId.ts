// vite.config.ts 의 define 이 빌드할 때 채운다
declare const __BUILD_ID__: string;

/** 지금 실행 중인 앱의 빌드 */
export const BUILD_ID = __BUILD_ID__;
