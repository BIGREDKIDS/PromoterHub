'use client'

import { useEffect, useMemo, useState } from 'react'
import { Bell, Clock3, Sparkles, PartyPopper } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import type { Campaign, Promotion } from '@/lib/types'
import { formatCountdown } from '@/lib/schedule'
import { cn } from '@/lib/utils'

const LAST_VISIT_KEY = 'promoterhub_lastvisit'
const READ_EXPIRY_KEY = 'promoterhub_read_expiry'

interface Notice {
  id: string
  kind: 'new' | 'expiring' | 'upcoming'
  title: string
  detail: string
}

// กระดิ่งแจ้งเตือน: แคมเปญใหม่ตั้งแต่เยี่ยมชมล่าสุด, แคมเปญที่กำลังจะเริ่ม,
// และดีล/คูปองที่ใกล้หมดอายุภายใน 3 วัน
// ใช้ queryKey เดียวกับ Dashboard เพื่อแชร์ cache (ไม่ยิง API ซ้ำ)
export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [lastVisit, setLastVisit] = useState<number | null>(null)
  const [readExpiry, setReadExpiry] = useState<string[]>([])
  const [now, setNow] = useState(() => Date.now())

  const { data: campData } = useQuery({
    queryKey: ['campaigns', 'active'],
    queryFn: async () => {
      const res = await fetch('/api/campaigns?status=ACTIVE')
      if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ')
      return (await res.json()) as { campaigns: Campaign[] }
    },
    staleTime: 10_000,
  })
  const { data: promoData } = useQuery({
    queryKey: ['promotions', 'active'],
    queryFn: async () => {
      const res = await fetch('/api/promotions?active=1')
      if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ')
      return (await res.json()) as { promotions: Promotion[] }
    },
    staleTime: 10_000,
  })

  const campaigns = campData?.campaigns ?? []
  const promotions = promoData?.promotions ?? []

  // โหลดเวลาเยี่ยมชมล่าสุดจาก localStorage (ฝั่ง client เท่านั้น)
  useEffect(() => {
    const raw = localStorage.getItem(LAST_VISIT_KEY)
    setLastVisit(raw ? Number(raw) : null)
    try {
      setReadExpiry(JSON.parse(localStorage.getItem(READ_EXPIRY_KEY) ?? '[]'))
    } catch {
      setReadExpiry([])
    }
  }, [])

  // อัปเดตนาฬิกาทุก 1 นาที (ใน callback — ไม่ setState ตรง ๆ ใน effect body)
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(t)
  }, [])

  const notices = useMemo<Notice[]>(() => {
    const list: Notice[] = []
    if (lastVisit !== null) {
      // แคมเปญใหม่ตั้งแต่การเยี่ยมชมล่าสุด (เฉพาะที่แสดงผลอยู่)
      for (const c of campaigns) {
        const created = new Date(c.createdAt).getTime()
        if (created > lastVisit) {
          list.push({
            id: `new-${c.id}`, kind: 'new',
            title: `แคมเปญใหม่: ${c.title}`,
            detail: c.type === 'GAME' ? 'เกมที่เพิ่มเข้ามาในระบบ' : 'โฆษณาที่เพิ่มเข้ามาในระบบ',
          })
        }
      }
    }
    // แคมเปญที่กำลังจะเริ่ม (ตามตารางเวลา)
    for (const c of campaigns) {
      if (c.status === 'ACTIVE' && c.startsAt && new Date(c.startsAt).getTime() > now) {
        list.push({
          id: `upcoming-${c.id}`, kind: 'upcoming',
          title: c.title,
          detail: `เริ่มแสดง ${formatCountdown(c.startsAt, now)}`,
        })
      }
    }
    // ดีลใกล้หมดอายุ ≤ 3 วัน (เฉพาะที่ยังไม่ได้อ่าน)
    const threeDays = Date.now() + 3 * 86400_000
    for (const p of promotions) {
      if (!p.active || !p.expiresAt) continue
      const exp = new Date(p.expiresAt).getTime()
      if (exp <= threeDays && exp > now && !readExpiry.includes(p.id)) {
        list.push({
          id: `expiring-${p.id}`, kind: 'expiring',
          title: p.title,
          detail: `ใกล้หมดอายุ ${formatCountdown(p.expiresAt, now)}${p.code ? ` · รหัส ${p.code}` : ''}`,
        })
      }
    }
    return list
  }, [campaigns, promotions, lastVisit, readExpiry, now])

  // เปิด popover = ถือว่าอ่านแล้ว: บันทึกเวลาเยี่ยมชม + จดดีลที่แจ้งไปแล้ว
  const handleOpenChange = (v: boolean) => {
    setOpen(v)
    if (v) {
      const ts = Date.now()
      localStorage.setItem(LAST_VISIT_KEY, String(ts))
      setLastVisit(ts)
      const seen = notices
        .filter((n) => n.kind === 'expiring')
        .map((n) => n.id.replace('expiring-', ''))
      if (seen.length) {
        localStorage.setItem(READ_EXPIRY_KEY, JSON.stringify(seen))
        setReadExpiry(seen)
      }
    }
  }

  const kindMeta = {
    new: { icon: PartyPopper, cls: 'bg-emerald-500/15 text-emerald-400', label: 'ใหม่' },
    upcoming: { icon: Clock3, cls: 'bg-violet-500/15 text-violet-400', label: 'เร็ว ๆ นี้' },
    expiring: { icon: Bell, cls: 'bg-amber-500/15 text-amber-400', label: 'ใกล้หมด' },
  } as const

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="secondary"
          className="relative h-10 w-10 rounded-xl p-0"
          aria-label={`การแจ้งเตือน${notices.length ? ` (${notices.length} รายการใหม่)` : ''}`}
        >
          <Bell className="h-4 w-4" aria-hidden />
          {notices.length > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-black text-primary-foreground shadow">
              {notices.length > 9 ? '9+' : notices.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0 sm:w-96">
        <div className="flex items-center gap-2 border-b border-border/60 px-4 py-3">
          <Sparkles className="h-4 w-4 text-primary" aria-hidden />
          <p className="text-sm font-bold">การแจ้งเตือน</p>
          <span className="ml-auto text-xs text-muted-foreground">{notices.length} รายการ</span>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {notices.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              ยังไม่มีการแจ้งเตือนใหม่ — เดี๋ยวมาติดตามดีลเด็ด ๆ กันครับ
            </p>
          ) : (
            notices.map((n) => {
              const meta = kindMeta[n.kind]
              const Icon = meta.icon
              return (
                <div key={n.id} className="flex items-start gap-2.5 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-accent">
                  <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full', meta.cls)}>
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{n.title}</p>
                    <p className="text-xs text-muted-foreground">{n.detail}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-bold text-secondary-foreground">
                    {meta.label}
                  </span>
                </div>
              )
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
