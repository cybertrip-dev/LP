// 英語がサイトの標準。英語のページはルート（/）、日本語のページは /ja/ の下に置く。

export type Lang = 'ja' | 'en';

/** その言語のページの URL の頭（英語は ''、日本語は '/ja'） */
export const prefix = (lang: Lang): string => (lang === 'ja' ? '/ja' : '');

/** 同じページの英語版と日本語版のパス（言語の切り替えと hreflang に使う） */
export function localePaths(pathname: string): { en: string; ja: string } {
  const en = pathname === '/ja' || pathname === '/ja/' ? '/' : pathname.startsWith('/ja/') ? pathname.slice(3) : pathname;
  const ja = en === '/' ? '/ja/' : `/ja${en}`;
  return { en, ja };
}
