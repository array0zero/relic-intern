import { Check, Minus, Plus } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { PoseGuide } from '@/components/Figure'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  AMOUNT_RANGE, DEFAULT_AMOUNTS, defaultName, estimateSeconds, formatAmount, formatDuration, MAX_ROUNDS,
} from '@/game/plan'
import { cn } from '@/lib/utils'
import { activitiesFor, HAND_NAMES, isMotion, MOTIONS } from '@/pose/activities'
import { gameRepository } from '@/repositories'
import type { ActivityId, CustomGame, Hand } from '@/types'

type Draft = Omit<CustomGame, 'id' | 'updatedAt'>

const NEW_GAME: Draft = {
  name: '',
  hand: 'both',
  items: MOTIONS.map(({ id }) => ({ activityId: id, amount: DEFAULT_AMOUNTS[id] })),
  rounds: 1,
  restSeconds: 5,
}
const HANDS: Hand[] = ['both', 'right', 'left']
const RESTS = [
  { seconds: 3, label: '短め' },
  { seconds: 5, label: 'ふつう' },
  { seconds: 10, label: '長め' },
]

export function GameEditorPage() {
  const { id } = useParams()
  /** undefinedは読み込み中、nullは見つからなかったとき */
  const [game, setGame] = useState<CustomGame | null | undefined>(undefined)

  useEffect(() => {
    if (!id) return
    gameRepository.list().then(
      (games) => setGame(games.find((candidate) => candidate.id === id) ?? null),
      () => setGame(null),
    )
  }, [id])

  if (!id) return <Editor initial={NEW_GAME} id={null} />
  if (game === undefined) return <p role="status">ゲームを開いています</p>
  if (game === null) return <Navigate to="/games" replace />
  return <Editor initial={game} id={game.id} />
}

function newId(): string {
  // randomUUIDは、https以外のページでは使えない。
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function Editor({ initial, id }: { initial: Draft; id: string | null }) {
  const navigate = useNavigate()
  const [draft, setDraft] = useState(initial)
  const [problem, setProblem] = useState<string | null>(null)
  const { hand, items, rounds } = draft
  const choices = activitiesFor(hand)
  const amountOf = (activityId: ActivityId) => items.find((item) => item.activityId === activityId)?.amount

  const update = (patch: Partial<Draft>) => {
    setProblem(null)
    setDraft((current) => ({ ...current, ...patch }))
  }

  /** 庭の一日の順番になるよう、いつも一覧と同じ並びにする */
  const setAmount = (activityId: ActivityId, amount: number | null) => {
    const amounts = new Map(items.map((item) => [item.activityId, item.amount]))
    if (amount === null) amounts.delete(activityId)
    else amounts.set(activityId, amount)
    update({
      items: choices.filter((c) => amounts.has(c.id)).map((c) => ({ activityId: c.id, amount: amounts.get(c.id)! })),
    })
  }

  const chooseHand = (next: Hand) => {
    const possible = activitiesFor(next).map((activity) => activity.id)
    update({ hand: next, items: items.filter((item) => possible.includes(item.activityId)) })
  }

  const save = async (startNow: boolean) => {
    if (items.length === 0) {
      setProblem('動きを一つ以上選んでください。')
      return
    }
    const game: CustomGame = {
      ...draft,
      id: id ?? newId(),
      name: draft.name.trim() || defaultName(hand),
      updatedAt: new Date().toISOString(),
    }
    try {
      await gameRepository.save(game)
      navigate(startNow ? `/prepare?game=${game.id}` : '/games')
    } catch {
      setProblem('保存できませんでした。ブラウザの保存容量を確かめて、もう一度お試しください。')
    }
  }

  return (
    <div className="mx-auto max-w-[1000px]">
      <h1 className="mb-5 text-3xl md:text-4xl">{id ? 'ゲームを直す' : 'ゲームを作る'}</h1>

      <div className="grid gap-5">
        <Section title="1. 使う手">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-2 md:gap-3">
            {HANDS.map((value) => (
              <Choice key={value} selected={hand === value} onClick={() => chooseHand(value)}>
                {HAND_NAMES[value]}{value !== 'both' && 'だけ'}
              </Choice>
            ))}
          </div>
        </Section>

        <Section title="2. 動き" note="いくつでも選べます。並んでいる順に遊びます。">
          <ul className="grid gap-3 md:grid-cols-2">
            {choices.map((activity) => {
              const amount = amountOf(activity.id)
              const selected = amount !== undefined
              const { min, max } = AMOUNT_RANGE[isMotion(activity.id) ? 'motion' : 'pose']
              return (
                <li
                  key={activity.id}
                  className={cn('min-w-0 rounded-2xl border-2 p-2', selected ? 'border-primary bg-secondary' : 'border-border')}
                >
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setAmount(activity.id, selected ? null : DEFAULT_AMOUNTS[activity.id])}
                    className="flex w-full items-center gap-2 rounded-xl text-left"
                  >
                    <PoseGuide pose={activity.id} hand={hand} className="h-20 w-14 shrink-0 md:h-24 md:w-24 [[data-text-size=large]_&]:max-sm:hidden" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg leading-snug font-bold">{activity.name}</span>
                      <span className="block text-[0.9rem] leading-snug">{activity.instruction}</span>
                    </span>
                    <span
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-lg border-2',
                        selected ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card',
                      )}
                    >
                      {selected && <Check aria-hidden="true" />}
                    </span>
                  </button>
                  {selected && (
                    <div className="mt-2 flex items-center justify-center gap-3">
                      <Stepper
                        label={`${activity.name}を減らす`}
                        disabled={amount <= min}
                        onClick={() => setAmount(activity.id, amount - 1)}
                      >
                        <Minus aria-hidden="true" />
                      </Stepper>
                      <p className="min-w-[4em] text-center text-xl font-bold" aria-live="polite">
                        {formatAmount({ activityId: activity.id, amount })}
                      </p>
                      <Stepper
                        label={`${activity.name}を増やす`}
                        disabled={amount >= max}
                        onClick={() => setAmount(activity.id, amount + 1)}
                      >
                        <Plus aria-hidden="true" />
                      </Stepper>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </Section>

        <Section title="3. 時間" note="同じ流れをくり返すと、長く遊べます。">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
            {Array.from({ length: MAX_ROUNDS }, (_, i) => i + 1).map((value) => (
              <Choice key={value} selected={rounds === value} onClick={() => update({ rounds: value })}>
                <span>
                  {formatDuration(estimateSeconds({ ...draft, rounds: value }))}
                  <span className="block text-[0.85rem]">{value === 1 ? 'くり返しなし' : `${value}回くり返す`}</span>
                </span>
              </Choice>
            ))}
          </div>
        </Section>

        <Section title="4. 動きの間の休憩">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(4.6rem,1fr))] gap-2 md:gap-3">
            {RESTS.map(({ seconds, label }) => (
              <Choice key={seconds} selected={draft.restSeconds === seconds} onClick={() => update({ restSeconds: seconds })}>
                <span>{label}<span className="block text-[0.85rem]">{seconds}秒</span></span>
              </Choice>
            ))}
          </div>
        </Section>

        <Section title="5. 名前">
          <Label htmlFor="game-name" className="sr-only">ゲームの名前</Label>
          <Input
            id="game-name"
            value={draft.name}
            maxLength={20}
            placeholder={defaultName(hand)}
            aria-describedby="game-name-note"
            onChange={(event) => update({ name: event.target.value })}
          />
          <p id="game-name-note" className="mt-2">
            利用者の名前を使うときは、本名ではなくニックネームにしてください。遊ぶ画面にも出ます。
          </p>
        </Section>

        {problem && <p role="alert" className="rounded-2xl border-2 border-[#b4541a] bg-[#fff3e6] p-4 font-bold">{problem}</p>}
        <div className="grid gap-3 md:grid-cols-3">
          <Button onClick={() => void save(true)}>保存して、すぐ遊ぶ</Button>
          <Button variant="secondary" onClick={() => void save(false)}>保存する</Button>
          <Button asChild variant="outline"><Link to="/games">やめる</Link></Button>
        </div>
      </div>
    </div>
  )
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <Card className="max-sm:p-3">
      <h2 className="text-2xl">{title}</h2>
      {note && <p className="mt-1">{note}</p>}
      <div className="mt-4">{children}</div>
    </Card>
  )
}

function Choice({ selected, onClick, children }: { selected: boolean; onClick(): void; children: ReactNode }) {
  return (
    <Button variant={selected ? 'default' : 'outline'} aria-pressed={selected} onClick={onClick} className="px-2">
      {children}
    </Button>
  )
}

function Stepper({ label, ...props }: { label: string; disabled: boolean; onClick(): void; children: ReactNode }) {
  return <Button variant="outline" aria-label={label} className="min-h-[56px] w-[64px] px-0" {...props} />
}
