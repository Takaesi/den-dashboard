import test from 'node:test'
import assert from 'node:assert/strict'
import { birthInfo, shift, rank, initial, factors, toggleVote } from '../src/model.js'
import { daily } from '../src/daily.js'
import { parseFeed, collect, sources } from '../feeds.mjs'

test('Дата рождения, високосный день и граница знаков', () => {
  const info = (b) => birthInfo(b, '2026-03-20')
  for (const bad of ['', '2026-03-21', '1899-12-01', '2025-02-29', '2020-04-31', '2001-13-01'])
    assert.ok(info(bad).error, bad)
  assert.equal(info('2000-02-29').age, 26)
  assert.equal(info('2000-03-21').age, 25)
  assert.equal(info('2000-03-21').sign, 'Овен')
  assert.equal(info('2000-03-20').sign, 'Рыбы')
  assert.equal(info('1999-12-22').sign, 'Козерог')
  assert.equal(info('2026-03-20').age, 0)
})
test('Соседние даты и переход года', () => {
  assert.equal(shift('2024-03-01', -1), '2024-02-29')
  assert.equal(shift('2025-12-31', 1), '2026-01-01')
})
test('Установка зависит от дня, гороскоп ещё и от знака', () => {
  const current = daily('2026-12-14', 'Лев')
  assert.deepEqual(current, daily('2026-12-14', 'Лев'))
  assert.notEqual(current.quote, daily('2026-12-13', 'Лев').quote)
  assert.notEqual(current.horoscope, daily('2026-12-14', 'Рак').horoscope)
})
const profile = { ...initial().profile, interests: [] }
const now = Date.now()
const first = { link: 'a', topic: 'Наука', time: now }
const second = { link: 'b', topic: 'Спорт', time: now - 3600000 }
const third = { link: 'c', topic: 'Спорт', time: now - 7200000 }
const items = [first, second, third]
test('Выбор темы и оценки меняют порядок, снятие оценки восстанавливает его', () => {
  const order = (v, p = profile) =>
    rank(items, p, v, now)
      .map((i) => i.link)
      .join('')
  assert.equal(order({}), 'abc')
  assert.equal(order({}, { ...profile, interests: ['Спорт'] }), 'bca')
  const liked = toggleVote({}, second, 1)
  assert.equal(order(liked), 'bca')
  assert.equal(order(toggleVote(liked, second, 1)), 'abc')
  assert.equal(order(toggleVote(liked, second, -1)), 'abc')
  assert.equal(rank(items, { ...profile, mix: false }, {}, now)[2].repeat, 2)
  assert.equal(rank(items, profile, {}, now)[2].repeat, 10)
})
test('Вклад всех реакций темы ограничен и обратим', () => {
  let v = {}
  for (let i = 0; i < 5; i++) v = toggleVote(v, { ...first, link: i }, 1)
  assert.equal(factors('Наука', profile, v).reaction, 36)
  assert.equal(factors('Наука', profile, {}).reaction, 0)
})
test('RSS сохраняет оригинал, обрабатывает CDATA и исключает сторонние и опасные ссылки', () => {
  const xml = (link) =>
    '<rss><channel><item><title><![CDATA[Тест &amp; проверка]]></title><link>' +
    link +
    '</link><pubDate>2026-01-01</pubDate><enclosure url="https://media.ixbt.com/a.jpg"/></item></channel></rss>'
  assert.equal(parseFeed(xml('https://www.ixbt.com/test'), sources[0])[0].title, 'Тест & проверка')
  assert.equal(
    parseFeed(xml('https://www.ixbt.com/test'), sources[0])[0].image,
    'https://media.ixbt.com/a.jpg',
  )
  for (const link of ['javascript:alert(1)', 'https://ixbt.com.attacker.invalid/a'])
    assert.equal(parseFeed(xml(link), sources[0]).length, 0)
})
test('Общий сбой, изолированная ошибка и дедупликация при сборе', async () => {
  const fail = () => Promise.reject(Error('offline'))
  assert.equal((await collect(fail)).errors.length, sources.length)
  const partial = await collect((source) => (source === sources[0] ? fail() : [first]))
  assert.equal(partial.errors.length, 1)
  assert.equal(partial.articles.length, 1)
})
