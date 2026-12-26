import { CalendarDays, Hand, House, Settings } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { FlowerIcon } from './Flower'

const LINKS = [
  { to: '/', label: 'ホーム', Icon: House },
  { to: '/poses', label: 'ポーズ', Icon: Hand },
  { to: '/garden', label: '花畑', Icon: CalendarDays },
  { to: '/settings', label: '設定', Icon: Settings },
]

export function AppLayout() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1240px] flex-col px-4 pb-8 md:px-8">
      <header className="flex flex-col gap-2 py-3 md:flex-row md:items-center md:justify-between md:py-5">
        <p className="flex items-center gap-2 text-xl font-bold">
          <FlowerIcon poseId="both_up" className="size-9" />
          ポーズ日和
        </p>
        <nav aria-label="メニュー" className="grid grid-cols-4 gap-1 md:flex md:gap-2">
          {LINKS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                cn(
                  'flex min-h-[64px] flex-col items-center justify-center rounded-2xl px-1 text-[0.85rem] font-bold whitespace-nowrap md:flex-row md:gap-2 md:px-5 md:text-base',
                  isActive ? 'bg-secondary text-secondary-foreground' : 'hover:bg-[#f6efdf]',
                )
              }
            >
              <Icon aria-hidden="true" className="size-[1.4em]" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="flex-1 pt-2">
        <Outlet />
      </main>
    </div>
  )
}
