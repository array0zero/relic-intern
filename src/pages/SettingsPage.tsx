import { Volume2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Slider } from '@/components/ui/slider'
import { playBloom } from '@/lib/sound'
import { useSettings } from '@/session/settings'

export function SettingsPage() {
  const { settings, update } = useSettings()

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 text-3xl md:text-4xl">設定</h1>
      <div className="grid gap-4">
        <SliderSetting
          title="音の大きさ" value={settings.volume} min={0} max={100} step={10}
          text={settings.volume === 0 ? '音なし' : `${settings.volume}`}
          onChange={(volume) => update({ volume })}
        >
          <Button variant="outline" className="mt-2 px-4" onClick={() => playBloom(settings.volume)}>
            <Volume2 aria-hidden="true" />音を確かめる
          </Button>
        </SliderSetting>
        <SliderSetting
          title="止まるポーズの長さ" value={settings.holdSeconds} min={1} max={5} step={1}
          text={`${settings.holdSeconds}秒`}
          onChange={(holdSeconds) => update({ holdSeconds })}
        />
        <SliderSetting
          title="休憩の長さ" value={settings.restSeconds} min={3} max={15} step={1}
          text={`${settings.restSeconds}秒`}
          onChange={(restSeconds) => update({ restSeconds })}
        />
        <Card>
          <h2 className="mb-3 text-xl">文字の大きさ</h2>
          <div className="grid grid-cols-2 gap-3">
            {([['standard', '標準'], ['large', '大きい']] as const).map(([value, label]) => (
              <Button
                key={value}
                className="px-2 whitespace-nowrap"
                variant={settings.textSize === value ? 'default' : 'outline'}
                aria-pressed={settings.textSize === value}
                onClick={() => update({ textSize: value })}
              >
                {label}
              </Button>
            ))}
          </div>
        </Card>
        <Button asChild variant="secondary"><Link to="/login">施設の方のログイン</Link></Button>
      </div>
    </div>
  )
}

interface SliderSettingProps {
  title: string
  value: number
  text: string
  min: number
  max: number
  step: number
  onChange(value: number): void
  children?: ReactNode
}

function SliderSetting({ title, value, text, min, max, step, onChange, children }: SliderSettingProps) {
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl">{title}</h2>
        <p className="shrink-0 text-xl font-bold whitespace-nowrap">{text}</p>
      </div>
      <Slider
        aria-label={title} aria-valuetext={text}
        value={[value]} min={min} max={max} step={step}
        onValueChange={([next]) => onChange(next)}
      />
      {children}
    </Card>
  )
}
