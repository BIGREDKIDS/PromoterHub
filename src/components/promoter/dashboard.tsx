'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Gamepad2, Megaphone, Flame, TicketPercent, SearchX, Loader2, Search,
  ArrowUpDown, Clock3, Heart,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { BannerSlider } from './banner-slider'
import { CategoryGrid } from './category-grid'
import { CampaignCard } from './campaign-card'
import { DealCard } from './deal-card'
import { CampaignDetailDialog } from './campaign-detail'
import type { Campaign, Category, Promotion, QuickFilter } from '@/lib/types'
import { getScheduleState, formatCountdown } from '@/lib/schedule'
import { getFavorites } from '@/lib/favorites'

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ')
  return res.json()
}

type SortKey = 'trending' | 'newest' | 'views' | 'clicks'

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'trending', label: 'มาแรงก่อน' },
  { value: 'newest', label: 'ใหม่สุดก่อน' },
  { value: 'views', label: 'ยอดเข้าชมมากสุด' },
  { value: 'clicks', label: 'ยอดคลิกมากสุด' },
]

// การ์ดแคมเปญ "เร็ว ๆ นี้" ในแถบด้านบน (ย่อ เน้นภาพ + นับถอยหลัง)
function UpcomingCard({ campaign, onOpen }: { campaign: Campaign; onOpen: (c: Campaign) => void }) {
  const isGame = campaign.type === 'GAME'
  return (
    <button
      onClick={() => onOpen(campaign)}
      className="group relative w-[240px] shrink-0 overflow-hidden rounded-2xl border border-violet-500/30 bg-card text-left transition-transform hover:-translate-y-0.5 sm:w-[280px]"
      aria-label={`ดูรายละเอียด ${campaign.title} (ยังไม่เริ่ม)`}
    >
      <div className="relative aspect-video overflow-hidden">
        {campaign.coverImage ? (
          <img src={campaign.coverImage} alt={`ปก ${campaign.title}`} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-950 via-violet-800 to-fuchsia-600" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
        <Badge className="absolute left-2 top-2 gap-1 border-0 bg-violet-600 text-[10px] font-bold text-white">
          <Clock3 className="h-3 w-3" aria-hidden /> เร็ว ๆ นี้
        </Badge>
        {campaign.trending && (
          <Badge className="absolute left-2 top-2 ml-[74px] border-0 bg-amber-500 text-[10px] font-bold text-black">
            มาแรง
          </Badge>
        )}
        <div className="absolute bottom-2 left-2.5 right-2.5">
          <p className="line-clamp-1 text-sm font-extrabold text-white drop-shadow">{campaign.title}</p>
          <p className="text-[11px] font-semibold text-violet-300">
            เริ่มในอีก {formatCountdown(campaign.startsAt ?? '')}
            {campaign.category && ` · ${campaign.category.name}`}
          </p>
        </div>
        <span className="absolute right-2 top-2 rounded-full bg-black/50 px-1.5 py-0.5 text-[10px] font-bold text-white/90 backdrop-blur-sm">
          {isGame ? 'เกม' : 'โฆษณา'}
        </span>
      </div>
    </button>
  )
}

export function Dashboard() {
  const [filter, setFilter] = useState<QuickFilter>('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortKey>('trending')
  const [detail, setDetail] = useState<Campaign | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [favIds, setFavIds] = useState<string[]>([])

  // ติดตามรายการโปรดจาก localStorage + event จากปุ่มหัวใจ
  useEffect(() => {
    const sync = () => setFavIds(getFavorites())
    sync()
    window.addEventListener('promoterhub:favorites-changed', sync)
    return () => window.removeEventListener('promoterhub:favorites-changed', sync)
  }, [])

  const { data: campData, isLoading: loadingCampaigns } = useQuery({
    queryKey: ['campaigns', 'active'],
    queryFn: () => fetchJSON<{ campaigns: Campaign[] }>('/api/campaigns?status=ACTIVE'),
  })

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchJSON<{ categories: Category[] }>('/api/categories'),
  })

  const { data: promoData } = useQuery({
    queryKey: ['promotions', 'active'],
    queryFn: () => fetchJSON<{ promotions: Promotion[] }>('/api/promotions?active=1'),
  })

  const allCampaigns = campData?.campaigns ?? []
  const categories = catData?.categories ?? []
  const promotions = (promoData?.promotions ?? []).filter((p) => {
    const expired = p.expiresAt ? new Date(p.expiresAt).getTime() < Date.now() : false
    return !expired
  })

  // แบ่งตามตารางเวลา: live = แสดงตามปกติ, upcoming = ยังไม่ถึงเวลาเริ่ม
  const { live, upcoming } = useMemo(() => {
    const liveArr: Campaign[] = []
    const upcomingArr: Campaign[] = []
    for (const c of allCampaigns) {
      if (getScheduleState(c) === 'upcoming') upcomingArr.push(c)
      else liveArr.push(c)
    }
    upcomingArr.sort(
      (a, b) => new Date(a.startsAt ?? 0).getTime() - new Date(b.startsAt ?? 0).getTime()
    )
    return { live: liveArr, upcoming: upcomingArr }
  }, [allCampaigns])

  const campaigns = live

  // แบนเนอร์ไฮไลท์ = แคมเปญที่ติดฟีเจอร์
  const featured = campaigns.filter((c) => c.isFeatured)

  // Dynamic Filtering
  const filtered = useMemo(() => {
    switch (filter) {
      case 'all':
        return campaigns
      case 'game':
        return campaigns.filter((c) => c.type === 'GAME')
      case 'general':
        return campaigns.filter((c) => c.type === 'GENERAL')
      case 'trending':
        return [...campaigns]
          .filter((c) => c.trending || c.clicks > 100)
          .sort((a, b) => b.clicks - a.clicks)
      case 'favorites':
        return campaigns.filter((c) => favIds.includes(c.id))
      default:
        if (filter.startsWith('cat:')) {
          const catId = filter.slice(4)
          return campaigns.filter((c) => c.categoryId === catId)
        }
        return campaigns
    }
  }, [campaigns, favIds, filter])

  // ค้นหาจากชื่อ / คำอธิบาย / หมวดหมู่
  const searched = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return filtered
    return filtered.filter((c) => {
      const hay = [c.title, c.description, c.category?.name, c.category?.nameTh ?? '']
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
  }, [filtered, search])

  // เรียงลำดับผลลัพธ์
  const sorted = useMemo(() => {
    const arr = [...searched]
    switch (sort) {
      case 'trending':
        return arr.sort((a, b) => Number(b.trending) - Number(a.trending) || b.clicks - a.clicks)
      case 'newest':
        return arr.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      case 'views':
        return arr.sort((a, b) => b.views - a.views)
      case 'clicks':
        return arr.sort((a, b) => b.clicks - a.clicks)
      default:
        return arr
    }
  }, [searched, sort])

  const gameCount = campaigns.filter((c) => c.type === 'GAME').length
  const generalCount = campaigns.filter((c) => c.type === 'GENERAL').length

  const filterTitles: Record<string, { title: string; desc: string }> = {
    all: { title: 'แคมเปญทั้งหมด', desc: 'รวมเกมและโฆษณาทั่วไปที่น่าสนใจในตอนนี้' },
    game: { title: 'เกมน่าเล่น', desc: `รวม ${gameCount} เกมเด็ดจากทุกหมวดหมู่ พร้อมลิงก์ดาวน์โหลดทันที` },
    general: { title: 'โฆษณาทั่วไป', desc: `ดีลช้อปปิ้ง อาหาร บริการ และไลฟ์สไตล์ อีก ${generalCount} แคมเปญ` },
    trending: { title: 'มาแรงทันนี้ 🔥', desc: 'เรียงตามจำนวนคลิกจากผู้ใช้จริง สูงสุดก่อน' },
    favorites: { title: 'รายการโปรดของคุณ', desc: `แคมเปญที่คุณกดหัวใจไว้ ${favIds.length} รายการ` },
  }
  const header = filter.startsWith('cat:')
    ? {
        title: categories.find((c) => c.id === filter.slice(4))?.name ?? 'หมวดหมู่',
        desc: `แคมเปญในหมวดนี้ทั้งหมด ${searched.length} รายการ`,
      }
    : filterTitles[filter]

  const openDetail = (c: Campaign) => {
    setDetail(c)
    setDetailOpen(true)
  }

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      {/* Banner Slider */}
      {loadingCampaigns ? (
        <div className="flex h-[210px] items-center justify-center rounded-2xl bg-card sm:h-[280px] md:h-[340px] lg:h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="กำลังโหลด" />
        </div>
      ) : featured.length > 0 ? (
        <BannerSlider campaigns={featured} />
      ) : null}

      {/* Upcoming strip — แคมเปญที่กำลังจะเริ่มตามตารางเวลา */}
      {!loadingCampaigns && upcoming.length > 0 && filter === 'all' && !search && (
        <section aria-label="แคมเปญที่กำลังจะเริ่ม">
          <div className="mb-3 flex items-center gap-2">
            <Clock3 className="h-5 w-5 text-violet-400" aria-hidden />
            <h2 className="text-lg font-bold sm:text-xl">เร็ว ๆ นี้</h2>
            <span className="rounded-full bg-violet-600/20 px-2 py-0.5 text-xs font-bold text-violet-300">
              {upcoming.length}
            </span>
            <span className="ml-auto text-xs text-muted-foreground">จากตารางเวลาที่ผู้ดูแลตั้งไว้</span>
          </div>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:flex-wrap md:px-0">
            {upcoming.map((c) => (
              <UpcomingCard key={c.id} campaign={c} onOpen={openDetail} />
            ))}
          </div>
        </section>
      )}

      {/* Category Grid */}
      <CategoryGrid categories={categories} active={filter} onChange={setFilter} />

      {/* Search + Sort */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาแคมเปญ เกม หรือดีลที่สนใจ…"
            className="h-11 rounded-xl bg-card pl-9 text-sm"
            aria-label="ค้นหาแคมเปญ"
          />
        </div>
        <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
          <SelectTrigger className="h-11 w-full rounded-xl bg-card text-sm sm:w-[200px]" aria-label="เรียงลำดับ">
            <span className="flex items-center gap-2">
              <ArrowUpDown className="h-4 w-4 text-muted-foreground" aria-hidden />
              <SelectValue placeholder="เรียงลำดับ" />
            </span>
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Deals section */}
      {filter === 'all' && !search && promotions.length > 0 && (
        <section aria-label="ดีลพิเศษและคูปอง">
          <div className="mb-3 flex items-center gap-2">
            <TicketPercent className="h-5 w-5 text-amber-500" aria-hidden />
            <h2 className="text-lg font-bold sm:text-xl">ดีลพิเศษ &amp; คูปองเด็ด</h2>
            <span className="ml-auto text-xs text-muted-foreground">กดรหัสเพื่อคัดลอก</span>
          </div>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-3 xl:grid-cols-5 [&>*]:md:w-auto">
            {promotions.slice(0, 10).map((p) => (
              <DealCard key={p.id} promo={p} />
            ))}
          </div>
        </section>
      )}

      {/* Filtered campaigns */}
      <section aria-label="รายการแคมเปญ">
        <div className="mb-4">
          <h2 className="flex items-center gap-2 text-lg font-bold sm:text-xl">
            {filter === 'game' && <Gamepad2 className="h-5 w-5 text-primary" aria-hidden />}
            {filter === 'general' && <Megaphone className="h-5 w-5 text-sky-500" aria-hidden />}
            {filter === 'trending' && <Flame className="h-5 w-5 text-amber-500" aria-hidden />}
            {filter === 'favorites' && <Heart className="h-5 w-5 fill-current text-rose-500" aria-hidden />}
            {header.title}
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground">
              {sorted.length}
            </span>
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{header.desc}</p>
        </div>

        {loadingCampaigns ? (
          <div className="flex h-48 items-center justify-center rounded-2xl bg-card">
            <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="กำลังโหลด" />
          </div>
        ) : sorted.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/60 bg-card/50 text-muted-foreground">
            <SearchX className="h-10 w-10 opacity-50" aria-hidden />
            <p className="text-sm font-medium">
              {search
                ? `ไม่พบแคมเปญที่ตรงกับ "${search}"`
                : filter === 'favorites'
                  ? 'ยังไม่มีรายการโปรด — กดหัวใจที่การ์ดเพื่อเก็บแคมเปญที่ชอบ'
                  : 'ไม่พบแคมเปญในหมวดนี้'}
            </p>
            {search ? (
              <button
                onClick={() => setSearch('')}
                className="text-sm font-bold text-primary hover:underline"
              >
                ล้างการค้นหา
              </button>
            ) : (
              <button
                onClick={() => setFilter('all')}
                className="text-sm font-bold text-primary hover:underline"
              >
                ดูทั้งหมดแทน
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {sorted.map((c) => (
              <CampaignCard key={c.id} campaign={c} onOpen={openDetail} />
            ))}
          </div>
        )}
      </section>

      {/* Campaign detail dialog */}
      <CampaignDetailDialog campaign={detail} open={detailOpen} onOpenChange={setDetailOpen} />
    </div>
  )
}
