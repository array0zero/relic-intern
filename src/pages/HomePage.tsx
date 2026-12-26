import { Play, Shapes } from 'lucide-react'
import { Link } from 'react-router-dom'
import { GardenScene } from '@/components/GardenScene'
import { Button } from '@/components/ui/button'
import { dayKey } from '@/lib/date'
import { useSessions } from '@/session/useSessions'

export function HomePage() {
  const sessions = useSessions()
  const today = dayKey(new Date())
  const flowers = (sessions ?? [])
    .filter((session) => dayKey(new Date(session.startedAt)) === today)
    .flatMap((session) => session.results)
  const bloomed = flowers.filter((flower) => flower.achieved).length

  return (
    <div className="grid gap-6">
      <section className="overflow-hidden rounded-3xl border-2 border-border bg-card">
        <GardenScene flowers={flowers} className="h-52 md:h-80" />
        <p className="px-5 py-3 text-center font-bold" aria-live="polite">
          {sessions === null
            ? '花畑を見ています'
            : bloomed > 0
              ? `今日はみんなで${bloomed}輪咲きました`
              : '今日の花畑は、これからです'}
        </p>
      </section>

      <section className="flex flex-col items-center gap-5 text-center">
        <h1 className="text-[1.75rem] md:text-[2.4rem]">座ったまま、体を動かして庭を育てましょう</h1>
        <Button asChild size="lg" className="w-full max-w-md">
          <Link to="/prepare"><Play aria-hidden="true" />はじめる</Link>
        </Button>
        <Button asChild variant="secondary" className="w-full max-w-md">
          <Link to="/games"><Shapes aria-hidden="true" />その人に合わせて作る・選ぶ</Link>
        </Button>
        <Button asChild variant="outline" className="w-full max-w-md">
          <Link to="/prepare?mode=demo">カメラなしで試す</Link>
        </Button>
        <p className="max-w-[34em] text-muted-foreground">
          カメラの映像は、この端末の中だけで使います。保存も送信もしません。
        </p>
      </section>
    </div>
  )
}
