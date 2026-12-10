import { getCollection, type CollectionEntry } from 'astro:content';

let cache: Promise<CollectionEntry<'news'>[]> | undefined;

/** お知らせと公告を新しい順に返す。空のときに Astro が出す警告がページの数だけ出ないよう、1回だけ読む */
export function getNews(): Promise<CollectionEntry<'news'>[]> {
  cache ??= getCollection('news').then((items) => items.sort((a, b) => b.data.date.localeCompare(a.data.date)));
  return cache;
}
