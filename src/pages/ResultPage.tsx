import { Navigate, useNavigate } from 'react-router-dom'
import { GardenScene } from '@/components/GardenScene'
import { Button } from '@/components/ui/button'
import { useSession } from '@/session/SessionLayout'

export function ResultPage() {
  const { results, isDemo, plan, to } = useSession()
  const navigate = useNavigate()
  if (!results) return <Navigate to="/" replace />

  const bloomed = results.filter((result) => result.achieved).length
  const buds = results.length - bloomed

  return (
    <main className="mx-auto flex min-h-dvh max-w-[1000px] flex-col justify-center gap-6 px-4 py-6 text-center">
      <h1 className="text-[2rem] md:text-5xl">
        {bloomed > 0 ? `花が${bloomed}輪咲きました` : 'つぼみがつきました'}
      </h1>
      <GardenScene flowers={results} className="h-64 rounded-3xl border-2 border-border md:h-96" />
      <p className="text-lg md:text-xl">
        {bloomed > 0 && buds > 0 && `つぼみも${buds}つあります。`}
        お疲れさまでした。
      </p>
      {isDemo && <p className="text-muted-foreground">お試しのため、花畑カレンダーには残しません。</p>}
      <div className="grid gap-3 md:grid-cols-3">
        <Button className="md:order-2" onClick={() => navigate(plan.gameId ? '/games' : to('/prepare'))}>つぎの人へ</Button>
        <Button className="md:order-1" variant="secondary" onClick={() => navigate(to('/play'))}>同じ人でもう一度</Button>
        <Button className="md:order-3" variant="outline" onClick={() => navigate(plan.gameId ? '/games' : '/')}>おわる</Button>
      </div>
    </main>
  )
}
