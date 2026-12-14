import React, { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Plus,
  GlassWater,
  Dumbbell,
  BookOpen,
  Footprints,
  Music,
  Heart,
  Leaf,
  Sun,
  ChartNoAxesColumn,
  Trash2,
  Pencil,
} from 'lucide-react'
import { key, date, shift, pretty, upper } from './model'
import { IconButton } from './ui'

const icons = [GlassWater, Dumbbell, BookOpen, Footprints, Music, Heart, Leaf, Sun]
function HabitIcon({ icon }) {
  const Icon = icons[icon]
  return (
    <span className={'habitIcon tone' + icon}>
      <Icon size={19} />
    </span>
  )
}
export function DayTitle({ day, select, today }) {
  return (
    <div className="row dayTitle">
      <h1>{upper(pretty(day, { weekday: 'long', day: 'numeric', month: 'long' }))}</h1>
      <div className="row dayActions">
        <IconButton label="Предыдущий день" onClick={() => select(shift(day, -1))}>
          <ChevronLeft />
        </IconButton>
        <IconButton label="Следующий день" onClick={() => select(shift(day, 1))}>
          <ChevronRight />
        </IconButton>
        <button className="today" onClick={() => select(today)}>
          Сегодня
        </button>
      </div>
    </div>
  )
}
export function Calendar({ day, today, select, marks }) {
  const [month, change] = useState(day.slice(0, 7) + '-01')
  const first = date(month)
  const start = shift(month, -((first.getDay() + 6) % 7))
  const next = (delta) => key(new Date(first.getFullYear(), first.getMonth() + delta, 1, 12))
  const n = shift(start, 35) < next(1) ? 42 : 35
  return (
    <section className="tile calendar">
      <div className="row spread">
        <h2>
          {upper(pretty(month, { month: 'long' }))} {month.slice(0, 4)}
        </h2>
        <div className="row">
          <IconButton label="Предыдущий месяц" onClick={() => change(next(-1))}>
            <ChevronLeft />
          </IconButton>
          <IconButton label="Следующий месяц" onClick={() => change(next(1))}>
            <ChevronRight />
          </IconButton>
        </div>
      </div>
      <div className="week">
        {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="dates">
        {Array.from({ length: n }, (_, i) => {
          const d = shift(start, i),
            total = marks[d]?.length || 0
          return (
            <button
              key={d}
              aria-label={
                pretty(d, { day: 'numeric', month: 'long', year: 'numeric' }) + ' · Выполнено ' + total
              }
              aria-pressed={day === d}
              aria-current={d === today ? 'date' : undefined}
              className={
                (d.slice(0, 7) !== month.slice(0, 7) ? 'outside ' : '') + (total ? 'marked' : '')
              }
              onClick={() => {
                change(d.slice(0, 7) + '-01')
                select(d)
              }}
            >
              <span>{Number(d.slice(8))}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function Habits({ data, update, open, manage = false }) {
  const { day, habits, marks } = data
  const checked = marks[day] || []
  function toggle(id) {
    const next = checked.includes(id) ? checked.filter((x) => x !== id) : [...checked, id]
    update({ marks: { ...marks, [day]: next } })
  }
  return (
    <section className={'tile habits ' + (manage ? 'full' : '')}>
      <div className="row spread">
        <h2>Мои привычки</h2>
        <div className="row count">
          <span>
            {checked.length} из {habits.length}
          </span>
          {!manage && (
            <IconButton label="История привычек" onClick={() => open('history')}>
              <ChartNoAxesColumn />
            </IconButton>
          )}
        </div>
      </div>
      <progress
        aria-label="Привычки за выбранный день"
        value={checked.length}
        max={habits.length || 1}
      />
      <div className="habitList">
        {!habits.length && <p className="empty">Добавьте первую привычку, чтобы отмечать её по дням.</p>}
        {habits.map((h) => (
          <div className="row" key={h.id}>
            <button
              className="habit row"
              aria-pressed={checked.includes(h.id)}
              onClick={() => toggle(h.id)}
            >
              <HabitIcon icon={h.icon} />
              <span>{h.name}</span>
              <i>{checked.includes(h.id) && <Check size={15} strokeWidth={3} />}</i>
            </button>
            {manage && (
              <IconButton label={'Изменить ' + h.name} onClick={() => open('edit', h)}>
                <Pencil size={17} />
              </IconButton>
            )}
          </div>
        ))}
      </div>
      <div className="row spread addArea">
        <button className="add row" onClick={() => open('add')}>
          <Plus size={19} />
          Добавить привычку
        </button>
        {!manage && habits.length > 4 && (
          <button className="textbtn" onClick={() => open('history')}>
            Все ({habits.length})
          </button>
        )}
      </div>
    </section>
  )
}
export function HabitForm({ data, habit, save, open }) {
  const [name, set] = useState(habit?.name || '')
  const [icon, pick] = useState(habit?.icon ?? 4)
  const [error, warn] = useState('')
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        if (!name.trim()) return warn('Введите название')
        if (
          data.habits.some(
            (h) => h.id !== habit?.id && h.name.toLowerCase() === name.trim().toLowerCase(),
          )
        )
          return warn('Такая привычка уже есть')
        const entry = { id: habit?.id || crypto.randomUUID(), name: name.trim(), icon }
        save(habit ? data.habits.map((h) => (h.id === habit.id ? entry : h)) : [...data.habits, entry])
      }}
    >
      <label>
        Название
        <input
          autoFocus
          maxLength="50"
          placeholder="Например, учить английский"
          value={name}
          onChange={(e) => {
            set(e.target.value)
            warn('')
          }}
        />
      </label>
      <fieldset>
        <legend>Значок</legend>
        <div className="tags icons">
          {icons.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={'Значок ' + (i + 1)}
              aria-pressed={icon === i}
              onClick={() => pick(i)}
            >
              <HabitIcon icon={i} />
            </button>
          ))}
        </div>
      </fieldset>
      <small>Привычка появится во всех днях. Отметки сохраняются отдельно для каждой даты.</small>
      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}
      <button className="primary">{habit ? 'Сохранить' : 'Добавить'}</button>
      {habit && (
        <button type="button" className="textbtn error" onClick={() => open('delete', habit)}>
          <Trash2 size={16} />
          Удалить привычку
        </button>
      )}
    </form>
  )
}
export function History({ data, select }) {
  const { day, habits, marks } = data
  const days = Array.from({ length: 7 }, (_, i) => shift(day, i - 6))
  return (
    <section className="tile history">
      <h2>История за неделю</h2>
      <p>
        {pretty(days[0])} — {pretty(day)} · Выберите дату для просмотра
      </p>
      <div className="histGrid">
        <span />
        {days.map((d) => (
          <button key={d} onClick={() => select(d)}>
            {pretty(d, { weekday: 'short' })}
            <b>{date(d).getDate()}</b>
          </button>
        ))}
        {habits.map((h) => (
          <React.Fragment key={h.id}>
            <span>{h.name}</span>
            {days.map((d) => (
              <button
                key={d}
                aria-label={h.name + ' ' + pretty(d)}
                aria-pressed={!!marks[d]?.includes(h.id)}
                onClick={() => select(d)}
              >
                {marks[d]?.includes(h.id) ? <Check size={16} /> : '·'}
              </button>
            ))}
          </React.Fragment>
        ))}
      </div>
      {!habits.length && <p>Здесь появится история ваших привычек.</p>}
    </section>
  )
}
