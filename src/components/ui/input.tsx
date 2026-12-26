import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn('min-h-[64px] w-full rounded-xl border-2 border-input bg-card px-4 text-lg', className)}
      {...props}
    />
  )
}
