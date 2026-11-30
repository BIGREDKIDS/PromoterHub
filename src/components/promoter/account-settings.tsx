'use client'

// ตั้งค่าบัญชีผู้ดูแล: ดูข้อมูลบัญชี + เปลี่ยนรหัสผ่านด้วยตัวเอง
import { useEffect, useState } from 'react'
import { Eye, EyeOff, KeyRound, Loader2, ShieldCheck, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'

interface MeResponse {
  authenticated: boolean
  user?: { username: string; name: string; role: string }
}

export function AccountSettings() {
  const [me, setMe] = useState<MeResponse | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then(setMe)
      .catch(() => setMe({ authenticated: false }))
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return

    if (newPassword !== confirmPassword) {
      toast.error('รหัสผ่านใหม่กับยืนยันรหัสผ่านไม่ตรงกัน')
      return
    }

    setSaving(true)
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'เปลี่ยนรหัสผ่านไม่สำเร็จ')
        return
      }
      toast.success('เปลี่ยนรหัสผ่านสำเร็จ — ครั้งต่อไปให้ใช้รหัสผ่านใหม่')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch {
      toast.error('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้')
    } finally {
      setSaving(false)
    }
  }

  const roleLabel = me?.user?.role === 'OWNER' ? 'เจ้าของแอป' : 'ผู้ดูแลระบบ'

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* ข้อมูลบัญชี */}
      <div className="rounded-2xl border border-border/60 bg-card p-5">
        <h2 className="flex items-center gap-2 text-base font-bold">
          <UserRound className="h-5 w-5 text-primary" aria-hidden /> ข้อมูลบัญชี
        </h2>
        <Separator className="my-4" />
        {me === null ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> กำลังโหลด...
          </div>
        ) : me.authenticated && me.user ? (
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">ชื่อผู้ใช้</dt>
              <dd className="font-bold">{me.user.username}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">ชื่อที่แสดง</dt>
              <dd className="font-bold">{me.user.name}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">ระดับสิทธิ์</dt>
              <dd>
                <Badge className="gap-1 bg-primary/15 text-primary hover:bg-primary/15">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> {roleLabel}
                </Badge>
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">ไม่ได้ล็อกอิน</p>
        )}
        <p className="mt-4 rounded-lg bg-muted/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
          ความปลอดภัย: รหัสผ่านถูกเข้ารหัสด้วย bcrypt และ session เก็บใน cookie แบบ httpOnly
          แนะนำให้เปลี่ยนรหัสผ่านหลังใช้งานครั้งแรก
        </p>
      </div>

      {/* เปลี่ยนรหัสผ่าน */}
      <div className="rounded-2xl border border-border/60 bg-card p-5">
        <h2 className="flex items-center gap-2 text-base font-bold">
          <KeyRound className="h-5 w-5 text-primary" aria-hidden /> เปลี่ยนรหัสผ่าน
        </h2>
        <Separator className="my-4" />
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="acc-current">รหัสผ่านปัจจุบัน</Label>
            <Input
              id="acc-current"
              type={showPw ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="h-11"
              autoComplete="current-password"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="acc-new">รหัสผ่านใหม่</Label>
            <div className="relative">
              <Input
                id="acc-new"
                type={showPw ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="h-11 pr-10"
                autoComplete="new-password"
                minLength={8}
                required
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                aria-label={showPw ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
              >
                {showPw ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">อย่างน้อย 8 ตัวอักษร มีตัวอักษรและตัวเลข</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="acc-confirm">ยืนยันรหัสผ่านใหม่</Label>
            <Input
              id="acc-confirm"
              type={showPw ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="h-11"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>
          <Button type="submit" disabled={saving} className="h-11 w-full gap-2 rounded-xl font-bold sm:w-auto">
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {saving ? 'กำลังบันทึก...' : 'บันทึกรหัสผ่านใหม่'}
          </Button>
        </form>
      </div>
    </div>
  )
}
