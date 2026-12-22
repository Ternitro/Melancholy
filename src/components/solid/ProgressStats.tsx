import { createSignal, onCleanup, onMount } from 'solid-js'

interface Stats {
  dayOfYear: number
  year: number
  today: number
  yearRaw: number
  todayRaw: number
}

function getStats(): Stats {
  const now = new Date()
  const yearStart = new Date(now.getFullYear(), 0, 1)
  const nextYear = new Date(now.getFullYear() + 1, 0, 1)
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  const yearRaw = ((now.getTime() - yearStart.getTime()) / (nextYear.getTime() - yearStart.getTime())) * 100
  const todayRaw = ((now.getTime() - dayStart.getTime()) / (dayEnd.getTime() - dayStart.getTime())) * 100
  return {
    dayOfYear: Math.floor((dayStart.getTime() - yearStart.getTime()) / 86_400_000) + 1,
    year: Math.round(yearRaw),
    today: Math.round(todayRaw),
    yearRaw,
    todayRaw,
  }
}

const clamp = (value: number) => Math.max(0, Math.min(100, value))

export default function ProgressStats() {
  const [stats, setStats] = createSignal<Stats>(getStats())

  onMount(() => {
    const timer = window.setInterval(() => setStats(getStats()), 30_000)
    onCleanup(() => window.clearInterval(timer))
  })

  return (
    <div class="progress-stats" role="group" aria-label="时间进度">
      <div class="progress-stat progress-stat--day">
        <div>
          <strong>{stats().dayOfYear}</strong>
          <span>今年第几天</span>
        </div>
        <span class="progress-stat__bar" style={{ '--progress': `${clamp(stats().yearRaw).toFixed(1)}%` }} />
      </div>
      <div class="progress-stat">
        <div>
          <strong>{stats().year}%</strong>
          <span>年度</span>
        </div>
        <span class="progress-stat__bar" style={{ '--progress': `${clamp(stats().yearRaw).toFixed(1)}%` }} />
      </div>
      <div class="progress-stat">
        <div>
          <strong>{stats().today}%</strong>
          <span>今日</span>
        </div>
        <span class="progress-stat__bar" style={{ '--progress': `${clamp(stats().todayRaw).toFixed(1)}%` }} />
      </div>
    </div>
  )
}
