import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex min-h-[64px] items-center justify-center gap-2 rounded-2xl px-4 py-2 md:px-6 text-center font-bold leading-tight transition-colors disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-[1.4em] [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-[#25573f]',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-[#d6e4d0]',
        outline: 'border-2 border-input bg-card text-foreground hover:bg-[#f6efdf]',
      },
      size: { default: 'text-lg', lg: 'min-h-[84px] text-2xl md:px-10' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }

export function Button({ className, variant, size, asChild, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button'
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
