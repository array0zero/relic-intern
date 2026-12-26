import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { FlowerIcon } from '@/components/Flower'
import { GardenScene } from '@/components/GardenScene'
import { Button } from '@/components/ui/button'
import { dayKey } from '@/lib/date'
import { cn } from '@/lib/utils'
import { useSessions } from '@/session/useSessions'
import type { PoseResult } from '@/types'

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

export function GardenPage() {
  const sessions = useSessions()
  const today = new Date()
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [selected, setSelected] = useState(dayKey(today))

  const days = new Map<string, { flowers: PoseResult[]; plays: number }>()
  for (const session of sessions ?? []) {
    const key = dayKey(new Date(session.startedAt))
    const day = days.get(key) ?? { flowers: [], plays: 0 }
    days.set(key, { flowers: [...day.flowers, ...session.results], plays: day.plays + 1 })
  }

  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const count = new Date(year, monthIndex + 1, 0).getDate()
  const isThisMonth = year === today.getFullYear() && monthIndex === today.getMonth()
  const move = (by: number) => setMonth(new Date(year, monthIndex + by, 1))

  const [, selectedMonth, selectedDate] = selected.split('-').map(Number)
  const day = days.get(selected)
  const bloomed = day?.flowers.filter((flower) => flower.achieved).length ?? 0

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.15fr_1fr]">
      <section className="min-w-0">
        <h1 className="mb-4 text-3xl md:text-4xl">花畑カレンダー</h1>
        <div className="mb-3 flex items-center justify-between gap-2">
          <Button variant="outline" className="min-w-0 px-2 text-base whitespace-nowrap md:px-4 [&_svg]:max-md:hidden" onClick={() => move(-1)}>
            <ChevronLeft aria-hidden="true" />前の月
          </Button>
          <h2 className="text-center text-base md:text-2xl" aria-live="polite">{year}年<wbr />{monthIndex + 1}月</h2>
          <Button variant="outline" className="min-w-0 px-2 text-base whitespace-nowrap md:px-4 [&_svg]:max-md:hidden" onClick={() => move(1)} disabled={isThisMonth}>
            次の月<ChevronRight aria-hidden="true" />
          </Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((name) => <p key={name} className="font-bold">{name}</p>)}
          {Array.from({ length: count }, (_, i) => {
            const date = new Date(year, monthIndex, i + 1)
            const key = dayKey(date)
            const flowers = days.get(key)?.flowers
            return (
              <button
                key={key}
                type="button"
                style={i === 0 ? { gridColumnStart: date.getDay() + 1 } : undefined}
                aria-pressed={selected === key}
                aria-label={`${monthIndex + 1}月${i + 1}日${flowers ? '、遊んだ日' : ''}`}
                onClick={() => setSelected(key)}
                className={cn(
                  'flex min-h-[68px] flex-col items-center rounded-xl border-2 pt-1 leading-tight',
                  selected === key ? 'border-primary bg-secondary font-bold' : 'border-border bg-card',
                )}
              >
                {i + 1}
                {flowers && <FlowerIcon poseId={flowers[0].poseId} className="size-8" />}
              </button>
            )
          })}
        </div>
      </section>

      <section className="min-w-0 overflow-hidden rounded-3xl border-2 border-border bg-card" aria-live="polite">
        <GardenScene flowers={day?.flowers ?? []} className="h-60" />
        <div className="p-5">
          <h2 className="text-2xl">{selectedMonth}月{selectedDate}日の花畑</h2>
          <p className="mt-2">
            {day ? `${day.plays}回遊んで、花が${bloomed}輪咲きました。` : 'この日の花は、まだありません。'}
          </p>
        </div>
      </section>
    </div>
  )
}
