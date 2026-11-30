'use client'

import { useEffect, useState } from 'react'
import { Gamepad2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Dashboard } from '@/components/promoter/dashboard'
import { AdminPanel } from '@/components/promoter/admin-panel'
import { LoginDialog } from '@/components/promoter/login-dialog'
import { InstallButton } from '@/components/promoter/install-button'
import { NotificationBell } from '@/components/promoter/notifications'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 10_000, retry: 1, refetchOnWindowFocus: false },
  },
})

type View = 'dashboard' | 'admin'

export default function PromoterHubPage() {
  const [view, setView] = useState<View>('dashboard')
  const [loginOpen, setLoginOpen] = useState(false)
  const [authed, setAuthed] = useState<boolean | null>(null) // null = ยังไม่รู้ผล

  // ตรวจ session จริงจากเซิร์ฟเวอร์ (httpOnly cookie) ตอนเปิดหน้า
  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => setAuthed(Boolean(d.authenticated)))
      .catch(() => setAuthed(false))
  }, [])

  const handleAdminClick = () => {
    if (authed) {
      setView('admin')
    } else {
      setLoginOpen(true)
    }
  }

  const handleExitAdmin = () => {
    setView('dashboard')
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // แม้เรียกไม่สำเร็จก็ให้ออกจากโหมดผู้ดูแลฝั่งหน้าจอก่อน
    }
    setAuthed(false)
    setView('dashboard')
    toast.success('ออกจากระบบเรียบร้อย')
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [view])

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex min-h-screen flex-col bg-background">
        {/* Header */}
        <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6">
            <button
              onClick={() => setView('dashboard')}
              className="flex items-center gap-2.5 transition-opacity hover:opacity-85"
              aria-label="PromoterHub หน้าแรก"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-red-800 shadow-lg shadow-red-950/50">
                <Gamepad2 className="h-5 w-5 text-white" aria-hidden />
              </span>
              <span className="text-left">
                <span className="block text-lg font-extrabold leading-none tracking-tight">
                  Promoter<span className="text-primary">Hub</span>
                </span>
                <span className="block text-[10px] font-medium leading-tight text-muted-foreground">
                  ศูนย์รวมโปรโมทเกม &amp; โฆษณา
                </span>
              </span>
            </button>

            <div className="ml-auto flex items-center gap-2">
              {view === 'admin' ? (
                <span className="flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1.5 text-xs font-bold text-primary">
                  <ShieldCheck className="h-4 w-4" aria-hidden /> โหมดผู้ดูแล
                </span>
              ) : (
                <>
                  <NotificationBell />
                  <InstallButton />
                  <Button
                    onClick={handleAdminClick}
                    variant="secondary"
                    className="h-10 gap-2 rounded-xl px-4 text-sm font-bold"
                  >
                    <ShieldCheck className="h-4 w-4 text-primary" aria-hidden />
                    <span className="hidden sm:inline">สำหรับผู้ดูแล</span>
                    <span className="sm:hidden">Admin</span>
                  </Button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Main */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 md:py-8">
          {view === 'dashboard' ? (
            <Dashboard />
          ) : (
            <AdminPanel onExit={handleExitAdmin} onLogout={handleLogout} />
          )}
          {view === 'admin' && (
            <div className="mt-4 text-center">
              <button
                onClick={handleLogout}
                className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                ลงชื่อออกจากโหมดผู้ดูแล
              </button>
            </div>
          )}
        </main>

        {/* Footer — sticky bottom */}
        <footer className="mt-auto border-t border-border/60 bg-card/50">
          <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-1 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center sm:flex-row sm:px-6 sm:text-left">
            <p className="text-xs text-muted-foreground">
              © 2569 PromoterHub — แพลตฟอร์มศูนย์กลางโปรโมทเกม โฆษณา และแคมเปญการตลาด
            </p>
            <p className="text-[11px] text-muted-foreground/70">
              สร้างด้วย Next.js · Prisma · Tailwind CSS
            </p>
          </div>
        </footer>

        <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} onSuccess={() => { setAuthed(true); setView('admin') }} />
      </div>
    </QueryClientProvider>
  )
}
