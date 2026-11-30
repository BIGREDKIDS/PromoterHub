'use client'

// ตัวระบุเซสชันแบบไม่ระบุตัวตน ใช้กับการนับสถิติ
export function getSessionId(): string {
  if (typeof window === 'undefined') return ''
  const KEY = 'promoterhub_session'
  let id = localStorage.getItem(KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(KEY, id)
  }
  return id
}

// บันทึกสถิติ VIEW/CLICK ไปยัง API
export async function trackInteraction(campaignId: string, type: 'VIEW' | 'CLICK') {
  try {
    await fetch(`/api/campaigns/${campaignId}/interact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, sessionId: getSessionId() }),
    })
  } catch {
    // เงียบไว้ — การนับสถิติไม่ควรทำให้ UX พัง
  }
}

// นับ VIEW ครั้งเดียวต่อเซสชันต่อแคมเปญ
export function trackViewOnce(campaignId: string) {
  if (typeof window === 'undefined') return
  const KEY = 'promoterhub_viewed'
  const seen = JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as string[]
  if (seen.includes(campaignId)) return
  seen.push(campaignId)
  sessionStorage.setItem(KEY, JSON.stringify(seen))
  trackInteraction(campaignId, 'VIEW')
}

// เปิดลิงก์ภายนอกพร้อมนับ CLICK
export function openCampaignLink(campaignId: string, link: string) {
  trackInteraction(campaignId, 'CLICK')
  if (link && link !== '#') {
    window.open(link, '_blank', 'noopener,noreferrer')
  }
}

// แชร์แคมเปญ — ใช้ Web Share API ถ้ามี ไม่มีก็คัดลอกลิงก์ไปคลิปบอร์ด
export async function shareCampaign(campaign: { id: string; title: string; description: string; ctaLink: string }): Promise<'shared' | 'copied' | 'failed'> {
  const url = campaign.ctaLink && campaign.ctaLink !== '#' ? campaign.ctaLink : window.location.origin
  const text = `${campaign.title} — ${campaign.description}`.slice(0, 180)
  try {
    if (navigator.share) {
      await navigator.share({ title: campaign.title, text, url })
      return 'shared'
    }
    await navigator.clipboard.writeText(`${text}\n${url}`)
    return 'copied'
  } catch (err) {
    // AbortError = ผู้ใช้กดปิดเอง ไม่ถือว่า fail
    if (err instanceof DOMException && err.name === 'AbortError') return 'shared'
    try {
      await navigator.clipboard.writeText(url)
      return 'copied'
    } catch {
      return 'failed'
    }
  }
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  // locale th-TH จะแสดงปี พ.ศ. ให้อัตโนมัติ
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatNumber(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
  return String(n)
}
