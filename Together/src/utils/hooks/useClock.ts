import { useEffect, useState } from 'react'

export function useClock(timeZone: string) {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000)
    return () => clearInterval(id)
  }, [])

  const time = new Intl.DateTimeFormat('es', {
    hour: 'numeric', minute: '2-digit', hour12: true, timeZone,
  }).format(now)

  // Hora local de esa zona como número, para comparar entre relojes
  const offsetMin = (zone: string) => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zone, hourCycle: 'h23',
      year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric',
    }).formatToParts(now)
    const g = (t: string) => Number(parts.find(p => p.type === t)!.value)
    return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute')) / 60000
  }

  return { time, offsetMin: offsetMin(timeZone) }
}