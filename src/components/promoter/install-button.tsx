'use client'

import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// ปุ่มติดตั้งแอปลงหน้าจอ — แสดงเมื่อเบราว์เซอร์รองรับ beforeinstallprompt
// และยังไม่ได้ติดตั้งแอปอยู่ (ไม่อยู่ในโหมด standalone)
export function InstallButton() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [showHint, setShowHint] = useState(false)

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    if (isStandalone) return

    const onPrompt = (e: Event) => {
      e.preventDefault()
      setDeferred(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    // iOS Safari ไม่มี beforeinstallprompt — แสดงปุ่มแนะนำติดตั้งแบบเบา ๆ แทน
    // (ย้ายการ setState ไปไว้ใน rAF callback กัน cascading render)
    const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent)
    const raf = isIOS ? requestAnimationFrame(() => setShowHint(true)) : 0
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  const handleInstall = async () => {
    if (!deferred) return
    await deferred.prompt()
    const choice = await deferred.userChoice
    if (choice.outcome === 'accepted') {
      setDeferred(null)
      setShowHint(false)
    }
  }

  if (!deferred && !showHint) return null

  return (
    <Button
      onClick={handleInstall}
      variant="secondary"
      className="h-10 gap-2 rounded-xl px-4 text-sm font-bold"
      aria-label="ติดตั้งแอป PromoterHub ลงเครื่อง"
      title="ติดตั้งแอปลงเครื่อง"
    >
      <Download className="h-4 w-4 text-primary" aria-hidden />
      <span className="hidden sm:inline">ติดตั้งแอป</span>
      <span className="sm:hidden">ติดตั้ง</span>
    </Button>
  )
}
