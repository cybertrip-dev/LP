# CyberTrip Corporate Website

https://cybertrip.jp — Astro v6 製の株式会社CyberTrip のコーポレートサイト。英語が標準（`/`）で、日本語は `/ja/` の下。

理念は「人生という旅に、テクノロジーで寄り添う。」。アプリのジャンルで分類しない。

## セットアップ

```bash
npm install
npm run dev     # http://localhost:4321
npm run build   # dist/ に出力（ビルドには App Store への接続が要る）
```

## ページ

| URL | 中身 | 更新のしかた |
|---|---|---|
| `/` | トップ（理念・公開中のアプリ・お知らせ） | アプリとお知らせは自動 |
| `/apps/` | 公開中のアプリ | **自動**（下記） |
| `/philosophy/` | ミッション・ビジョン・社名の由来・大切にしていること | `src/views/Philosophy.astro` |
| `/company/` | 会社概要・創業者・お問い合わせ | `src/views/Company.astro` |
| `/news/` | お知らせ | `src/content/news/` の MD |
| `/notice/` | 公告（決算公告など） | `src/content/news/` の MD（`category: "notice"`）。**URL を変えない** |
| `/privacy/` | 会社全体のプライバシーポリシー | `src/pages/privacy/` |
| `/tokushoho/` | 特定商取引法に基づく表記 | `src/pages/tokushoho/` |

上の URL は英語版。日本語版は `/ja/…` の同じ名前（例: `/ja/company/`）。ページの中身は `src/views/` にあり、日英で同じ部品を使って文言だけを切り替える。言語ごとの URL の決め方は `src/lib/i18n.ts` の1か所。

### アプリの一覧は App Store から自動で作る

- ビルドのときに App Store の公開 API（開発元 ID `6774241629`）から、公開中のアプリの名前・アイコン・リンク・公開日を取る（`src/lib/apps.ts`）。
- 日本語版は日本の App Store、英語版は米国の App Store の名前で並べる。片方の国でしか出していないアプリ（Oriru は日本だけ）も、両方の版に載る。英語版の Oriru は、日本のストアの英語名で載せる。
- App Store に出ていても載せたくないアプリは、`src/lib/apps.ts` の `HIDDEN` に App Store の ID を足す。いまは HIVEBREAKER と RUSH-HOUR RELAY を外している（2026-12-11、完成度を上げるまで）。
- App Store に出ているものだけが並ぶので、準備中・開発中のアプリは何もしなくても載らない。新しく公開したアプリは、翌朝の自動ビルドで載る。
- アイコンはビルド時に取り込み、自サイトから配信する。
- 取れなかったときはビルドが失敗し、デプロイされずに前の版が残る。

### 古い URL の転送

Drift のページと Drift 用の規約類（利用規約・児童安全・外部送信・アカウント削除）は legal リポジトリ（GitHub Pages）へ移した。古い URL は `public/_redirects` で legal の Drift ページへ 301 転送している。Play Console などに登録された URL を壊さないため、転送は消さない。

2026-12-11 に英語を標準にした。それまでの英語ページの URL（`/en/…`）は、同じページ（`/…`）へ 301 で転送している。

## デプロイ

`.github/workflows/deploy.yml`。main への push と、毎朝 6:00（日本時間）の定期実行で、ビルドして Cloudflare にデプロイする。PR ではビルドだけ。

- 公開リポジトリでは、60日間コミットなどが無いと GitHub が定期実行を止める。定期実行のたびにワークフローを有効化し直して、止まらないようにしている（`keepalive` ジョブ）。
- 手動で作り直すときは、Actions の「Build & Deploy to Cloudflare」で「Run workflow」。

## お知らせ・公告の管理

すべて `src/content/news/` 内の **Markdown ファイル**で管理します。
1 ファイルで JA/EN 両方に対応。追加して push するだけで反映されます。
アプリの公開はアプリの一覧に自動で出るので、お知らせには書かない。

### テンプレート生成（Makefile）

```bash
make news    # お知らせのテンプレートを生成
make notice  # 公告のテンプレートを生成
```

実行すると `src/content/news/` に連番付きの MD ファイルが作られ、エディタで開きます。

### お知らせの追加（手動の場合）

`src/content/news/` に MD ファイルを作成：

```markdown
---
title: "オフィスを移転しました"
title_en: "We have moved our office"
date: "2027-01-15"
badge: "News"
badge_en: "News"
summary: "新しいオフィスの住所をお知らせします。"
summary_en: "Here is the address of our new office."
link: "/company/"
link_text: "詳しく見る"
link_text_en: "Learn more"
pinned: false
category: "news"
---
```

### 公告の追加（手動の場合）

同じく `src/content/news/` に MD ファイルを作成：

```markdown
---
title: "第1期決算公告"
title_en: "1st Term Financial Statement"
date: "2027-06-30"
badge: "公告"
badge_en: "Notice"
pinned: false
category: "notice"
---
```

公告の本文は `npm run build` のときに PDF になり、公告ページからリンクされます（`scripts/generate-pdfs.mjs`）。

### 表示先

| `category` | 表示ページ | 用途 |
|---|---|---|
| `"news"` | `/news/`（`/ja/news/`）とトップ | 会社のお知らせ（採用、移転など） |
| `"notice"` | `/notice/`（`/ja/notice/`） | 決算公告、合併公告など法定公告 |

### Frontmatter フィールド

| フィールド | 必須 | 説明 |
|---|---|---|
| `title` | Yes | 日本語テキスト |
| `title_en` | No | 英語版（未指定なら `title` を使用） |
| `date` | Yes | 日付（YYYY-MM-DD）。新しい順にソート |
| `badge` | No | バッジテキスト（例: "News", "公告"） |
| `badge_en` | No | 英語版バッジ |
| `summary` | No | 見出しの下に出す短い説明 |
| `summary_en` | No | 英語版の説明 |
| `link` | No | リンク先パス（日本語版では `/ja` が自動で付く） |
| `link_text` | No | リンクテキスト |
| `link_text_en` | No | 英語版リンクテキスト |
| `pinned` | No | `true` で全ページ上部の帯に表示 |
| `category` | No | `"news"`（デフォルト）または `"notice"` |

### 表示ルール

- 全ページ上部の帯は、`pinned: true` のお知らせがあるときだけ出る（1 件。新しい日付のもの）
- 英語版フィールド（`*_en`）未指定時は日本語版がフォールバック
- **JA/EN で別ファイルを作る必要はない**（1 ファイルで両方管理）

## ディレクトリ構成

```
src/
  components/     # ヘッダー・フッター・アプリの一覧などの部品
  content/news/   # お知らせ・公告の MD ファイル
  layouts/        # Base レイアウト（head・OGP・hreflang）
  lib/            # App Store からの取得（apps.ts）・お知らせの読み込み（news.ts）
  pages/          # URL ごとの入口（日本語版は pages/ja/）
  styles/         # site.css（デザインの全部）
  views/          # 各ページの中身（日英共通）
public/
  _redirects      # 旧 URL の 301 転送
  _headers        # セキュリティヘッダー
  og-image.png    # SNS で共有したときの画像
  app-ads.txt     # AdMob の確認用（消さない）
```
