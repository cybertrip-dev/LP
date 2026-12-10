// 公開中のアプリを、ビルドのときに App Store の公開 API から取る。
// App Store に出ているものだけが並ぶので、準備中・開発中のアプリは何もしなくても載らない。
// 取れなかったときはビルドを止める（デプロイされず、前の版のまま残る）。

const ARTIST_ID = 6774241629; // App Store の開発元「CYBERTRIP, INC.」

export interface StoreApp {
  id: number;
  /** 名前の本体（例: "MindForge"） */
  name: string;
  /** 名前の後半（例: "Daily Puzzles"）。無いこともある */
  tagline?: string;
  /** App Store のページ */
  url: string;
  /** 512px のアイコン */
  icon: string;
  /** 初回公開日（YYYY-MM-DD） */
  released: string;
}

interface LookupResult {
  wrapperType?: string;
  kind?: string;
  artistId?: number;
  trackId: number;
  trackName: string;
  trackViewUrl: string;
  artworkUrl512: string;
  releaseDate: string;
}

const cache = new Map<string, Promise<StoreApp[]>>();

/** 日本語ページは日本の App Store、英語ページは米国の App Store から取る */
export function getApps(lang: 'ja' | 'en'): Promise<StoreApp[]> {
  const country = lang === 'en' ? 'us' : 'jp';
  let apps = cache.get(country);
  if (!apps) {
    apps = load(country);
    cache.set(country, apps);
  }
  return apps;
}

async function load(country: string): Promise<StoreApp[]> {
  const url = `https://itunes.apple.com/lookup?id=${ARTIST_ID}&entity=software&country=${country}&limit=200`;
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as { results?: LookupResult[] };
      const apps = (body.results ?? [])
        .filter((r) => r.wrapperType === 'software' && r.kind === 'software' && r.artistId === ARTIST_ID)
        .map(toApp)
        .sort((a, b) => b.released.localeCompare(a.released) || b.id - a.id);
      if (apps.length === 0) throw new Error('アプリが0件');
      return apps;
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, attempt * 3000));
    }
  }
  throw new Error(`App Store からアプリの一覧を取れませんでした（country=${country}）: ${String(lastError)}`);
}

function toApp(r: LookupResult): StoreApp {
  const url = new URL(r.trackViewUrl);
  url.search = '';
  return {
    id: r.trackId,
    ...splitName(r.trackName),
    url: url.toString(),
    icon: r.artworkUrl512,
    released: r.releaseDate.slice(0, 10),
  };
}

/** "MindForge: Daily Puzzles" や "RUSH-HOUR RELAY 信号読み横断アクション" を、名前と副題に分ける */
export function splitName(full: string): { name: string; tagline?: string } {
  const separated = full.match(/^(.+?)(?:\s+[-–—]\s+|:\s+)(.+)$/);
  if (separated) return { name: separated[1].trim(), tagline: separated[2].trim() };
  const mixed = full.match(/^([\x20-\x7E]+?)\s+([^\x00-\x7F].*)$/);
  if (mixed) return { name: mixed[1].trim(), tagline: mixed[2].trim() };
  return { name: full.trim() };
}
