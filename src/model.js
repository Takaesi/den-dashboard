export const topics = ['Технологии', 'Наука', 'Путешествия', 'Культура', 'Спорт', 'Стиль жизни']
export const signs = [
  'Козерог',
  'Водолей',
  'Рыбы',
  'Овен',
  'Телец',
  'Близнецы',
  'Рак',
  'Лев',
  'Дева',
  'Весы',
  'Скорпион',
  'Стрелец',
]
const boundaries = [20, 19, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22]
const pad = (n) => String(n).padStart(2, '0')
export function key(d = new Date()) {
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
}
// Noon avoids DST transitions near midnight. We never convert calendar keys to UTC.
export const date = (s) => new Date(s + 'T12:00:00')
export function shift(s, days) {
  const d = date(s)
  d.setDate(d.getDate() + days)
  return key(d)
}
export const pretty = (s, options = { day: 'numeric', month: 'long' }) =>
  date(s).toLocaleDateString('ru-RU', options)
export const upper = (s) => s[0].toUpperCase() + s.slice(1)
export function birthInfo(birth, today = key()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || key(date(birth)) !== birth)
    return { error: 'Введите существующую дату рождения' }
  if (birth > today) return { error: 'Дата рождения не может быть в будущем' }
  if (birth < '1900-01-01') return { error: 'Укажите год рождения от 1900' }
  const [year, month, day] = birth.split('-').map(Number)
  const age = Number(today.slice(0, 4)) - year - Number(birth.slice(5) > today.slice(5))
  const sign = signs[(month - 1 + Number(day >= boundaries[month - 1])) % 12]
  const unit = { one: 'год', few: 'года', many: 'лет' }[new Intl.PluralRules('ru').select(age)]
  return { age, sign, label: age + ' ' + unit + ' · ' + sign }
}
export function initial(today = key()) {
  const habits = ['Стакан воды', 'Утренняя зарядка', 'Чтение 20 минут', 'Прогулка'].map((name, i) => ({
    name,
    icon: i,
    id: 'demo' + i,
  }))
  const marks = {}
  for (const days of [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13])
    marks[shift(today, -days)] = habits.slice(0, 2 + (days % 3)).map((h) => h.id)
  return {
    profile: { name: 'Анна', birth: '1998-09-10', interests: topics.slice(0, 4), mix: true, demo: true },
    habits,
    marks,
    draws: {},
    votes: {},
    saved: [],
    hidden: [],
    day: today,
  }
}

export function factors(topic, profile, votes) {
  const values = Object.values(votes).filter((v) => v.topic === topic)
  const plus = values.filter((v) => v.value === 1).length
  const minus = values.length - plus
  const reaction = Math.max(-36, Math.min(36, 12 * (plus - minus)))
  const interest = profile.interests.includes(topic) ? 24 : 0
  return { plus, minus, reaction, interest, base: reaction + interest }
}
export function rank(items, profile, votes, now) {
  const counts = {}
  return [...items]
    .sort((a, b) => b.time - a.time)
    .map((item) => {
      const f = factors(item.topic, profile, votes)
      const hours = Math.max(0, now - item.time) / 3600000
      const fresh = Math.round(Math.max(0, 10 - hours / 4) * 10) / 10
      const repeat = (counts[item.topic] || 0) * (profile.mix ? 10 : 2)
      counts[item.topic] = (counts[item.topic] || 0) + 1
      const personal = (votes[item.link]?.value || 0) * 6
      const score = Math.round((f.base + fresh + personal - repeat) * 10) / 10
      return { ...item, ...f, fresh, repeat, personal, score }
    })
    .sort((a, b) => b.score - a.score || b.time - a.time)
}
export function toggleVote(votes, item, value) {
  const result = { ...votes }
  if (result[item.link]?.value === value) delete result[item.link]
  else result[item.link] = { topic: item.topic, title: item.title, value }
  return result
}
