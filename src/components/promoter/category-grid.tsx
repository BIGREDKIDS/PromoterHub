'use client'

import {
  Gamepad2, Megaphone, Flame, LayoutGrid, Swords, Zap, Crown, Puzzle, Heart,
  ShoppingBag, UtensilsCrossed, Briefcase, Wallet, Sparkles, type LucideIcon,
} from 'lucide-react'
import type { Category, QuickFilter } from '@/lib/types'
import { cn } from '@/lib/utils'

const ICONS: Record<string, LucideIcon> = {
  Swords, Zap, Crown, Puzzle, ShoppingBag, UtensilsCrossed, Briefcase, Wallet,
  Gamepad2, Megaphone, Flame, LayoutGrid, Sparkles, Heart,
}

export function CategoryIcon({ name, className }: { name: string | null; className?: string }) {
  const Icon = (name && ICONS[name]) || Sparkles
  return <Icon className={className} aria-hidden />
}

const QUICK_ITEMS: {
  key: QuickFilter
  label: string
  icon: LucideIcon
  color: string
  activeBg: string
}[] = [
  { key: 'all', label: 'ทั้งหมด', icon: LayoutGrid, color: 'text-white', activeBg: 'bg-white text-black' },
  { key: 'game', label: 'เกม', icon: Gamepad2, color: 'text-red-400', activeBg: 'bg-red-600 text-white' },
  { key: 'general', label: 'โฆษณาทั่วไป', icon: Megaphone, color: 'text-sky-400', activeBg: 'bg-sky-600 text-white' },
  { key: 'trending', label: 'มาแรง', icon: Flame, color: 'text-amber-400', activeBg: 'bg-amber-500 text-black' },
  { key: 'favorites', label: 'รายการโปรด', icon: Heart, color: 'text-rose-400', activeBg: 'bg-rose-600 text-white' },
]

export function CategoryGrid({
  categories,
  active,
  onChange,
}: {
  categories: Category[]
  active: QuickFilter
  onChange: (f: QuickFilter) => void
}) {
  return (
    <section aria-label="หมวดหมู่">
      {/* Quick filter grid */}
      <div className="grid grid-cols-3 gap-2 min-[420px]:grid-cols-5 sm:gap-3">
        {QUICK_ITEMS.map((item) => {
          const isActive = active === item.key
          const Icon = item.icon
          return (
            <button
              key={item.key}
              onClick={() => onChange(item.key)}
              aria-pressed={isActive}
              className={cn(
                'flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 transition-all duration-200 sm:min-h-[88px] md:py-4',
                isActive
                  ? cn('border-transparent shadow-lg', item.activeBg)
                  : 'border-border/60 bg-card text-foreground hover:border-primary/40 hover:bg-accent'
              )}
            >
              <Icon
                className={cn('h-5 w-5 sm:h-6 sm:w-6', !isActive && item.color)}
                aria-hidden
              />
              <span className="text-xs font-semibold sm:text-sm">{item.label}</span>
            </button>
          )
        })}
      </div>

      {/* Category chips */}
      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {categories.map((cat) => {
          const key: QuickFilter = `cat:${cat.id}`
          const isActive = active === key
          return (
            <button
              key={cat.id}
              onClick={() => onChange(isActive ? 'all' : key)}
              aria-pressed={isActive}
              className={cn(
                'flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors sm:h-10 sm:text-sm',
                isActive
                  ? 'border-primary bg-primary text-primary-foreground shadow-md shadow-red-950/30'
                  : 'border-border/60 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
              )}
            >
              <CategoryIcon name={cat.icon} className="h-3.5 w-3.5" />
              {cat.nameTh ? `${cat.name} · ${cat.nameTh}` : cat.name}
              {typeof cat._count?.campaigns === 'number' && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                    isActive ? 'bg-white/25 text-white' : 'bg-secondary text-secondary-foreground'
                  )}
                >
                  {cat._count.campaigns}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </section>
  )
}
