'use client'

import { useState, useEffect } from 'react'
import {
  Gamepad2, Megaphone, Flame, Eye, MousePointerClick, Play, ExternalLink,
  Share2, Tag, CalendarDays, CalendarClock, Copy, Check, X, Heart,
} from 'lucide-react'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import type { Campaign } from '@/lib/types'
import { openCampaignLink, shareCampaign, formatNumber, formatDate } from '@/lib/tracking'
import { getScheduleState, formatScheduleRange, formatCountdown } from '@/lib/schedule'
import { getFavorites, toggleFavorite } from '@/lib/favorites'
import { cn } from '@/lib/utils'

interface Props {
  campaign: Campaign | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

// Dialog รายละเอียดแคมเปญ — ภาพใหญ่ คำอธิบายเต็ม สถิติ ดีลที่เกี่ยวข้อง และปุ่ม CTA / แชร์ / รายการโปรด
export function CampaignDetailDialog({ campaign, open, onOpenChange }: Props) {
  const [shareState, setShareState] = useState<'idle' | 'copied'>('idle')
  const [fav, setFav] = useState(false)

  // sync รายการโปรดทุกครั้งที่เปิด dialog หรือมีการกดจากที่อื่น
  useEffect(() => {
    if (!campaign) return
    const sync = () => setFav(getFavorites().includes(campaign.id))
    sync()
    window.addEventListener('promoterhub:favorites-changed', sync)
    return () => window.removeEventListener('promoterhub:favorites-changed', sync)
  }, [campaign])

  if (!campaign) return null
  const isGame = campaign.type === 'GAME'
  const scheduleState = getScheduleState(campaign)
  const scheduleRange = formatScheduleRange(campaign)

  const handleOpen = () => openCampaignLink(campaign.id, campaign.ctaLink)

  const handleShare = async () => {
    const result = await shareCampaign({
      id: campaign.id,
      title: campaign.title,
      description: campaign.description,
      ctaLink: campaign.ctaLink,
    })
    if (result === 'copied') {
      setShareState('copied')
      setTimeout(() => setShareState('idle'), 2000)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto p-0 sm:max-w-lg">
        <DialogHeader className="sr-only">
          <DialogTitle>{campaign.title}</DialogTitle>
          <DialogDescription>รายละเอียดแคมเปญ {campaign.title}</DialogDescription>
        </DialogHeader>

        {/* Cover */}
        <div className="relative aspect-video w-full overflow-hidden sm:rounded-t-xl">
          {campaign.coverImage ? (
            <img
              src={campaign.coverImage}
              alt={`ปก ${campaign.title}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-red-950 via-red-800 to-amber-600">
              {isGame ? (
                <Gamepad2 className="h-16 w-16 text-white/60" aria-hidden />
              ) : (
                <Megaphone className="h-16 w-16 text-white/60" aria-hidden />
              )}
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />

          <div className="absolute left-3 top-3 flex gap-1.5">
            <Badge
              className={cn(
                'gap-1 border-0 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                isGame ? 'bg-red-600 text-white' : 'bg-sky-600 text-white'
              )}
            >
              {isGame ? <Gamepad2 className="h-3 w-3" aria-hidden /> : <Megaphone className="h-3 w-3" aria-hidden />}
              {isGame ? 'เกม' : 'โฆษณาทั่วไป'}
            </Badge>
            {campaign.trending && (
              <Badge className="gap-1 border-0 bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-black">
                <Flame className="h-3 w-3" aria-hidden /> มาแรง
              </Badge>
            )}
            {scheduleState === 'upcoming' && (
              <Badge className="gap-1 border-0 bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white">
                <CalendarClock className="h-3 w-3" aria-hidden /> เร็ว ๆ นี้
              </Badge>
            )}
          </div>

          <button
            onClick={() => onOpenChange(false)}
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition-colors hover:bg-black/70"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>

          <div className="absolute bottom-3 left-3 right-3">
            <h2 className="text-lg font-extrabold leading-snug text-white drop-shadow sm:text-2xl">
              {campaign.title}
            </h2>
            {campaign.category && (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-white/85">
                <Tag className="h-3.5 w-3.5" aria-hidden />
                หมวดหมู่ {campaign.category.name}
              </p>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-4 p-4 sm:p-5">
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-2">
            <div className="flex flex-col items-center gap-0.5 rounded-xl bg-secondary/50 px-2 py-2.5">
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <Eye className="h-3.5 w-3.5" aria-hidden /> เข้าชม
              </span>
              <span className="text-base font-extrabold">{formatNumber(campaign.views)}</span>
            </div>
            <div className="flex flex-col items-center gap-0.5 rounded-xl bg-secondary/50 px-2 py-2.5">
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <MousePointerClick className="h-3.5 w-3.5" aria-hidden /> คลิก
              </span>
              <span className="text-base font-extrabold">{formatNumber(campaign.clicks)}</span>
            </div>
            <div className="flex flex-col items-center gap-0.5 rounded-xl bg-secondary/50 px-2 py-2.5">
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden /> เผยแพร่
              </span>
              <span className="text-sm font-bold">{formatDate(campaign.createdAt)}</span>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="mb-1.5 text-sm font-bold">รายละเอียด</h3>
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {campaign.description}
            </p>
          </div>

          {/* Schedule info */}
          {(scheduleRange || campaign.startsAt || campaign.endsAt) && (
            <div className="flex items-center gap-2 rounded-xl bg-violet-500/10 px-3 py-2.5 text-sm">
              <CalendarClock className="h-4 w-4 shrink-0 text-violet-400" aria-hidden />
              <div className="min-w-0">
                <p className="font-semibold">ตารางเวลาแสดงผล</p>
                <p className="text-xs text-muted-foreground">
                  {scheduleState === 'upcoming'
                    ? `เริ่มในอีก ${formatCountdown(campaign.startsAt ?? '')} · ${scheduleRange}`
                    : scheduleState === 'ended'
                      ? `สิ้นสุดแล้ว · ${scheduleRange}`
                      : `${scheduleRange}${campaign.endsAt ? ` (ปิดใน ${formatCountdown(campaign.endsAt)})` : ''}`}
                </p>
              </div>
            </div>
          )}

          {/* Related promotions */}
          {campaign.promotions && campaign.promotions.length > 0 && (
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold">
                <Tag className="h-4 w-4 text-amber-500" aria-hidden /> ดีลพิเศษของแคมเปญนี้
              </h3>
              <div className="flex flex-col gap-2">
                {campaign.promotions.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{p.title}</p>
                      {p.description && (
                        <p className="line-clamp-1 text-[11px] text-muted-foreground">{p.description}</p>
                      )}
                    </div>
                    {p.discount && (
                      <Badge className="shrink-0 border-0 bg-amber-500 text-xs font-black text-black">
                        {p.discount}
                      </Badge>
                    )}
                    {p.code && (
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(p.code ?? '')
                        }}
                        className="flex shrink-0 items-center gap-1 rounded-lg bg-secondary px-2 py-1 font-mono text-xs font-bold transition-colors hover:bg-secondary/70"
                        aria-label={`คัดลอกรหัส ${p.code}`}
                      >
                        <Copy className="h-3 w-3" aria-hidden /> {p.code}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <Separator />

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              onClick={handleOpen}
              className={cn(
                'h-12 flex-1 gap-2 text-sm font-bold',
                isGame
                  ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                  : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
              )}
            >
              {isGame ? <Play className="h-4 w-4" aria-hidden /> : <ExternalLink className="h-4 w-4" aria-hidden />}
              {campaign.ctaText}
            </Button>
            <Button
              onClick={handleShare}
              variant="outline"
              className="h-12 w-12 shrink-0 p-0"
              aria-label="แชร์แคมเปญนี้"
              title="แชร์แคมเปญนี้"
            >
              {shareState === 'copied' ? (
                <Check className="h-5 w-5 text-green-500" aria-hidden />
              ) : (
                <Share2 className="h-5 w-5" aria-hidden />
              )}
            </Button>
            <Button
              onClick={() => setFav(toggleFavorite(campaign.id))}
              variant="outline"
              className={cn('h-12 w-12 shrink-0 p-0', fav && 'border-red-500/50 bg-red-500/10')}
              aria-label={fav ? 'เอาออกจากรายการโปรด' : 'เพิ่มในรายการโปรด'}
              aria-pressed={fav}
              title={fav ? 'เอาออกจากรายการโปรด' : 'เพิ่มในรายการโปรด'}
            >
              <Heart className={cn('h-5 w-5', fav ? 'fill-current text-red-500' : 'text-muted-foreground')} aria-hidden />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
