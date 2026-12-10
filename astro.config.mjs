// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://cybertrip.jp',
  i18n: {
    defaultLocale: 'ja',
    locales: ['ja', 'en'],
  },
  image: {
    // アプリのアイコンは App Store（mzstatic.com）から、ビルド時に取り込んで自サイトから配信する
    remotePatterns: [{ protocol: 'https', hostname: '**.mzstatic.com' }],
  },
});
