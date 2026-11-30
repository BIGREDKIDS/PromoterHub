import type { Campaign } from '@/lib/types'

// สถานะตารางเวลาของแคมเปญ
export type ScheduleState = 'live' | 'upcoming' | 'ended'

// คำนวณสถานะตารางเวลาจาก startsAt / endsAt
// - live     : กำลังแสดงอยู่ (ไม่กำหนดเวลา หรืออยู่ในช่วงเวลา)
// - upcoming : ยังไม่ถึงเวลาเริ่ม
// - ended    : หมดเวลาแล้ว
export function getScheduleState(
  campaign: Pick<Campaign, 'startsAt' | 'endsAt'>,
  now: number = Date.now()
): ScheduleState {
  if (campaign.startsAt && new Date(campaign.startsAt).getTime() > now) return 'upcoming'
  if (campaign.endsAt && new Date(campaign.endsAt).getTime() < now) return 'ended'
  return 'live'
}

// ข้อความสรุปช่วงเวลาแสดง เช่น "15 ธ.ค. 2569, 10:00 → 20 ธ.ค. 2569, 23:59"
function fmt(d: Date): string {
  return d.toLocaleString('th-TH', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export function formatScheduleRange(
  campaign: Pick<Campaign, 'startsAt' | 'endsAt'>
): string {
  const start = campaign.startsAt ? fmt(new Date(campaign.startsAt)) : null
  const end = campaign.endsAt ? fmt(new Date(campaign.endsAt)) : null
  if (start && end) return `${start} → ${end}`
  if (start) return `เริ่ม ${start}`
  if (end) return `ถึงวันที่ ${end}`
  return ''
}

// เวลาที่เหลืออีกเท่าไร เช่น "อีก 3 วัน 5 ชม." / "อีก 42 นาที"
export function formatCountdown(target: string, now: number = Date.now()): string {
  const diff = new Date(target).getTime() - now
  if (diff <= 0) return ''
  const mins = Math.floor(diff / 60_000)
  const days = Math.floor(mins / 1440)
  const hours = Math.floor((mins % 1440) / 60)
  if (days > 0) return hours > 0 ? `อีก ${days} วัน ${hours} ชม.` : `อีก ${days} วัน`
  if (mins > 0) return `อีก ${mins} นาที`
  return 'อีกไม่กี่วินาที'
}

// แปลงค่า ISO เป็นรูปแบบ value ของ input[type=datetime-local] (YYYY-MM-DDTHH:mm) ในเวลาท้องถิ่น
export function toLocalInputValue(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// แปลงค่าจาก input[type=datetime-local] เป็น ISO (หรือ null ถ้าว่าง)
export function fromLocalInputValue(value: string): string | null {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}
