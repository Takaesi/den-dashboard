import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutGrid,
  CircleCheckBig,
  Newspaper,
  Bookmark,
  ChevronDown,
  Settings2,
  Settings,
  Check,
} from 'lucide-react'
import '@fontsource-variable/onest'
import './styles.css'
import { key, birthInfo, initial } from './model'
import { Modal, Settings as Preferences, Profile, IconButton } from './ui'
import { Calendar, DayTitle, Habits, History, HabitForm } from './Planner'
import { Quote, Games, DailyModal } from './Games'
import { News, Weights, Why, useNews } from './News'

const STORE = 'den.profile.v1'
const tabs = [
  ['home', 'Обзор', LayoutGrid],
  ['habits', 'Привычки', CircleCheckBig],
  ['news', 'Новости', Newspaper],
  ['saved', 'Сохранённое', Bookmark],
]
const titles = {
  profile: 'Мой профиль',
  settings: 'Настроить обзор',
  edit: 'Изменить привычку',
  add: 'Новая привычка',
  delete: 'Удалить привычку?',
  quote: 'Установка дня',
  stars: 'Гороскоп',
  tarot: 'Карта Таро',
  dice: 'Кубик',
  weights: 'Как подобраны новости',
  why: 'Почему эта новость?',
  clearVotes: 'Сбросить адаптацию?',
  reset: 'Сбросить все данные?',
}
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE))
    if (saved?.profile && !birthInfo(saved.profile.birth).error && saved.day) return saved
  } catch {
    /* Storage may be disabled in privacy mode. */
  }
  return initial()
}

function App() {
  const [data, set] = useState(restore)
  const [today, setToday] = useState(key)
  const [page, navigate] = useState('home')
  const [popup, show] = useState({})
  const [toast, say] = useState(null)
  const [storageFailed, fail] = useState(false)
  const timer = useRef()
  const news = useNews()
  const { day, profile, marks, habits, hidden, draws } = data
  const info = birthInfo(profile.birth, today)
  const result = draws[day] || {}
  const home = page === 'home',
    planner = page === 'habits'
  const visible = (id) => !hidden.includes(id)
  const { type, item } = popup
  const update = (patch) => set((old) => ({ ...old, ...patch }))
  const close = () => show({})
  const go = (tab) => {
    navigate(tab)
    close()
    window.scrollTo(0, 0)
  }
  function open(type, item) {
    if (type === 'history') return go('habits')
    show({ type, item })
  }
  function notify(message, action) {
    clearTimeout(timer.current)
    say({ message, action })
    timer.current = setTimeout(() => say(null), 3500)
  }
  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify(data))
      fail(false)
    } catch {
      fail(true)
    }
  }, [data])
  useEffect(() => {
    const timer = setInterval(() => setToday(key()), 30000)
    return () => clearInterval(timer)
  }, [])
  const [monthId, sync] = useState(0)
  const select = (day) => {
    update({ day })
    sync((n) => n + 1)
  }
  const dateProps = { day, today, select }
  function without(test) {
    const removed = new Set(habits.filter(test).map((h) => h.id))
    return {
      habits: habits.filter((h) => !removed.has(h.id)),
      marks: Object.fromEntries(
        Object.entries(marks).map(([k, ids]) => [k, ids.filter((id) => !removed.has(id))]),
      ),
    }
  }
  function confirm() {
    if (type === 'delete') update(without((h) => h.id === item.id))
    if (type === 'reset') {
      set(initial())
      go('home')
      sync((n) => n + 1)
    }
    if (type === 'clearVotes') update({ votes: {} })
    close()
    notify(
      {
        delete: 'Привычка удалена',
        reset: 'Демопрофиль восстановлен',
        clearVotes: 'Оценки сброшены, лента пересчитана',
      }[type],
    )
  }
  const header = (
    <header>
      <div className="wrap header row">
        <button className="brand row" onClick={() => go('home')}>
          <img alt="" src="/assets/sun.svg" />
          Мой день
        </button>
        <nav>
          {tabs.map(([id, label, Icon]) => (
            <button
              key={id}
              className="row"
              aria-current={page === id ? 'page' : undefined}
              onClick={() => go(id)}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
        <div className="row account">
          <IconButton label="Настройки" onClick={() => open('settings')}>
            <Settings size={21} />
          </IconButton>
          <button className="row person" aria-label="Мой профиль" onClick={() => open('profile')}>
            {profile.demo ? (
              <img alt="" src="/assets/avatar.svg" />
            ) : (
              <i>{profile.name[0].toUpperCase()}</i>
            )}
            <span>
              {profile.name}
              {profile.demo && <small>Демопрофиль</small>}
            </span>
            <ChevronDown size={16} />
          </button>
        </div>
      </div>
    </header>
  )
  return (
    <>
      {header}
      <main className="wrap">
        {storageFailed && (
          <div role="alert" className="warning note">
            Не удалось сохранить данные. Проверьте доступ к хранилищу браузера.
          </div>
        )}
        {(home || planner) && (
          <>
            <div className="row spread heading">
              <DayTitle {...dateProps} />
              {home && (
                <button className="soft customize" onClick={() => open('settings')}>
                  <Settings2 size={18} />
                  Настроить
                </button>
              )}
            </div>
            {(planner || ['calendar', 'habits', 'quote'].some(visible)) && (
              <div className={'grid top ' + (planner ? 'planning' : '')}>
                {(planner || visible('calendar')) && (
                  <Calendar key={monthId} {...dateProps} marks={marks} />
                )}
                {(planner || visible('habits')) && (
                  <Habits data={data} update={update} open={open} manage={planner} />
                )}
                {home && visible('quote') && <Quote day={day} sign={info.sign} open={open} />}
                {planner && <History data={data} select={select} />}
              </div>
            )}
            {home && visible('games') && <Games result={result} sign={info.sign} open={open} />}
            {home && hidden.length === 5 && (
              <div className="tile blank">
                <h2>Все плитки скрыты</h2>
                <button className="primary" onClick={() => update({ hidden: [] })}>
                  Вернуть плитки
                </button>
              </div>
            )}
          </>
        )}
        {((home && visible('news')) || page === 'news' || page === 'saved') && (
          <News key={page} {...{ data, update, notify, open, news, page }} />
        )}
        <footer>
          <span>Гороскоп, Таро и установка дня — для развлечения.</span>
          {profile.demo && (
            <button className="textbtn" onClick={() => open('profile')}>
              Демопрофиль · Создать свой
            </button>
          )}
        </footer>
      </main>
      {type && (
        <Modal key={type} title={titles[type]} close={close}>
          {type === 'settings' && <Preferences {...{ hidden, update, open }} />}
          {type === 'profile' && (
            <Profile
              profile={profile}
              save={(profile, clean) => {
                update({ profile, ...(clean ? without((h) => h.id.startsWith('demo')) : {}) })
                close()
                notify('Профиль сохранён · Лента пересчитана', 'weights')
              }}
            />
          )}
          {['edit', 'add'].includes(type) && (
            <HabitForm
              data={data}
              habit={item}
              open={open}
              save={(habits) => {
                update({ habits })
                close()
                notify('Привычка сохранена')
                requestAnimationFrame(() => {
                  const list = document.querySelector('.habitList')
                  if (list && type === 'add') list.scrollTop = list.scrollHeight
                })
              }}
            />
          )}
          {['delete', 'clearVotes', 'reset'].includes(type) && (
            <div className="stack">
              <p>
                {type === 'delete'
                  ? '«' + item.name + '» и все её отметки будут удалены.'
                  : type === 'clearVotes'
                    ? 'Оценки статей будут удалены. Ваши интересы и закладки сохранятся.'
                    : 'Профиль, привычки, история, оценки и закладки будут заменены демонстрационными данными.'}
              </p>
              <button className="primary danger" onClick={confirm}>
                {type === 'delete' ? 'Удалить' : 'Сбросить'}
              </button>
              <button className="soft" onClick={close}>
                Отмена
              </button>
            </div>
          )}
          {['stars', 'tarot', 'dice', 'quote'].includes(type) && (
            <DailyModal
              kind={type}
              day={day}
              sign={info.sign}
              result={result}
              setResult={(patch) => update({ draws: { ...draws, [day]: { ...result, ...patch } } })}
            />
          )}
          {type === 'why' && <Why item={item} open={open} />}
          {type === 'weights' && <Weights {...{ data, open, update }} />}
        </Modal>
      )}
      {toast && !type && (
        <div className="toast row" role="status">
          <Check size={18} />
          {toast.message}
          {toast.action && (
            <button
              onClick={() => {
                open(toast.action)
                say(null)
              }}
            >
              Подробнее
            </button>
          )}
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
