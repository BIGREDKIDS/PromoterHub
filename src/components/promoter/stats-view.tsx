'use client'

import {
  Eye, MousePointerClick, Megaphone, Activity, Percent, Layers,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
  AreaChart, Area,
} from 'recharts'
import type { Stats } from '@/lib/types'
import { formatNumber } from '@/lib/tracking'

export function StatsView() {
  const { data, isLoading } = useQuery({
    queryKey: ['stats'],
    queryFn: async () => {
      const res = await fetch('/api/stats')
      if (!res.ok) throw new Error('โหลดสถิติไม่สำเร็จ')
      const json = await res.json()
      return json.stats as Stats
    },
    refetchInterval: 15000,
  })

  if (isLoading || !data) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl bg-card">
        <Activity className="h-7 w-7 animate-pulse text-primary" aria-label="กำลังโหลด" />
      </div>
    )
  }

  const kpis = [
    { label: 'แคมเปญทั้งหมด', value: formatNumber(data.totalCampaigns), icon: Megaphone, sub: `เปิดใช้งาน ${data.activeCampaigns}` },
    { label: 'ยอดเข้าชม (Views)', value: formatNumber(data.views), icon: Eye, sub: `เกม ${data.gameCount} · ทั่วไป ${data.generalCount}` },
    { label: 'ยอดคลิก (Clicks)', value: formatNumber(data.clicks), icon: MousePointerClick, sub: 'จากปุ่ม CTA ทั้งหมด' },
    { label: 'CTR', value: `${data.ctr}%`, icon: Percent, sub: 'อัตราการคลิกต่อการชม' },
    { label: 'หมวดหมู่', value: String(data.totalCategories), icon: Layers, sub: 'หมวดที่เปิดใช้งาน' },
    { label: 'ดีล & คูปอง', value: String(data.activePromotions), icon: Activity, sub: 'โปรโมชั่นที่แสดงอยู่' },
  ]

  const daily = data.daily.map((d) => ({
    ...d,
    label: new Date(d.day).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }),
  }))

  return (
    <div className="flex flex-col gap-4">
      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-xl border border-border/60 bg-card p-4">
            <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
              <k.icon className="h-4 w-4 text-primary" aria-hidden /> {k.label}
            </div>
            <p className="text-2xl font-extrabold tracking-tight sm:text-3xl">{k.value}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border/60 bg-card p-4">
          <h3 className="mb-4 text-sm font-bold">ยอดเข้าชม &amp; คลิก 7 วันล่าสุด</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gv" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.97 0 0 / 8%)" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="oklch(0.68 0.008 20)" />
                <YAxis tick={{ fontSize: 11 }} stroke="oklch(0.68 0.008 20)" allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1a1517', border: '1px solid oklch(0.97 0 0 / 10%)', borderRadius: 10, fontSize: 12 }}
                  labelStyle={{ color: '#fff' }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="views" name="ยอดเข้าชม" stroke="#ef4444" fill="url(#gv)" strokeWidth={2} />
                <Area type="monotone" dataKey="clicks" name="ยอดคลิก" stroke="#22d3ee" fill="transparent" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border/60 bg-card p-4">
          <h3 className="mb-4 text-sm font-bold">แคมเปญที่ได้รับความนิยมสูงสุด (ตามยอดคลิก)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.topCampaigns.map((c) => ({ name: c.title.length > 14 ? c.title.slice(0, 14) + '…' : c.title, คลิก: c.clicks }))} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.97 0 0 / 8%)" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="oklch(0.68 0.008 20)" interval={0} angle={-18} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 11 }} stroke="oklch(0.68 0.008 20)" allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1a1517', border: '1px solid oklch(0.97 0 0 / 10%)', borderRadius: 10, fontSize: 12 }}
                  labelStyle={{ color: '#fff' }}
                />
                <Bar dataKey="คลิก" fill="#ef4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top list */}
      <div className="rounded-xl border border-border/60 bg-card p-4">
        <h3 className="mb-3 text-sm font-bold">ตารางอันดับแคมเปญยอดนิยม</h3>
        <div className="space-y-2">
          {data.topCampaigns.map((c, i) => {
            const ctr = c.views > 0 ? ((c.clicks / c.views) * 100).toFixed(1) : '0.0'
            return (
              <div key={c.id} className="flex items-center gap-3 rounded-lg bg-secondary/40 px-3 py-2">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black ${i === 0 ? 'bg-amber-500 text-black' : i === 1 ? 'bg-secondary text-foreground' : 'bg-secondary/70 text-muted-foreground'}`}>
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{c.title}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {c.type === 'GAME' ? 'เกม' : 'ทั่วไป'} · ดู {formatNumber(c.views)} · คลิก {formatNumber(c.clicks)}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-red-600/15 px-2.5 py-1 text-xs font-bold text-red-400">
                  CTR {ctr}%
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
