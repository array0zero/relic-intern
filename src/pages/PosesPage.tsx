import { Link } from 'react-router-dom'
import { PoseGuide } from '@/components/Figure'
import { FlowerIcon } from '@/components/Flower'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { MOTIONS, POSES, type Activity } from '@/pose/activities'

export function PosesPage() {
  return (
    <>
      <h1 className="mb-2 text-3xl md:text-4xl">動きの一覧</h1>
      <p className="mb-6">どれも、座ったままでできます。一つだけ選んで遊べます。</p>
      <ActivityList title="動く遊び" activities={MOTIONS} />
      <ActivityList title="止まるポーズ" activities={POSES} />
    </>
  )
}

function ActivityList({ title, activities }: { title: string; activities: Activity[] }) {
  return (
    <section className="mb-10">
      <h2 className="mb-3 text-2xl">{title}</h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {activities.map((activity) => (
          <li key={activity.id} className="min-w-0">
            <Card className="flex h-full flex-col">
              <PoseGuide pose={activity.id} className="mx-auto h-52 w-full" />
              <h3 className="mt-3 flex items-center gap-2 text-2xl">
                <FlowerIcon poseId={activity.id} className="size-10 shrink-0" />
                {activity.name}
              </h3>
              <p className="mt-1 mb-4 flex-1">{activity.instruction}。{activity.tip}。</p>
              <Button asChild variant="secondary">
                <Link to={`/prepare?play=${activity.id}`} aria-label={`${activity.name}だけ遊ぶ`}>これだけ遊ぶ</Link>
              </Button>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}
