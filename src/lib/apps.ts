// 公開中のアプリを、ビルドのときに App Store の公開 API から取る。
// App Store に出ているものだけが並ぶので、準備中・開発中のアプリは何もしなくても載らない。
// 取れなかったときはビルドを止める（デプロイされず、前の版のまま残る）。
// 英語ページも日本語ページも、どちらかの国でしか出していないアプリまで全部並べる。

const ARTIST_ID = 6774241629; // App Store の開発元「CYBERTRIP, INC.」

// App Store に出ていても、一覧に載せないアプリ（App Store の ID）。
// 完成度を上げるまで、オーナーの判断で外している（2026-12-11）。載せるときは行を消す。
const HIDDEN = new Set<number>([
  6793910050, // RUSH-HOUR RELAY
]);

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

interface Source {
  /** App Store の国 */
  country: 'jp' | 'us';
  /** 名前の言語。無ければその国の既定 */
  lang?: 'en_us';
}

// その言語の国のストアを基本に、もう一方の国だけで出しているアプリを足す。
// 英語ページの Oriru のように、日本だけで配信しているアプリは、日本のストアの英語名で載せる。
const SOURCES: Record<'ja' | 'en', [Source, Source]> = {
  ja: [{ country: 'jp' }, { country: 'us' }],
  en: [{ country: 'us' }, { country: 'jp', lang: 'en_us' }],
};

const cache = new Map<string, Promise<StoreApp[]>>();

export async function getApps(lang: 'ja' | 'en'): Promise<StoreApp[]> {
  const [primary, secondary] = await Promise.all(SOURCES[lang].map(loadCached));
  if (primary.length === 0) throw new Error(`App Store のアプリが0件（${SOURCES[lang][0].country}）`);
  const seen = new Set(primary.map((app) => app.id));
  return [...primary, ...secondary.filter((app) => !seen.has(app.id))]
    .filter((app) => !HIDDEN.has(app.id))
    .sort((a, b) => b.released.localeCompare(a.released) || b.id - a.id);
}

function loadCached(source: Source): Promise<StoreApp[]> {
  const key = `${source.country}:${source.lang ?? ''}`;
  let apps = cache.get(key);
  if (!apps) {
    apps = load(source);
    cache.set(key, apps);
  }
  return apps;
}

// どのアプリを出しているかは開発元で引き、名前・アイコンはアプリの ID で引き直す。
// 開発元で引いた結果は、名前やアイコンを変えたあとも古いままのことがあるため
// （2026-12-17、HIVEBREAKER 2.0.0 が日本のストアだけ旧名・旧アイコンで返ってきた）。
async function load({ country, lang }: Source): Promise<StoreApp[]> {
  const store = `country=${country}${lang ? `&lang=${lang}` : ''}`;
  const listed = await lookup(`id=${ARTIST_ID}&entity=software&limit=200&${store}`, country);
  if (listed.length === 0) return [];
  const ids = listed.map((r) => r.trackId).join(',');
  return (await lookup(`id=${ids}&${store}`, country)).map(toApp);
}

async function lookup(query: string, country: string): Promise<LookupResult[]> {
  const url = `https://itunes.apple.com/lookup?${query}`;
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as { results?: LookupResult[] };
      return (body.results ?? []).filter(
        (r) => r.wrapperType === 'software' && r.kind === 'software' && r.artistId === ARTIST_ID,
      );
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
