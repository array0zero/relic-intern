import { Pencil, Play, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FlowerIcon } from '@/components/Flower'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { estimateSeconds, formatAmount, formatDuration } from '@/game/plan'
import { getActivity, HAND_NAMES } from '@/pose/activities'
import { gameRepository } from '@/repositories'
import type { CustomGame } from '@/types'

export function GamesPage() {
  const [games, setGames] = useState<CustomGame[] | null>(null)
  const [removing, setRemoving] = useState<CustomGame | null>(null)

  const load = () => gameRepository.list().then(setGames, () => setGames([]))
  useEffect(() => {
    void load()
  }, [])

  const remove = async () => {
    if (!removing) return
    await gameRepository.remove(removing.id).catch(() => {})
    setRemoving(null)
    await load()
  }

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="text-3xl md:text-4xl">作ったゲーム</h1>
        {games && games.length > 0 && (
          <Button asChild><Link to="/games/new"><Plus aria-hidden="true" />新しく作る</Link></Button>
        )}
      </div>

      {games?.length === 0 && (
        <Card className="grid justify-items-center gap-4 py-10 text-center">
          <FlowerIcon poseId="both_up" className="size-24" />
          <p className="text-lg">使う手と動きを選ぶだけで、その人に合ったゲームを作れます。</p>
          <Button asChild size="lg"><Link to="/games/new"><Plus aria-hidden="true" />ゲームを作る</Link></Button>
        </Card>
      )}

      <ul className="grid gap-4 md:grid-cols-2">
        {games?.map((game) => (
          <li key={game.id} className="min-w-0">
            <Card className="flex h-full flex-col gap-3">
              <h2 className="text-2xl break-words">{game.name}</h2>
              <p>
                使う手：{HAND_NAMES[game.hand]}<br />
                時間：{formatDuration(estimateSeconds(game))}{game.rounds > 1 && `（${game.rounds}回くり返す）`}
              </p>
              <ul className="flex-1">
                {game.items.map((item) => (
                  <li key={item.activityId} className="flex items-center gap-2">
                    <FlowerIcon poseId={item.activityId} className="size-8 shrink-0" />
                    {getActivity(item.activityId).name}　{formatAmount(item)}
                  </li>
                ))}
              </ul>
              <Button asChild>
                <Link to={`/prepare?game=${game.id}`} aria-label={`${game.name}をはじめる`}>
                  <Play aria-hidden="true" />はじめる
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to={`/prepare?game=${game.id}&mode=demo`} aria-label={`${game.name}をカメラなしで試す`}>カメラなしで試す</Link>
              </Button>
              <div className="grid grid-cols-2 gap-3">
                <Button asChild variant="secondary">
                  <Link to={`/games/${game.id}`} aria-label={`${game.name}を直す`}><Pencil aria-hidden="true" />直す</Link>
                </Button>
                <Button variant="secondary" aria-label={`${game.name}を消す`} onClick={() => setRemoving(game)}>
                  <Trash2 aria-hidden="true" />消す
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>

      <Dialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <DialogContent>
          <DialogTitle>「{removing?.name}」を消しますか？</DialogTitle>
          <DialogDescription>消したゲームは元に戻せません。咲いた花の記録は残ります。</DialogDescription>
          <div className="mt-6 grid gap-3">
            <Button onClick={() => void remove()}>消す</Button>
            <DialogClose asChild><Button variant="outline">消さない</Button></DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
