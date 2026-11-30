'use client'

import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import type { Campaign, Category, Promotion } from '@/lib/types'
import { toast } from 'sonner'
import { formatNumber } from '@/lib/tracking'

export interface PromotionDraft {
  id?: string
  title: string
  description: string
  code: string
  discount: string
  active: boolean
  expiresAt: string
  campaignId: string
}

const EMPTY: PromotionDraft = {
  title: '', description: '', code: '', discount: '',
  active: true, expiresAt: '', campaignId: 'none',
}

export function PromotionFormDialog({
  open, onOpenChange, editing, campaigns, onSaved,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  editing: Promotion | null
  campaigns: Campaign[]
  onSaved: () => void
}) {
  const [draft, setDraft] = useState<PromotionDraft>(EMPTY)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      if (editing) {
        setDraft({
          id: editing.id,
          title: editing.title,
          description: editing.description ?? '',
          code: editing.code ?? '',
          discount: editing.discount ?? '',
          active: editing.active,
          expiresAt: editing.expiresAt ? editing.expiresAt.slice(0, 10) : '',
          campaignId: editing.campaignId ?? 'none',
        })
      } else {
        setDraft(EMPTY)
      }
    }
  }, [open, editing])

  const set = <K extends keyof PromotionDraft>(key: K, value: PromotionDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }))

  const submit = async () => {
    if (!draft.title.trim()) return toast.error('กรุณากรอกชื่อโปรโมชั่น')
    setSaving(true)
    try {
      const res = await fetch(draft.id ? `/api/promotions/${draft.id}` : '/api/promotions', {
        method: draft.id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...draft,
          campaignId: draft.campaignId === 'none' ? null : draft.campaignId,
          expiresAt: draft.expiresAt || null,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'บันทึกไม่สำเร็จ')
      toast.success(draft.id ? 'แก้ไขโปรโมชั่นสำเร็จ' : 'เพิ่มโปรโมชั่นสำเร็จ!')
      onOpenChange(false)
      onSaved()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'บันทึกไม่สำเร็จ')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            {editing ? 'แก้ไขโปรโมชั่น' : 'เพิ่มดีล / คูปอง'}
          </DialogTitle>
          <DialogDescription className="sr-only">
            ฟอร์มกรอกข้อมูลดีลหรือคูปองส่วนลด
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-1">
          <div className="grid gap-1.5">
            <Label htmlFor="p-title">ชื่อดีล *</Label>
            <Input id="p-title" value={draft.title} placeholder="เช่น ลดสูงสุด 80%"
              onChange={(e) => set('title', e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="p-desc">รายละเอียด</Label>
            <Input id="p-desc" value={draft.description} placeholder="เงื่อนไขการใช้งานสั้นๆ"
              onChange={(e) => set('description', e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="p-code">รหัสคูปอง</Label>
              <Input id="p-code" value={draft.code} placeholder="SHOPMAX80"
                onChange={(e) => set('code', e.target.value.toUpperCase())} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="p-discount">ส่วนลด</Label>
              <Input id="p-discount" value={draft.discount} placeholder="-80%"
                onChange={(e) => set('discount', e.target.value)} />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label>แคมเปญที่เกี่ยวข้อง</Label>
            <Select value={draft.campaignId} onValueChange={(v) => set('campaignId', v)}>
              <SelectTrigger aria-label="แคมเปญ"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">— ไม่ระบุ —</SelectItem>
                {campaigns.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.title} ({formatNumber(c.clicks)} คลิก)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="p-exp">วันหมดอายุ</Label>
            <Input id="p-exp" type="date" value={draft.expiresAt}
              onChange={(e) => set('expiresAt', e.target.value)} />
          </div>
          <label className="flex items-center justify-between rounded-xl border border-border/60 bg-secondary/30 p-3">
            <span className="text-sm font-semibold">เปิดใช้งานคูปองนี้</span>
            <input type="checkbox" checked={draft.active} className="h-4 w-4 accent-red-600"
              onChange={(e) => set('active', e.target.checked)} />
          </label>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>ยกเลิก</Button>
          <Button onClick={submit} disabled={saving} className="gap-2 min-w-[100px]">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {editing ? 'บันทึก' : 'เพิ่มดีล'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export interface CategoryDraft {
  id?: string
  name: string
  nameTh: string
  slug: string
  icon: string
  color: string
  scope: 'GAME' | 'GENERAL' | 'ALL'
}

const CAT_EMPTY: CategoryDraft = { name: '', nameTh: '', slug: '', icon: 'Sparkles', color: '#ef4444', scope: 'GAME' }

export function CategoryFormDialog({
  open, onOpenChange, editing, onSaved,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  editing: Category | null
  onSaved: () => void
}) {
  const [draft, setDraft] = useState<CategoryDraft>(CAT_EMPTY)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      if (editing) {
        setDraft({
          id: editing.id,
          name: editing.name,
          nameTh: editing.nameTh ?? '',
          slug: editing.slug,
          icon: editing.icon ?? 'Sparkles',
          color: editing.color ?? '#ef4444',
          scope: (editing.scope as CategoryDraft['scope']) || 'GAME',
        })
      } else {
        setDraft(CAT_EMPTY)
      }
    }
  }, [open, editing])

  const set = <K extends keyof CategoryDraft>(key: K, value: CategoryDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }))

  const submit = async () => {
    if (!draft.name.trim()) return toast.error('กรุณากรอกชื่อหมวดหมู่')
    if (!draft.slug.trim()) return toast.error('กรุณากรอก slug')
    setSaving(true)
    try {
      const res = await fetch(draft.id ? `/api/categories/${draft.id}` : '/api/categories', {
        method: draft.id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'บันทึกไม่สำเร็จ')
      toast.success(draft.id ? 'แก้ไขหมวดหมู่สำเร็จ' : 'เพิ่มหมวดหมู่สำเร็จ!')
      onOpenChange(false)
      onSaved()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'บันทึกไม่สำเร็จ')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            {editing ? 'แก้ไขหมวดหมู่' : 'เพิ่มหมวดหมู่'}
          </DialogTitle>
          <DialogDescription className="sr-only">
            ฟอร์มกรอกข้อมูลหมวดหมู่โฆษณา
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="cat-name">ชื่อ (อังกฤษ) *</Label>
              <Input id="cat-name" value={draft.name} placeholder="RPG"
                onChange={(e) => set('name', e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="cat-th">ชื่อ (ไทย)</Label>
              <Input id="cat-th" value={draft.nameTh} placeholder="สวมบทบาท"
                onChange={(e) => set('nameTh', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="cat-slug">Slug *</Label>
              <Input id="cat-slug" value={draft.slug} placeholder="rpg"
                onChange={(e) => set('slug', e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label>ใช้กับ</Label>
              <Select value={draft.scope} onValueChange={(v) => set('scope', v as CategoryDraft['scope'])}>
                <SelectTrigger aria-label="ขอบเขต"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="GAME">เกม</SelectItem>
                  <SelectItem value="GENERAL">โฆษณาทั่วไป</SelectItem>
                  <SelectItem value="ALL">ทั้งสองประเภท</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="cat-icon">ไอคอน (lucide)</Label>
              <Input id="cat-icon" value={draft.icon} placeholder="Swords"
                onChange={(e) => set('icon', e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="cat-color">สีประจำหมวด</Label>
              <div className="flex items-center gap-2">
                <input id="cat-color" type="color" value={draft.color} className="h-9 w-10 cursor-pointer rounded border border-border bg-transparent"
                  onChange={(e) => set('color', e.target.value)} />
                <Input value={draft.color} onChange={(e) => set('color', e.target.value)} className="flex-1" />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>ยกเลิก</Button>
          <Button onClick={submit} disabled={saving} className="gap-2 min-w-[100px]">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {editing ? 'บันทึก' : 'เพิ่มหมวด'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
