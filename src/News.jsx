import React, { useEffect, useState } from 'react'
import {
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  Info,
  Bookmark,
  SlidersHorizontal,
  Newspaper,
  Atom,
  Plane,
  Volleyball,
  Drama,
  Monitor,
  Leaf,
  ArrowUpRight,
  RotateCcw,
  ChevronRight,
} from 'lucide-react'
import { topics, rank, factors, toggleVote } from './model'
import { IconButton } from './ui'

const cacheKey = 'den.news.v1'
function cached() {
  try {
    return JSON.parse(localStorage.getItem(cacheKey))
  } catch {
    return null
  }
}
export function useNews() {
  const [feed, set] = useState(() => cached() || { articles: [], updated: 0 })
  const [busy, load] = useState(true)
  async function refresh(force = false) {
    load(true)
    try {
      const response = await fetch('/api/news' + (force ? '?refresh=1' : ''), {
        signal: AbortSignal.timeout(11500),
        cache: 'no-store',
      })
      if (!response.ok) throw Error()
      const next = await response.json()
      if (!next.articles.length && next.errors.length) {
        set((old) => ({ ...old, errors: next.errors, offline: true }))
      } else {
        set(next)
        try {
          localStorage.setItem(cacheKey, JSON.stringify(next))
        } catch {
          /* The feed can work without a cache. */
        }
      }
    } catch {
      set((old) => ({ ...old, offline: true, errors: [] }))
    } finally {
      load(false)
    }
  }
  useEffect(() => {
    refresh()
  }, [])
  return { feed, busy, refresh }
}

const pts = (n) => (n > 0 ? '+' + n : String(n))
const stamp = (time) =>
  new Date(time).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
function Photo({ item }) {
  const [failed, fail] = useState(false)
  const index = topics.indexOf(item.topic)
  const Glyph = [Monitor, Atom, Plane, Drama, Volleyball, Leaf][index] || Newspaper
  return (
    <div className={'placeholder theme' + index}>
      <Glyph size={72} aria-hidden="true" />
      {item.image && !failed && (
        <img
          src={item.image}
          onError={() => fail(true)}
          referrerPolicy="no-referrer"
          loading="lazy"
          alt=""
        />
      )}
    </div>
  )
}
export function News({ data, update, notify, open, news, page }) {
  const { feed, busy, refresh } = news
  const { profile, votes, saved } = data
  const bookmarks = page === 'saved'
  const [filter, choose] = useState('')
  const [limit, more] = useState(8)
  useEffect(() => {
    choose('')
    more(8)
  }, [profile])
  const all = rank(feed.articles, profile, votes, feed.updated)
  const rows = (bookmarks ? saved : all).filter((x) => !filter || x.topic === filter)
  function react(item, value) {
    const changed = toggleVote(votes, item, value)
    const current = factors(item.topic, profile, changed)
    update({ votes: changed })
    notify(item.topic + ' · Вес оценок ' + pts(current.reaction), 'weights')
  }
  return (
    <section className="news">
      <div className="row spread newsTitle">
        <div className="row">
          <h2>{bookmarks ? 'Сохранённое' : 'Новости для вас'}</h2>
          {!bookmarks && (
            <IconButton label="Как подобраны новости" onClick={() => open('weights')}>
              <Info size={19} />
            </IconButton>
          )}
        </div>
        {!bookmarks && (
          <div className="row newsTools">
            <button className="soft" aria-label="Мои интересы" onClick={() => open('profile')}>
              <SlidersHorizontal size={17} />
              Мои интересы
            </button>
            <IconButton
              label="Обновить новости"
              className="soft"
              disabled={busy}
              onClick={() => refresh(true)}
            >
              <RefreshCw size={17} className={busy ? 'rotate' : ''} />
            </IconButton>
          </div>
        )}
      </div>
      {!bookmarks && (
        <div className="tags filter">
          {['', ...topics].map((t) => (
            <button
              key={t}
              className="tag"
              aria-pressed={filter === t}
              onClick={() => {
                choose(t)
                more(8)
              }}
            >
              {t || 'Все'}
            </button>
          ))}
        </div>
      )}
      {!bookmarks && !busy && (feed.offline || !!feed.errors?.length) && (
        <div className="note warning" role="status">
          {feed.offline ? 'Источники новостей недоступны. ' : 'Временно недоступны отдельные ленты. '}
          {feed.errors?.join(', ')}{' '}
          {feed.offline &&
            feed.articles.length > 0 &&
            'Показана последняя копия от ' + stamp(feed.updated) + '. '}
          <button className="textbtn" onClick={() => refresh(true)}>
            Повторить
          </button>
        </div>
      )}
      {!bookmarks && busy && (
        <div className="loading" role="status">
          Обновляем новости…
        </div>
      )}
      {!bookmarks && busy && !feed.articles.length ? (
        <div className="newsGrid">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="skeleton" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="tile blank">
          <Newspaper />
          <h3>{bookmarks ? 'Пока нет сохранённых новостей' : 'Нет публикаций'}</h3>
          <p>
            {bookmarks
              ? 'Нажмите на закладку в карточке новости, чтобы вернуться к ней позже.'
              : filter
                ? 'Попробуйте другую тему или обновите ленту.'
                : 'Здесь появятся материалы из RSS-лент.'}
          </p>
        </div>
      ) : (
        <div className="newsGrid">
          {rows.slice(0, limit).map((item) => {
            const isSaved = saved.some((x) => x.link === item.link)
            const vote = votes[item.link]?.value
            const reason = item.reaction
              ? 'Оценки темы ' + pts(item.reaction)
              : item.interest
                ? 'В ваших интересах'
                : 'Другие темы'
            return (
              <article className="tile article" key={item.link}>
                <div className="photo">
                  <a href={item.link} target="_blank" rel="noreferrer" aria-label={item.title}>
                    <Photo item={item} />
                  </a>
                  <span>{item.topic}</span>
                  <IconButton
                    label={isSaved ? 'Убрать из сохранённых' : 'Сохранить новость'}
                    aria-pressed={isSaved}
                    onClick={() => {
                      const { link, title, time, image, source, topic } = item
                      update({
                        saved: isSaved
                          ? saved.filter((x) => x.link !== link)
                          : [{ link, title, time, image, source, topic }, ...saved],
                      })
                      notify(isSaved ? 'Убрано из сохранённых' : 'Новость сохранена')
                    }}
                  >
                    <Bookmark size={18} fill={isSaved ? 'currentColor' : 'none'} />
                  </IconButton>
                </div>
                <div className="articleBody">
                  <small>
                    {item.source} · {stamp(item.time)}
                  </small>
                  <h3>
                    <a href={item.link} target="_blank" rel="noreferrer">
                      {item.title} <ArrowUpRight size={15} />
                    </a>
                  </h3>
                  {!bookmarks && (
                    <div className="row spread reactions">
                      <button className="textbtn" onClick={() => open('why', item)}>
                        {reason}
                        <ChevronRight size={14} />
                      </button>
                      <div className="row">
                        {[1, -1].map((v, i) => (
                          <IconButton
                            label={i ? 'Не интересно' : 'Интересно'}
                            key={v}
                            aria-pressed={vote === v}
                            onClick={() => react(item, v)}
                          >
                            {i ? <ThumbsDown size={17} /> : <ThumbsUp size={17} />}
                          </IconButton>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
      {rows.length > limit && (
        <button className="soft more" onClick={() => more(limit + 8)}>
          Показать ещё
        </button>
      )}
      {!bookmarks && (
        <button className="textbtn explain" onClick={() => open('weights')}>
          Как работает подборка и как её сбросить
          <ChevronRight size={16} />
        </button>
      )}
    </section>
  )
}
export function Why({ item, open }) {
  const rows = [
    ['Интерес в профиле', item.interest],
    ['Ваши оценки темы', item.reaction],
    ['Оценка самой новости', item.personal],
    ['Свежесть', item.fresh],
    ['Повтор темы', -item.repeat],
    ['Всего', item.score],
  ]
  return (
    <div className="stack">
      <h3>{item.title}</h3>
      <p>
        {item.source} · {item.topic}
      </p>
      <div>
        {rows.map(([t, n]) => (
          <div className="line row spread" key={t}>
            {t}
            <b>{pts(n)}</b>
          </div>
        ))}
      </div>
      <button className="soft" onClick={() => open('weights')}>
        Все темы и оценки
      </button>
    </div>
  )
}
export function Weights({ data, open, update }) {
  const { profile, votes } = data
  return (
    <div className="stack">
      <p>
        За интерес в профиле даём +24. Каждая оценка меняет вес темы на ±12 (до ±36), а самой статьи — на
        ±6. Повторный клик снимает оценку.
      </p>
      <div>
        <div className="weight small">
          <span>Тема</span>
          <span>Профиль</span>
          <span>Оценки</span>
          <span>Итог</span>
        </div>
        {topics.map((t) => {
          const f = factors(t, profile, votes)
          return (
            <div key={t} className="line weight">
              <span>{t}</span>
              <span>{pts(f.interest)}</span>
              <span>{pts(f.reaction)}</span>
              <b>{pts(f.base)}</b>
            </div>
          )
        })}
      </div>
      <p>
        Свежесть даёт до 10 баллов. За каждую более новую публикацию той же темы вычитаем{' '}
        {profile.mix ? 10 : 2} балл{profile.mix ? 'ов' : 'а'}. Режим меняется в профиле.
      </p>
      <details>
        <summary>Мои оценки ({Object.keys(votes).length})</summary>
        {Object.entries(votes).map(([link, v]) => (
          <div className="row line spread" key={link}>
            <small>
              {v.value === 1 ? 'Интересно' : 'Не интересно'} · {v.title}
            </small>
            <button
              className="textbtn"
              onClick={() => update({ votes: toggleVote(votes, { link }, v.value) })}
            >
              Снять
            </button>
          </div>
        ))}
      </details>
      <button disabled={!Object.keys(votes).length} className="soft" onClick={() => open('clearVotes')}>
        <RotateCcw size={17} />
        Сбросить адаптацию
      </button>
    </div>
  )
}
