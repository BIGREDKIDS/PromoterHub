'use client'

import { useEffect, useRef, useState } from 'react'
import { CalendarClock, Loader2, Upload, X } from 'lucide-react'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import type { Campaign, Category } from '@/lib/types'
import { fromLocalInputValue, toLocalInputValue } from '@/lib/schedule'
import { toast } from 'sonner'

export interface CampaignDraft {
  id?: string
  title: string
  description: string
  type: 'GAME' | 'GENERAL'
  coverImage: string
  ctaLink: string
  ctaText: string
  status: 'ACTIVE' | 'INACTIVE'
  isFeatured: boolean
  trending: boolean
  categoryId: string
  startsAt: string // รูปแบบ datetime-local (ว่าง = ไม่กำหนด)
  endsAt: string
}

const EMPTY: CampaignDraft = {
  title: '',
  description: '',
  type: 'GAME',
  coverImage: '',
  ctaLink: '',
  ctaText: 'Play Now',
  status: 'ACTIVE',
  isFeatured: false,
  trending: false,
  categoryId: 'none',
  startsAt: '',
  endsAt: '',
}

export function CampaignFormDialog({
  open, onOpenChange, editing, categories, onSaved,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  editing: Campaign | null
  categories: Category[]
  onSaved: () => void
}) {
  const [draft, setDraft] = useState<CampaignDraft>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      if (editing) {
        setDraft({
          id: editing.id,
          title: editing.title,
          description: editing.description,
          type: editing.type === 'GENERAL' ? 'GENERAL' : 'GAME',
          coverImage: editing.coverImage ?? '',
          ctaLink: editing.ctaLink,
          ctaText: editing.ctaText,
          status: editing.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
          isFeatured: editing.isFeatured,
          trending: editing.trending,
          categoryId: editing.categoryId ?? 'none',
          startsAt: toLocalInputValue(editing.startsAt),
          endsAt: toLocalInputValue(editing.endsAt),
        })
      } else {
        setDraft(EMPTY)
      }
    }
  }, [open, editing])

  const set = <K extends keyof CampaignDraft>(key: K, value: CampaignDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }))

  const handleTypeChange = (type: 'GAME' | 'GENERAL') => {
    set('type', type)
    if (!editing) set('ctaText', type === 'GAME' ? 'Play Now' : 'Go to Site')
  }

  const handleUpload = async (file: File) => {
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'อัปโหลดไม่สำเร็จ')
      set('coverImage', data.url)
      toast.success('อัปโหลดรูปสำเร็จ')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'อัปโหลดไม่สำเร็จ')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const submit = async () => {
    if (!draft.title.trim()) return toast.error('กรุณากรอกชื่อโฆษณา')
    if (!draft.description.trim()) return toast.error('กรุณากรอกคำอธิบาย')
    if (!draft.ctaLink.trim()) return toast.error('กรุณากรอกลิงก์ปลายทาง')
    if (draft.startsAt && draft.endsAt && new Date(draft.endsAt) <= new Date(draft.startsAt)) {
      return toast.error('เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม')
    }

    setSaving(true)
    try {
      const payload = {
        ...draft,
        categoryId: draft.categoryId === 'none' ? null : draft.categoryId,
        startsAt: fromLocalInputValue(draft.startsAt),
        endsAt: fromLocalInputValue(draft.endsAt),
      }
      const res = await fetch(draft.id ? `/api/campaigns/${draft.id}` : '/api/campaigns', {
        method: draft.id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'บันทึกไม่สำเร็จ')
      toast.success(draft.id ? 'แก้ไขโฆษณาสำเร็จ' : 'เพิ่มโฆษณาสำเร็จ!', {
        description: draft.title,
      })
      onOpenChange(false)
      onSaved()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'บันทึกไม่สำเร็จ')
    } finally {
      setSaving(false)
    }
  }

  const filteredCats = categories.filter((c) =>
    draft.type === 'GAME' ? c.scope !== 'GENERAL' : c.scope !== 'GAME'
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            {editing ? 'แก้ไขโฆษณา' : 'เพิ่มโฆษณาใหม่'}
          </DialogTitle>
          <DialogDescription>
            กรอกข้อมูลแคมเปญให้ครบถ้วน ฟิลด์ที่มีเครื่องหมาย * จำเป็นต้องกรอก
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-1">
          <div className="grid gap-1.5">
            <Label htmlFor="c-title">ชื่อโฆษณา *</Label>
            <Input
              id="c-title" value={draft.title} placeholder="เช่น Dragon Legends M"
              onChange={(e) => set('title', e.target.value)}
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="c-desc">คำอธิบายสั้นๆ *</Label>
            <Textarea
              id="c-desc" value={draft.description} rows={3}
              placeholder="อธิบายแคมเปญหรือเกมแบบสั้นๆ น่าสนใจ"
              onChange={(e) => set('description', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>ประเภท *</Label>
              <Select value={draft.type} onValueChange={(v) => handleTypeChange(v as 'GAME' | 'GENERAL')}>
                <SelectTrigger aria-label="ประเภทโฆษณา"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="GAME">🎮 เกม</SelectItem>
                  <SelectItem value="GENERAL">📢 โฆษณาทั่วไป</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>หมวดหมู่</Label>
              <Select value={draft.categoryId} onValueChange={(v) => set('categoryId', v)}>
                <SelectTrigger aria-label="หมวดหมู่"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— ไม่ระบุ —</SelectItem>
                  {filteredCats.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.icon ? `${c.name}` : c.name}
                      {c.nameTh ? ` · ${c.nameTh}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label>รูปภาพปก</Label>
            <div className="flex gap-2">
              <Input
                value={draft.coverImage} placeholder="วาง URL รูปภาพ หรืออัปโหลดไฟล์"
                onChange={(e) => set('coverImage', e.target.value)}
              />
              <input
                ref={fileRef} type="file" accept="image/*" className="hidden"
                onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
              />
              <Button
                type="button" variant="secondary" onClick={() => fileRef.current?.click()}
                disabled={uploading} className="h-9 shrink-0 gap-1.5 px-3"
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                อัปโหลด
              </Button>
            </div>
            {draft.coverImage && (
              <div className="relative mt-1 h-28 w-full overflow-hidden rounded-lg border border-border/60 sm:w-48">
                <img src={draft.coverImage} alt="ตัวอย่างรูปปก" className="h-full w-full object-cover" />
                <button
                  type="button" aria-label="ลบรูปภาพ"
                  onClick={() => set('coverImage', '')}
                  className="absolute right-1.5 top-1.5 rounded-full bg-black/70 p-1 text-white hover:bg-black"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="c-link">ลิงก์ปลายทาง (CTA Link) *</Label>
              <Input
                id="c-link" value={draft.ctaLink} placeholder="https://..."
                onChange={(e) => set('ctaLink', e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="c-cta">ข้อความปุ่ม</Label>
              <Input
                id="c-cta" value={draft.ctaText} placeholder="Play Now / Go to Site"
                onChange={(e) => set('ctaText', e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-3 rounded-xl border border-border/60 bg-secondary/30 p-3">
            <div className="grid gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-primary" aria-hidden />
                <p className="text-sm font-semibold">ตารางเวลาแสดงผล (ไม่บังคับ)</p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="c-start">เริ่มแสดงเมื่อ</Label>
                  <Input
                    id="c-start" type="datetime-local" value={draft.startsAt}
                    onChange={(e) => set('startsAt', e.target.value)}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="c-end">สิ้นสุดเมื่อ</Label>
                  <Input
                    id="c-end" type="datetime-local" value={draft.endsAt}
                    onChange={(e) => set('endsAt', e.target.value)}
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                เว้นว่าง = แสดงทันทีและไม่มีวันสิ้นสุด — แคมเปญจะขึ้น "เร็ว ๆ นี้" ก่อนถึงเวลาเริ่ม
              </p>
            </div>
          </div>

          <div className="grid gap-3 rounded-xl border border-border/60 bg-secondary/30 p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">สถานะแสดงผล</p>
                <p className="text-xs text-muted-foreground">ปิดเมื่อไม่ต้องการแสดงบนหน้าแรก</p>
              </div>
              <Switch
                checked={draft.status === 'ACTIVE'}
                onCheckedChange={(v) => set('status', v ? 'ACTIVE' : 'INACTIVE')}
                aria-label="สถานะแสดงผล"
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">ไฮไลท์แบนเนอร์</p>
                <p className="text-xs text-muted-foreground">แสดงในสไลด์บนสุดของหน้าแรก</p>
              </div>
              <Switch checked={draft.isFeatured} onCheckedChange={(v) => set('isFeatured', v)} aria-label="ไฮไลท์แบนเนอร์" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">ติดเทรนด์</p>
                <p className="text-xs text-muted-foreground">แสดงป้าย &quot;มาแรง&quot; และจัดอันดับก่อน</p>
              </div>
              <Switch checked={draft.trending} onCheckedChange={(v) => set('trending', v)} aria-label="ติดเทรนด์" />
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            ยกเลิก
          </Button>
          <Button onClick={submit} disabled={saving} className="gap-2 min-w-[100px]">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {editing ? 'บันทึกการแก้ไข' : 'เพิ่มโฆษณา'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
