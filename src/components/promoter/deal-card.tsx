'use client'

import { useState } from 'react'
import { Copy, Check, TicketPercent, CalendarDays, ArrowUpRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Promotion } from '@/lib/types'
import { openCampaignLink, formatDate } from '@/lib/tracking'
import { toast } from 'sonner'

export function DealCard({ promo }: { promo: Promotion }) {
  const [copied, setCopied] = useState(false)

  const copyCode = async () => {
    if (!promo.code) return
    try {
      await navigator.clipboard.writeText(promo.code)
      setCopied(true)
      toast.success('คัดลอกรหัสคูปองแล้ว!', { description: promo.code })
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('คัดลอกไม่สำเร็จ ลองอีกครั้ง')
    }
  }

  const expired = promo.expiresAt ? new Date(promo.expiresAt).getTime() < Date.now() : false

  return (
    <div className="relative flex w-[280px] shrink-0 flex-col overflow-hidden rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-950/40 via-card to-card p-4 transition-transform duration-200 hover:scale-[1.02] sm:w-[300px]">
      <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-amber-500/15 blur-xl" aria-hidden />

      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15">
          <TicketPercent className="h-5 w-5 text-amber-500" aria-hidden />
        </div>
        {promo.discount && (
          <span className="rounded-lg bg-amber-500 px-2 py-1 text-sm font-black text-black">
            {promo.discount}
          </span>
        )}
      </div>

      <h3 className="line-clamp-1 text-sm font-bold sm:text-base">{promo.title}</h3>
      {promo.description && (
        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{promo.description}</p>
      )}

      {promo.code && (
        <button
          onClick={copyCode}
          aria-label={`คัดลอกรหัสคูปอง ${promo.code}`}
          className="mt-3 flex h-9 items-center justify-between rounded-lg border border-dashed border-amber-500/50 bg-amber-500/10 px-3 text-sm font-bold tracking-widest text-amber-400 transition-colors hover:bg-amber-500/20"
        >
          {promo.code}
          {copied ? <Check className="h-4 w-4 text-green-500" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
        </button>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/50 pt-3">
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden />
          {expired ? 'หมดอายุแล้ว' : `ถึง ${formatDate(promo.expiresAt)}`}
        </span>
        {promo.campaign && !expired && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => openCampaignLink(promo.campaign!.id, promo.campaign!.ctaLink)}
            className="h-8 gap-1 px-2 text-xs font-bold text-amber-500 hover:text-amber-400"
          >
            ใช้เลย <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
          </Button>
        )}
      </div>
    </div>
  )
}
