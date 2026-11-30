'use client'

// รายการโปรด — เก็บ id ของแคมเปญที่ผู้ใช้กดถูกใจ ลง localStorage
const KEY = 'promoterhub_favorites'

export function getFavorites(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(KEY)
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function isFavorite(id: string): boolean {
  return getFavorites().includes(id)
}

export function toggleFavorite(id: string): boolean {
  const list = getFavorites()
  const idx = list.indexOf(id)
  const next = idx >= 0 ? list.filter((x) => x !== id) : [...list, id]
  localStorage.setItem(KEY, JSON.stringify(next))
  // แจ้งเตือนทุก component ที่เปิดฟังอยู่ (แท็บเดียวกัน)
  window.dispatchEvent(new CustomEvent('promoterhub:favorites-changed', { detail: { id, favorited: idx < 0 } }))
  return idx < 0 // true = เพิ่มเข้ารายการโปรด
}
