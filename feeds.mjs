import { XMLParser } from 'fast-xml-parser'

export const sources = [
  ['Технологии', 'iXBT.com', 'https://www.ixbt.com/export/news/rss.xml'],
  ['Наука', 'N + 1', 'https://nplus1.ru/rss'],
  ['Путешествия', 'Лента.ру', 'https://lenta.ru/rss/news/travel'],
  ['Культура', 'Лента.ру', 'https://lenta.ru/rss/news/culture'],
  ['Спорт', 'Лента.ру', 'https://lenta.ru/rss/news/sport'],
  ['Стиль жизни', 'Газета.Ru', 'https://www.gazeta.ru/export/rss/lifestyle.xml'],
]
const parser = new XMLParser({ ignoreAttributes: false, parseTagValue: false, processEntities: false })
const entities = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  laquo: '«',
  raquo: '»',
  mdash: '—',
  ndash: '–',
}
const clean = (str) =>
  String(str || '')
    .replace(/&(#\d+|\w+);/g, (raw, key) =>
      key.startsWith('#') && Number(key.slice(1)) <= 1114111
        ? String.fromCodePoint(Number(key.slice(1)))
        : (entities[key] ?? raw),
    )
    .replace(/\s+/g, ' ')
    .trim()

function address(value, base) {
  if (!value) return null
  try {
    const url = new URL(clean(value), base)
    const domain = new URL(base).hostname.replace(/^www\./, '')
    if (url.protocol === 'http:') url.protocol = 'https:'
    if (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      (url.hostname === domain || url.hostname.endsWith('.' + domain))
    )
      return url.href
  } catch {
    return null
  }
  return null
}
export function parseFeed(xml, [topic, source, base]) {
  if (xml.length > 2000000 || /<!DOCTYPE/i.test(xml)) throw Error('Unsupported feed')
  const rows = parser.parse(xml)?.rss?.channel?.item
  const articles = []
  for (const item of [rows].flat().filter(Boolean)) {
    const link = address(item.link, base)
    const title = clean(item.title)
    const time = Date.parse(item.pubDate)
    const src =
      item['media:thumbnail']?.['@_url'] ||
      item.enclosure?.['@_url'] ||
      item['media:content']?.['@_url'] ||
      String(item.description).match(/<img[^>]+?src=["']([^"']+)/i)?.[1]
    if (link && title && Number.isFinite(time))
      articles.push({ link, title, time, topic, source, image: address(src, base) })
    if (articles.length === 12) break
  }
  return articles
}

async function readFeed(feed) {
  const response = await fetch(feed[2], { signal: AbortSignal.timeout(8000), redirect: 'error' })
  if (!response.ok) throw Error('RSS ' + response.status)
  const bytes = await response.arrayBuffer()
  const xml = new TextDecoder(feed[1] === 'Газета.Ru' ? 'windows-1251' : 'utf-8').decode(bytes)
  const articles = parseFeed(xml, feed)
  if (!articles.length) throw Error('Empty feed')
  return articles
}
export async function collect(read = readFeed) {
  const results = await Promise.allSettled(sources.map(read))
  const unique = new Map(),
    errors = []
  results.forEach((result, i) => {
    if (result.status === 'fulfilled') {
      for (const row of result.value) unique.set(row.link, row)
    } else errors.push(sources[i].slice(0, 2).reverse().join(' · '))
  })
  return { articles: [...unique.values()], errors, updated: Date.now() }
}
let cache, pending
export async function news(force) {
  const age = Date.now() - cache?.updated
  if (age < (force || cache?.errors.length ? 5_000 : 300_000)) return cache
  // Concurrent tabs share one request to each publisher.
  pending ??= collect()
    .then((result) => (cache = result))
    .finally(() => {
      pending = null
    })
  return pending
}
