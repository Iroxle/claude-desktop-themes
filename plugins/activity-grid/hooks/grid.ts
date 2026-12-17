// The grid itself: a year of days as an SVG, a column a week, Monday at the top, the newest week at the right.

export type Activity = {
  // what a day's number counts
  unit: 'prompts' | 'sessions'
  // a day as `2026-12-17`, in the computer's own time, to its count
  days: ReadonlyMap<string, number>
}

const STEP = 13, SIDE = 10, LEFT = 26, TOP = 16, WEEKS = 53
const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez']
const DAY = 86400000
// no use, then four strengths of green, as the contribution graph of GitHub's dark theme has them
const SHADES = ['#8080802b', '#0e4429', '#006d32', '#26a641', '#39d353']

export const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

// The days the grid covers, oldest first: whole weeks, the last of them the week of `now`
export const span = (now: number) => {
  const today = new Date(now)
  const noon = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12).getTime()
  // (Monday is day 0 of a column)
  const weekday = (today.getDay() + 6) % 7
  const first = noon - (weekday + (WEEKS - 1) * 7) * DAY

  return Array.from({ length: (WEEKS - 1) * 7 + weekday + 1 }, (_, i) => new Date(first + i * DAY))
}

export const total = (activity: Activity, now: number) =>
  span(now).reduce((sum, date) => sum + (activity.days.get(dayKey(date)) ?? 0), 0)

export const grid = (activity: Activity, now: number) => {
  const dates = span(now)
  const most = Math.max(1, ...dates.map(date => activity.days.get(dayKey(date)) ?? 0))
  let cells = '', months = '', lastMonth = -1

  dates.forEach((date, i) => {
    const week = Math.floor(i / 7), weekday = i % 7
    const count = activity.days.get(dayKey(date)) ?? 0
    // (a day with any use is never drawn as a day with none)
    const shade = count === 0 ? 0 : Math.max(1, Math.ceil(count / most * 4))
    cells += `<rect x="${LEFT + week * STEP}" y="${TOP + weekday * STEP}" width="${SIDE}" height="${SIDE}" rx="2" fill="${SHADES[shade]}"/>`

    if (weekday === 0 && date.getMonth() !== lastMonth) {
      // (a month's name stands over the first whole week of it that is drawn)
      if (week < WEEKS - 2) months += `<text x="${LEFT + week * STEP}" y="10">${MONTHS[date.getMonth()]}</text>`
      lastMonth = date.getMonth()
    }
  })
  const days = ['Mo', 'Mi', 'Fr'].map((name, i) => `<text x="0" y="${TOP + i * 2 * STEP + 9}">${name}</text>`).join('')
  const width = LEFT + WEEKS * STEP, height = TOP + 7 * STEP + 18
  const legendAt = width - 5 * STEP - 62
  const legend = `<text x="${legendAt - 4}" y="${height - 4}" text-anchor="end">Weniger</text>`
    + SHADES.map((color, i) => `<rect x="${legendAt + i * STEP}" y="${height - 13}" width="${SIDE}" height="${SIDE}" rx="2" fill="${color}"/>`).join('')
    + `<text x="${legendAt + 5 * STEP + 2}" y="${height - 4}">Mehr</text>`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
    + `<style>text{font-family:sans-serif;font-size:10px;fill:#8b949e}</style>${months}${days}${cells}${legend}</svg>`
}
