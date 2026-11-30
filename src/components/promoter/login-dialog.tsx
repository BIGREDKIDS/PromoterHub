'use client'

// หน้าเข้าสู่ระบบผู้ดูแลด้วยบัญชีจริง (username + password)
// เชื่อมต่อ /api/auth/login — session เก็บใน httpOnly cookie
import { useState } from 'react'
import { Eye, EyeOff, Loader2, LockKeyhole, User } from 'lucide-react'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

export function LoginDialog({ open, onOpenChange, onSuccess }: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSuccess: () => void
}) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [checking, setChecking] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleOpenChange = (v: boolean) => {
    if (v) { setUsername(''); setPassword(''); setErrorMsg(null) }
    onOpenChange(v)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (checking) return
    setErrorMsg(null)
    setChecking(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErrorMsg(data.error || 'เข้าสู่ระบบไม่สำเร็จ')
        return
      }
      toast.success(`ยินดีต้อนรับ ${data.user?.name || 'ผู้ดูแล'}`)
      onOpenChange(false)
      onSuccess()
    } catch {
      setErrorMsg('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ ลองอีกครั้ง')
    } finally {
      setChecking(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <LockKeyhole className="h-5 w-5 text-primary" aria-hidden /> เข้าสู่ระบบผู้ดูแล
          </DialogTitle>
          <DialogDescription>
            ใช้บัญชีผู้ดูแลของแอปเพื่อจัดการโฆษณา แคมเปญ และดีลพิเศษ
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" autoComplete="on">
          <div className="space-y-1.5">
            <Label htmlFor="login-username">ชื่อผู้ใช้</Label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                id="login-username"
                name="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ชื่อผู้ใช้ของคุณ"
                className="h-11 pl-9"
                autoComplete="username"
                autoFocus
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-password">รหัสผ่าน</Label>
            <div className="relative">
              <Input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 pr-10"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
              {errorMsg}
            </p>
          )}

          <Button type="submit" disabled={checking} className="h-11 w-full gap-2 rounded-xl font-bold">
            {checking && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {checking ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
