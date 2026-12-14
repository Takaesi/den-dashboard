import React, { useState } from 'react'
import { ArrowRight, Info, Sparkles, Dices } from 'lucide-react'
import { daily, tarot } from './daily'
import { pretty } from './model'
import { IconButton } from './ui'

export function Quote({ day, sign, open }) {
  return (
    <section className="quote tile">
      <div className="row spread">
        <h2 className="row">
          <Sparkles size={21} />
          Установка дня
        </h2>
        <IconButton label="Об установке дня · Развлечение" onClick={() => open('quote')}>
          <Info size={18} />
        </IconButton>
      </div>
      <p>{daily(day, sign).quote}</p>
    </section>
  )
}

export function Games({ result, sign, open }) {
  const cards = [
    ['stars', 'Гороскоп', sign + ' · Читать'],
    ['tarot', 'Карта Таро', result.card != null ? tarot[result.card][0] : 'Вытянуть карту'],
    ['dice', 'Кубик', result.roll ? 'Выпало ' + result.roll + ' · Ещё' : 'Бросить кубик'],
  ]
  return (
    <div className="games grid" aria-label="Развлечения">
      {cards.map(([id, title, action]) => (
        <button key={id} className={'game ' + id} onClick={() => open(id)}>
          <span className="art" aria-hidden="true" />
          <strong>{title}</strong>
          <span className="row">
            {action}
            <ArrowRight size={17} />
          </span>
        </button>
      ))}
    </div>
  )
}
function Die({ value }) {
  return (
    <div className="die" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <i
          key={i}
          className={
            ['', '4', '08', '048', '0268', '02468', '023568'][value].includes(String(i)) ? 'pip' : ''
          }
        />
      ))}
    </div>
  )
}
export function DailyModal({ kind, result, setResult, day, sign }) {
  const [shuffling, shuffle] = useState(false)
  const { quote, horoscope } = daily(day, sign)
  const card = tarot[result.card]
  function roll() {
    shuffle(true)
    const value = 1 + Math.floor(Math.random() * 6)
    setResult({ roll: value, count: (result.count || 0) + 1 })
    setTimeout(() => shuffle(false), 450)
  }
  return (
    <div className="daily stack">
      <small>Развлечение · {pretty(day, { day: 'numeric', month: 'long', year: 'numeric' })}</small>
      {kind === 'quote' && (
        <>
          <h3>{quote}</h3>
          <p>
            Короткая фраза для настроения. У каждой даты своя установка, её можно перечитать в календаре.
          </p>
        </>
      )}
      {kind === 'stars' && (
        <>
          <div className="stars">
            <span className="art" />
          </div>
          <h3>{sign}</h3>
          <p>{horoscope}</p>
          <small>Шуточный прогноз зависит от знака в профиле и выбранной даты.</small>
        </>
      )}
      {kind === 'tarot' && (
        <>
          {card ? (
            <>
              <div className="face">{card[2]}</div>
              <h3>{card[0]}</h3>
              <p>{card[1]}</p>
            </>
          ) : (
            <>
              <p>Выберите одну из трёх карт</p>
              <div className="backs">
                {[1, 2, 3].map((i) => (
                  <button
                    key={i}
                    aria-label={'Карта ' + i}
                    onClick={() => setResult({ card: Math.floor(Math.random() * tarot.length) })}
                  >
                    ✦
                  </button>
                ))}
              </div>
            </>
          )}
          <small>
            Одна случайная карта на выбранную дату. Повторное открытие покажет ту же карту. В другой день
            можно выбрать новую.
          </small>
        </>
      )}
      {kind === 'dice' && (
        <>
          <div className={'dice ' + (shuffling ? 'spin' : '')}>
            {result.roll && !shuffling ? <Die value={result.roll} /> : <span className="art" />}
          </div>
          {result.roll && !shuffling && (
            <h3 aria-live="polite">
              Выпало {result.roll} · Бросок №{result.count}
            </h3>
          )}
          <p>
            Бросайте сколько угодно раз. Для каждого дня сохраняются последний результат от 1 до 6 и
            число бросков.
          </p>
          <button className="primary" disabled={shuffling} onClick={roll}>
            <Dices />
            {result.roll ? 'Бросить ещё раз' : 'Бросить кубик'}
          </button>
        </>
      )}
    </div>
  )
}
