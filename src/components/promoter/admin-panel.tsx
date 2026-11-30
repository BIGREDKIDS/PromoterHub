'use client'

import { useState } from 'react'
import {
  BarChart3, TicketPercent, Layers, Megaphone, Plus, Pencil, Trash2, Eye,
  MousePointerClick, Gamepad2, ExternalLink, Flame, Loader2, ArrowLeft, LogOut,
  Search, Download, SearchX, UserCog,
} from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { CampaignFormDialog } from './campaign-form'
import { PromotionFormDialog, CategoryFormDialog } from './forms'
import { StatsView } from './stats-view'
import { AccountSettings } from './account-settings'
import type { Campaign, Category, Promotion } from '@/lib/types'
import { formatNumber } from '@/lib/tracking'
import { getScheduleState, formatScheduleRange } from '@/lib/schedule'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ')
  return res.json()
}

// ส่งออกรายงานสถิติแคมเปญเป็นไฟล์ CSV (มี BOM เพื่อให้ Excel อ่านภาษาไทยถูกต้อง)
function exportCampaignsCSV(campaigns: Campaign[]) {
  const header = [
    'ชื่อโฆษณา', 'ประเภท', 'หมวดหมู่', 'สถานะ',
    'ยอดเข้าชม', 'ยอดคลิก', 'CTR (%)', 'แบนเนอร์', 'มาแรง', 'สถานะตารางเวลา', 'ลิงก์ปลายทาง', 'วันที่สร้าง',
  ]
  const escape = (v: string | number | boolean) => {
    const s = String(v).replace(/"/g, '""')
    return /[",\n]/.test(s) ? `"${s}"` : s
  }
  const rows = campaigns.map((c) => {
    const ctr = c.views > 0 ? ((c.clicks / c.views) * 100).toFixed(2) : '0.00'
    const st = getScheduleState(c)
    const scheduleLabel =
      st === 'upcoming' ? 'ยังไม่เริ่ม' : st === 'ended' ? 'หมดเวลา' : 'ตามเวลา'
    return [
      c.title,
      c.type === 'GAME' ? 'เกม' : 'ทั่วไป',
      c.category?.name ?? 'ไม่มีหมวด',
      c.status === 'ACTIVE' ? 'แสดงผล' : 'ซ่อน',
      c.views,
      c.clicks,
      ctr,
      c.isFeatured ? 'ใช่' : 'ไม่',
      c.trending ? 'ใช่' : 'ไม่',
      scheduleLabel,
      c.ctaLink,
      new Date(c.createdAt).toLocaleString('th-TH'),
    ].map(escape).join(',')
  })
  const csv = '\ufeff' + header.join(',') + '\n' + rows.join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const stamp = new Date().toISOString().slice(0, 10)
  a.download = `promoterhub-report-${stamp}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function AdminPanel({ onExit, onLogout }: { onExit: () => void; onLogout: () => void }) {
  const qc = useQueryClient()
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['campaigns'] })
    qc.invalidateQueries({ queryKey: ['categories'] })
    qc.invalidateQueries({ queryKey: ['promotions'] })
    qc.invalidateQueries({ queryKey: ['stats'] })
  }

  const { data: campData, isLoading } = useQuery({
    queryKey: ['campaigns', 'admin'],
    queryFn: () => fetchJSON<{ campaigns: Campaign[] }>('/api/campaigns?status=ALL'),
  })
  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchJSON<{ categories: Category[] }>('/api/categories'),
  })
  const { data: promoData } = useQuery({
    queryKey: ['promotions', 'admin'],
    queryFn: () => fetchJSON<{ promotions: Promotion[] }>('/api/promotions'),
  })

  const campaigns = campData?.campaigns ?? []
  const categories = catData?.categories ?? []
  const promotions = promoData?.promotions ?? []

  // dialogs state
  const [campDialog, setCampDialog] = useState(false)
  const [editingCamp, setEditingCamp] = useState<Campaign | null>(null)
  const [deleteCamp, setDeleteCamp] = useState<Campaign | null>(null)

  const [promoDialog, setPromoDialog] = useState(false)
  const [editingPromo, setEditingPromo] = useState<Promotion | null>(null)
  const [deletePromo, setDeletePromo] = useState<Promotion | null>(null)

  const [catDialog, setCatDialog] = useState(false)
  const [editingCat, setEditingCat] = useState<Category | null>(null)
  const [deleteCat, setDeleteCat] = useState<Category | null>(null)

  const [campSearch, setCampSearch] = useState('')
  const [promoSearch, setPromoSearch] = useState('')

  // ค้นหาในแท็บโฆษณา (ชื่อ / หมวดหมู่)
  const filteredCampaigns = (() => {
    const q = campSearch.trim().toLowerCase()
    if (!q) return campaigns
    return campaigns.filter((c) =>
      [c.title, c.description, c.category?.name ?? ''].join(' ').toLowerCase().includes(q)
    )
  })()
  const filteredPromotions = (() => {
    const q = promoSearch.trim().toLowerCase()
    if (!q) return promotions
    return promotions.filter((p) =>
      [p.title, p.description ?? '', p.code ?? '', p.campaign?.title ?? ''].join(' ').toLowerCase().includes(q)
    )
  })()

  // เรียก API แบบตรวจสอบผลลัพธ์ — ถ้า session หมดอายุจะแจ้งเตือนให้ล็อกอินใหม่
  const mutate = async (url: string, init: RequestInit): Promise<boolean> => {
    const res = await fetch(url, init)
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      toast.error(data.error || `ทำรายการไม่สำเร็จ (${res.status})`)
      return false
    }
    return true
  }

  const toggleStatus = async (c: Campaign) => {
    const next = c.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    const ok = await mutate(`/api/campaigns/${c.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next }),
    })
    if (!ok) return
    toast(`เปลี่ยนสถานะ "${c.title}" เป็น ${next === 'ACTIVE' ? 'แสดงผล' : 'ซ่อน'}`)
    refresh()
  }
  const confirmDelete = async () => {
    if (deleteCamp) {
      const ok = await mutate(`/api/campaigns/${deleteCamp.id}`, { method: 'DELETE' })
      if (!ok) return
      toast.success(`ลบโฆษณา "${deleteCamp.title}" แล้ว`)
      setDeleteCamp(null)
      refresh()
    }
    if (deletePromo) {
      const ok = await mutate(`/api/promotions/${deletePromo.id}`, { method: 'DELETE' })
      if (!ok) return
      toast.success(`ลบโปรโมชั่น "${deletePromo.title}" แล้ว`)
      setDeletePromo(null)
      refresh()
    }
    if (deleteCat) {
      const ok = await mutate(`/api/categories/${deleteCat.id}`, { method: 'DELETE' })
      if (!ok) return
      toast.success(`ลบหมวดหมู่ "${deleteCat.name}" แล้ว`)
      setDeleteCat(null)
      refresh()
    }
  }

  const deleteTarget = deleteCamp ?? deletePromo ?? deleteCat
  const deleteLabel = deleteCamp
    ? `โฆษณา "${deleteCamp.title}"`
    : deletePromo
      ? `โปรโมชั่น "${deletePromo.title}"`
      : deleteCat
        ? `หมวดหมู่ "${deleteCat.name}" (โฆษณาที่ผูกอยู่จะยังคงอยู่แต่ไม่มีหมวด)`
        : ''

  return (
    <div className="flex flex-col gap-4">
      {/* Admin header */}
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">Admin Panel</h1>
          <p className="text-sm text-muted-foreground">จัดการโฆษณา หมวดหมู่ ดีลพิเศษ และดูสถิติแบบเรียลไทม์</p>
        </div>
        <Button variant="secondary" onClick={onExit} className="ml-auto gap-2">
          <ArrowLeft className="h-4 w-4" aria-hidden /> กลับหน้าแรก
        </Button>
        <Button variant="ghost" onClick={onLogout} className="gap-2 text-muted-foreground hover:text-foreground">
          <LogOut className="h-4 w-4" aria-hidden /> ออกจากระบบ
        </Button>
      </div>

      <Tabs defaultValue="campaigns" className="w-full">
        <TabsList className="grid h-auto w-full grid-cols-3 gap-1 bg-card p-1 sm:grid-cols-5">
          <TabsTrigger value="campaigns" className="gap-1.5 py-2 text-xs sm:text-sm">
            <Megaphone className="h-4 w-4" aria-hidden /> โฆษณา
          </TabsTrigger>
          <TabsTrigger value="promotions" className="gap-1.5 py-2 text-xs sm:text-sm">
            <TicketPercent className="h-4 w-4" aria-hidden /> ดีล &amp; คูปอง
          </TabsTrigger>
          <TabsTrigger value="categories" className="gap-1.5 py-2 text-xs sm:text-sm">
            <Layers className="h-4 w-4" aria-hidden /> หมวดหมู่
          </TabsTrigger>
          <TabsTrigger value="stats" className="gap-1.5 py-2 text-xs sm:text-sm">
            <BarChart3 className="h-4 w-4" aria-hidden /> สถิติ
          </TabsTrigger>
          <TabsTrigger value="account" className="gap-1.5 py-2 text-xs sm:text-sm">
            <UserCog className="h-4 w-4" aria-hidden /> บัญชี
          </TabsTrigger>
        </TabsList>

        {/* Campaigns tab */}
        <TabsContent value="campaigns" className="mt-4">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold sm:text-lg">
              โฆษณาทั้งหมด ({filteredCampaigns.length})
            </h2>
            <div className="ml-auto flex w-full items-center gap-2 sm:w-auto">
              <div className="relative flex-1 sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  value={campSearch}
                  onChange={(e) => setCampSearch(e.target.value)}
                  placeholder="ค้นหาโฆษณา…"
                  className="h-10 rounded-xl bg-card pl-8 text-sm"
                  aria-label="ค้นหาโฆษณา"
                />
              </div>
              <Button onClick={() => { setEditingCamp(null); setCampDialog(true) }} className="shrink-0 gap-1.5">
                <Plus className="h-4 w-4" aria-hidden /> เพิ่มโฆษณา
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="flex h-40 items-center justify-center rounded-xl bg-card">
              <Loader2 className="h-7 w-7 animate-spin text-primary" />
            </div>
          ) : filteredCampaigns.length === 0 && campSearch ? (
            <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/60 text-muted-foreground">
              <SearchX className="h-8 w-8 opacity-50" aria-hidden />
              <p className="text-sm">ไม่พบโฆษณาที่ตรงกับ “{campSearch}”</p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-hidden rounded-xl border border-border/60 md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-secondary/40">
                      <TableHead className="w-[38%]">โฆษณา</TableHead>
                      <TableHead>ประเภท</TableHead>
                      <TableHead className="text-center">ยอดเข้าชม</TableHead>
                      <TableHead className="text-center">คลิก</TableHead>
                      <TableHead className="text-center">สถานะ</TableHead>
                      <TableHead className="text-right">จัดการ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCampaigns.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="h-11 w-[74px] shrink-0 overflow-hidden rounded-lg bg-secondary">
                              {c.coverImage && (
                                <img src={c.coverImage} alt="" className="h-full w-full object-cover" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 truncate font-semibold">
                                {c.title}
                                {c.isFeatured && <Badge className="border-0 bg-red-600/20 px-1.5 py-0 text-[9px] font-bold text-red-400">แบนเนอร์</Badge>}
                                {c.trending && <Flame className="h-3.5 w-3.5 text-amber-500" aria-hidden />}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">{c.category?.name ?? 'ไม่มีหมวด'}</p>
                              {(() => {
                                const st = getScheduleState(c)
                                const range = formatScheduleRange(c)
                                if (st === 'live' && !range) return null
                                return (
                                  <span className={cn(
                                    'mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold',
                                    st === 'upcoming' ? 'text-violet-400' : st === 'ended' ? 'text-red-400' : 'text-emerald-500'
                                  )}>
                                    {st === 'upcoming' ? '⏰ ยังไม่เริ่ม' : st === 'ended' ? '✕ หมดเวลา' : '● ตามเวลา'} {range}
                                  </span>
                                )
                              })()}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={cn(
                              'gap-1 border-0 text-[11px]',
                              c.type === 'GAME' ? 'bg-red-600/15 text-red-400' : 'bg-sky-600/15 text-sky-400'
                            )}
                          >
                            {c.type === 'GAME' ? <Gamepad2 className="h-3 w-3" /> : <Megaphone className="h-3 w-3" />}
                            {c.type === 'GAME' ? 'เกม' : 'ทั่วไป'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center text-sm">
                          <span className="flex items-center justify-center gap-1">
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                            {formatNumber(c.views)}
                          </span>
                        </TableCell>
                        <TableCell className="text-center text-sm">
                          <span className="flex items-center justify-center gap-1">
                            <MousePointerClick className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                            {formatNumber(c.clicks)}
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          <Switch checked={c.status === 'ACTIVE'} onCheckedChange={() => toggleStatus(c)}
                            aria-label={`สลับสถานะ ${c.title}`} />
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8"
                              aria-label={`แก้ไข ${c.title}`}
                              onClick={() => { setEditingCamp(c); setCampDialog(true) }}>
                              <Pencil className="h-4 w-4" aria-hidden />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                              aria-label={`ลบ ${c.title}`}
                              onClick={() => setDeleteCamp(c)}>
                              <Trash2 className="h-4 w-4" aria-hidden />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile cards */}
              <div className="grid gap-3 md:hidden">
                {filteredCampaigns.map((c) => (
                  <div key={c.id} className="flex gap-3 rounded-xl border border-border/60 bg-card p-3">
                    <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-secondary">
                      {c.coverImage && (
                        <img src={c.coverImage} alt="" className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 truncate text-sm font-bold">
                        {c.title}
                        {c.trending && <Flame className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden />}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {c.type === 'GAME' ? 'เกม' : 'ทั่วไป'} · {c.category?.name ?? 'ไม่มีหมวด'}
                      </p>
                      {(() => {
                        const st = getScheduleState(c)
                        const range = formatScheduleRange(c)
                        if (st === 'live' && !range) return null
                        return (
                          <span className={cn(
                            'text-[10px] font-semibold',
                            st === 'upcoming' ? 'text-violet-400' : st === 'ended' ? 'text-red-400' : 'text-emerald-500'
                          )}>
                            {st === 'upcoming' ? '⏰ ยังไม่เริ่ม' : st === 'ended' ? '✕ หมดเวลา' : '● ตามเวลา'} {range}
                          </span>
                        )
                      })()}
                      <p className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                        <span className="flex items-center gap-0.5"><Eye className="h-3 w-3" />{formatNumber(c.views)}</span>
                        <span className="flex items-center gap-0.5"><MousePointerClick className="h-3 w-3" />{formatNumber(c.clicks)}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden />
                      </p>
                    </div>
                    <div className="flex flex-col items-center justify-between gap-1">
                      <Switch checked={c.status === 'ACTIVE'} onCheckedChange={() => toggleStatus(c)}
                        aria-label={`สลับสถานะ ${c.title}`} />
                      <div className="flex gap-0.5">
                        <Button variant="ghost" size="icon" className="h-8 w-8"
                          aria-label={`แก้ไข ${c.title}`}
                          onClick={() => { setEditingCamp(c); setCampDialog(true) }}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                          aria-label={`ลบ ${c.title}`}
                          onClick={() => setDeleteCamp(c)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </TabsContent>

        {/* Promotions tab */}
        <TabsContent value="promotions" className="mt-4">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold sm:text-lg">
              ดีล &amp; คูปอง ({filteredPromotions.length})
            </h2>
            <div className="ml-auto flex w-full items-center gap-2 sm:w-auto">
              <div className="relative flex-1 sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  value={promoSearch}
                  onChange={(e) => setPromoSearch(e.target.value)}
                  placeholder="ค้นหาดีล / รหัส…"
                  className="h-10 rounded-xl bg-card pl-8 text-sm"
                  aria-label="ค้นหาดีลหรือรหัสคูปอง"
                />
              </div>
              <Button
                className="shrink-0 gap-1.5" onClick={() => { setEditingPromo(null); setPromoDialog(true) }}
              >
                <Plus className="h-4 w-4" aria-hidden /> เพิ่มดีล
              </Button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPromotions.map((p) => {
              const expired = p.expiresAt ? new Date(p.expiresAt).getTime() < Date.now() : false
              return (
                <div key={p.id} className="flex flex-col gap-2 rounded-xl border border-border/60 bg-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-1 text-sm font-bold">{p.title}</h3>
                    {p.discount && (
                      <Badge className="shrink-0 border-0 bg-amber-500 text-xs font-black text-black">{p.discount}</Badge>
                    )}
                  </div>
                  {p.description && <p className="line-clamp-2 text-xs text-muted-foreground">{p.description}</p>}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {p.code && <span className="rounded bg-secondary px-2 py-0.5 font-mono font-bold">{p.code}</span>}
                    {p.campaign && <span className="text-muted-foreground">→ {p.campaign.title}</span>}
                  </div>
                  <div className="mt-auto flex items-center justify-between border-t border-border/50 pt-2">
                    <div className="flex items-center gap-2">
                      <Switch checked={p.active} onCheckedChange={async (v) => {
                        await fetch(`/api/promotions/${p.id}`, {
                          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ active: v }),
                        })
                        refresh()
                      }} aria-label={`เปิด/ปิด ${p.title}`} />
                      <span className={cn('text-xs', p.active ? 'text-green-500' : 'text-muted-foreground')}>
                        {p.active ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
                      </span>
                      {expired && <span className="text-xs text-red-400">หมดอายุ</span>}
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`แก้ไข ${p.title}`}
                        onClick={() => { setEditingPromo(p); setPromoDialog(true) }}>
                        <Pencil className="h-4 w-4" aria-hidden />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                        aria-label={`ลบ ${p.title}`} onClick={() => setDeletePromo(p)}>
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })}
            {filteredPromotions.length === 0 && (
              <p className="col-span-full rounded-xl border border-dashed border-border/60 p-8 text-center text-sm text-muted-foreground">
                {promoSearch
                  ? `ไม่พบดีลที่ตรงกับ “${promoSearch}”`
                  : <>ยังไม่มีดีลหรือคูปอง กด &quot;เพิ่มดีล&quot; เพื่อสร้างรายการแรก</>}
              </p>
            )}
          </div>
        </TabsContent>

        {/* Categories tab */}
        <TabsContent value="categories" className="mt-4">
          <div className="mb-3 flex items-center gap-2">
            <h2 className="text-base font-bold sm:text-lg">หมวดหมู่ ({categories.length})</h2>
            <Button
              className="ml-auto gap-1.5" onClick={() => { setEditingCat(null); setCatDialog(true) }}
            >
              <Plus className="h-4 w-4" aria-hidden /> เพิ่มหมวดหมู่
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <div key={cat.id} className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3.5">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: cat.color ?? '#ef4444' }}
                >
                  <Layers className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">
                    {cat.name}{cat.nameTh ? ` · ${cat.nameTh}` : ''}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {cat.slug} · {cat._count?.campaigns ?? 0} แคมเปญ ·{' '}
                    {cat.scope === 'GAME' ? 'เกม' : cat.scope === 'GENERAL' ? 'ทั่วไป' : 'ทั้งสอง'}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`แก้ไข ${cat.name}`}
                    onClick={() => { setEditingCat(cat); setCatDialog(true) }}>
                    <Pencil className="h-4 w-4" aria-hidden />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                    aria-label={`ลบ ${cat.name}`} onClick={() => setDeleteCat(cat)}>
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* Stats tab */}
        <TabsContent value="stats" className="mt-4">
          <div className="mb-3 flex items-center gap-2">
            <h2 className="text-base font-bold sm:text-lg">รายงานสถิติ</h2>
            <Button
              variant="secondary"
              className="ml-auto gap-2"
              onClick={() => {
                exportCampaignsCSV(campaigns)
                toast.success('ดาวน์โหลดรายงาน CSV เรียบร้อยแล้ว')
              }}
              disabled={campaigns.length === 0}
            >
              <Download className="h-4 w-4" aria-hidden /> Export CSV
            </Button>
          </div>
          <StatsView />
        </TabsContent>

        {/* Account tab */}
        <TabsContent value="account" className="mt-4">
          <AccountSettings />
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <CampaignFormDialog
        open={campDialog} onOpenChange={setCampDialog}
        editing={editingCamp} categories={categories} onSaved={refresh}
      />
      <PromotionFormDialog
        open={promoDialog} onOpenChange={setPromoDialog}
        editing={editingPromo} campaigns={campaigns} onSaved={refresh}
      />
      <CategoryFormDialog
        open={catDialog} onOpenChange={setCatDialog}
        editing={editingCat} onSaved={refresh}
      />

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && (setDeleteCamp(null), setDeletePromo(null), setDeleteCat(null))}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ยืนยันการลบ</AlertDialogTitle>
            <AlertDialogDescription>
              คุณต้องการลบ{deleteLabel}ใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); confirmDelete() }}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              ลบเลย
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
