import React, { useEffect, useRef, useState } from 'react'
import { X, Check, SlidersHorizontal } from 'lucide-react'
import { topics, birthInfo, key } from './model'

export function IconButton({ label, children, className = '', ...rest }) {
  return (
    <button type="button" className={'icon ' + className} title={label} aria-label={label} {...rest}>
      {children}
    </button>
  )
}
export function Modal({ title, close, children }) {
  const ref = useRef()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialogBody">
        <div className="row spread modalTitle">
          <h2>{title}</h2>
          <IconButton label="Закрыть" onClick={close}>
            <X />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Profile({ profile, save }) {
  const [form, set] = useState(profile)
  const [error, warn] = useState('')
  const info = birthInfo(form.birth)
  const patch = (p) => set({ ...form, ...p })
  const [clean, clear] = useState(false)
  const interests = form.interests
  return (
    <form
      className="stack"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (!form.name.trim()) return warn('Введите имя')
        if (info.error) return warn(info.error)
        save(
          {
            ...form,
            name: form.name.trim(),
            demo: profile.demo && !clean && form.name === profile.name && form.birth === profile.birth,
          },
          clean,
        )
      }}
    >
      {profile.demo && (
        <div className="note">
          Сейчас открыт демопрофиль. Введите свои данные, чтобы создать личный профиль.
        </div>
      )}
      <label>
        Имя
        <input
          value={form.name}
          maxLength="36"
          onChange={(e) => {
            patch({ name: e.target.value })
            warn('')
          }}
        />
      </label>
      <label>
        Дата рождения
        <input
          type="date"
          min="1900-01-01"
          max={key()}
          value={form.birth}
          onChange={(e) => {
            patch({ birth: e.target.value })
            warn('')
          }}
        />
        <span className={info.error ? 'error' : 'accent'}>{info.label || info.error}</span>
      </label>
      <fieldset>
        <legend>Мои интересы</legend>
        <div className="tags">
          {topics.map((t) => {
            const active = interests.includes(t)
            return (
              <button
                key={t}
                type="button"
                className="tag"
                aria-pressed={active}
                onClick={() =>
                  patch({ interests: active ? interests.filter((i) => i !== t) : [...interests, t] })
                }
              >
                {active && <Check size={15} />}
                {t}
              </button>
            )
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend>Что важнее в ленте</legend>
        <div className="tags">
          {['Разные темы', 'Свежие новости'].map((l, i) => (
            <button
              type="button"
              key={l}
              className="tag"
              aria-pressed={form.mix === !i}
              onClick={() => patch({ mix: !i })}
            >
              {l}
            </button>
          ))}
        </div>
      </fieldset>
      {profile.demo && (
        <label className="row tick">
          <input type="checkbox" checked={clean} onChange={(e) => clear(e.target.checked)} />
          Убрать примеры привычек и их отметки
        </label>
      )}
      <small>
        Данные хранятся только в этом браузере. Дата рождения нужна для возраста и знака зодиака.
      </small>
      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}
      <button className="primary">Сохранить профиль</button>
    </form>
  )
}
export function Settings({ hidden, update, open }) {
  const tiles = {
    calendar: 'Календарь',
    habits: 'Привычки',
    quote: 'Установка дня',
    games: 'Развлечения',
    news: 'Новости',
  }
  return (
    <div className="stack">
      <p>Выберите, какие плитки показывать на главной.</p>
      {Object.entries(tiles).map(([id, name]) => (
        <button
          key={id}
          role="switch"
          aria-checked={!hidden.includes(id)}
          className="row spread setting"
          onClick={() =>
            update({ hidden: hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id] })
          }
        >
          {name}
          <span />
        </button>
      ))}
      <button className="soft" onClick={() => open('profile')}>
        <SlidersHorizontal />
        Профиль и интересы
      </button>
      <button className="textbtn" onClick={() => open('reset')}>
        Сбросить все данные
      </button>
    </div>
  )
}
