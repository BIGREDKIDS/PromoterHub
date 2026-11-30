'use client'

import { memo, useEffect, useState } from 'react'
import { Gamepad2, Megaphone, Flame, Eye, MousePointerClick, ExternalLink, Play, Tag, Heart } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { Campaign } from '@/lib/types'
import { openCampaignLink, trackViewOnce, formatNumber } from '@/lib/tracking'
import { getScheduleState, formatCountdown } from '@/lib/schedule'
import { getFavorites, toggleFavorite } from '@/lib/favorites'
import { cn } from '@/lib/utils'

function CampaignCardInner({ campaign, onOpen }: { campaign: Campaign; onOpen?: (c: Campaign) => void }) {
  const isGame = campaign.type === 'GAME'
  const [fav, setFav] = useState(false)

  // sync สถานะรายการโปรด (รวมเมื่อเปลี่ยนจากที่อื่น เช่น detail dialog)
  useEffect(() => {
    const sync = () => setFav(getFavorites().includes(campaign.id))
    sync()
    window.addEventListener('promoterhub:favorites-changed', sync)
    return () => window.removeEventListener('promoterhub:favorites-changed', sync)
  }, [campaign.id])

  const handleEnter = () => trackViewOnce(campaign.id)
  const handleClick = () => openCampaignLink(campaign.id, campaign.ctaLink)
  const handleDetail = () => {
    trackViewOnce(campaign.id)
    onOpen?.(campaign)
  }
  const handleFav = (e: React.MouseEvent) => {
    e.stopPropagation()
    const added = toggleFavorite(campaign.id)
    setFav(added)
  }

  const scheduleState = getScheduleState(campaign)
  const countdown = campaign.startsAt ? formatCountdown(campaign.startsAt) : ''

  return (
    <article
      onMouseEnter={handleEnter}
      onPointerDown={handleEnter}
      className="glow-hover group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/60 bg-card transition-transform duration-200 hover:-translate-y-0.5"
      onClick={handleDetail}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          handleDetail()
        }
      }}
      aria-label={`ดูรายละเอียด ${campaign.title}`}
    >
      {/* Cover */}
      <div className="relative aspect-video overflow-hidden">
        {campaign.coverImage ? (
          <img
            src={campaign.coverImage}
            alt={`ปก ${campaign.title}`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-red-950 via-red-800 to-amber-600">
            {isGame ? (
              <Gamepad2 className="h-12 w-12 text-white/60" aria-hidden />
            ) : (
              <Megaphone className="h-12 w-12 text-white/60" aria-hidden />
            )}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-60" />

        {/* Badges */}
        <div className="absolute left-2.5 top-2.5 flex gap-1.5">
          <Badge
            className={cn(
              'gap-1 border-0 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
              isGame ? 'bg-red-600 text-white' : 'bg-sky-600 text-white'
            )}
          >
            {isGame ? <Gamepad2 className="h-3 w-3" aria-hidden /> : <Megaphone className="h-3 w-3" aria-hidden />}
            {isGame ? 'เกม' : 'ทั่วไป'}
          </Badge>
          {campaign.trending && (
            <Badge className="gap-1 border-0 bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-black">
              <Flame className="h-3 w-3" aria-hidden /> มาแรง
            </Badge>
          )}
        </div>

        {/* Favorite + category (มุมขวาบน) */}
        <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
          {campaign.category && (
            <Badge
              variant="outline"
              className="border-white/30 bg-black/50 text-[10px] font-semibold text-white backdrop-blur-sm"
            >
              {campaign.category.name}
            </Badge>
          )}
          <button
            onClick={handleFav}
            aria-label={fav ? `เอา ${campaign.title} ออกจากรายการโปรด` : `เพิ่ม ${campaign.title} ในรายการโปรด`}
            aria-pressed={fav}
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm transition-all active:scale-90',
              fav ? 'bg-red-600 text-white shadow-lg shadow-red-950/40' : 'bg-black/50 text-white/80 hover:bg-black/70 hover:text-white'
            )}
          >
            <Heart className={cn('h-4 w-4', fav && 'fill-current')} aria-hidden />
          </button>
        </div>

        {/* แถบตารางเวลา (เมื่อกำหนดเวลาไว้) */}
        {scheduleState === 'upcoming' && (
          <Badge className="absolute bottom-2.5 left-2.5 gap-1 border-0 bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white">
            ⏰ เร็ว ๆ นี้ {countdown && `· ${countdown}`}
          </Badge>
        )}
        {scheduleState === 'live' && campaign.endsAt && (
          <Badge className="absolute bottom-2.5 left-2.5 gap-1 border-0 bg-emerald-600/90 px-2 py-0.5 text-[10px] font-bold text-white">
            ปิดใน {formatCountdown(campaign.endsAt)}
          </Badge>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-1 text-base font-bold leading-snug sm:text-lg">{campaign.title}</h3>
        <p className="line-clamp-2 min-h-[2.5rem] text-xs text-muted-foreground sm:min-h-[2.6rem] sm:text-sm">
          {campaign.description}
        </p>

        {/* Stats */}
        <div className="mt-auto flex items-center gap-3 pt-1 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1" aria-label={`ยอดเข้าชม ${campaign.views}`}>
            <Eye className="h-3.5 w-3.5" aria-hidden /> {formatNumber(campaign.views)}
          </span>
          <span className="flex items-center gap-1" aria-label={`จำนวนคลิก ${campaign.clicks}`}>
            <MousePointerClick className="h-3.5 w-3.5" aria-hidden /> {formatNumber(campaign.clicks)}
          </span>
          {campaign.promotions && campaign.promotions.length > 0 && (
            <span className="ml-auto flex items-center gap-1 font-semibold text-amber-500">
              <Tag className="h-3.5 w-3.5" aria-hidden /> {campaign.promotions.length} ดีล
            </span>
          )}
        </div>

        <Button
          onClick={(e) => {
            e.stopPropagation()
            handleClick()
          }}
          className={cn(
            'h-11 w-full gap-2 text-sm font-bold',
            isGame
              ? 'bg-primary text-primary-foreground hover:bg-primary/90'
              : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
          )}
        >
          {isGame ? <Play className="h-4 w-4" aria-hidden /> : <ExternalLink className="h-4 w-4" aria-hidden />}
          {campaign.ctaText}
        </Button>
      </div>
    </article>
  )
}

export const CampaignCard = memo(CampaignCardInner) as typeof CampaignCardInner
