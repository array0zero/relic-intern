import { Link } from 'react-router-dom'
import { FlowerIcon } from '@/components/Flower'
import { PoseGuide } from '@/components/PoseGuide'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { POSES } from '@/pose/poses'

export function PosesPage() {
  return (
    <>
      <h1 className="mb-2 text-3xl md:text-4xl">ポーズ一覧</h1>
      <p className="mb-6">どのポーズも、座ったままでできます。一つだけ選んで練習できます。</p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {POSES.map((pose) => (
          <li key={pose.id} className="min-w-0">
            <Card className="flex h-full flex-col">
              <PoseGuide pose={pose.id} className="mx-auto h-52 w-full" />
              <h2 className="mt-3 flex items-center gap-2 text-2xl">
                <FlowerIcon poseId={pose.id} className="size-10 shrink-0" />
                {pose.name}
              </h2>
              <p className="mt-1 mb-4 flex-1">{pose.instruction}。{pose.tip}。</p>
              <Button asChild variant="secondary">
                <Link to={`/prepare?poses=${pose.id}`} aria-label={`${pose.name}を練習する`}>練習する</Link>
              </Button>
            </Card>
          </li>
        ))}
      </ul>
    </>
  )
}
