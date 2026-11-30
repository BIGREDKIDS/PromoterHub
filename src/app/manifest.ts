import type { MetadataRoute } from 'next'

// PWA Manifest — ทำให้ PromoterHub ติดตั้งลงหน้าจอมือถือได้เหมือนแอปเนทีฟ
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PromoterHub — ศูนย์รวมโปรโมทเกมและโฆษณา',
    short_name: 'PromoterHub',
    description:
      'แพลตฟอร์มศูนย์กลางสำหรับการโปรโมทเกม โฆษณาทั่วไป และแคมเปญการตลาด รวมดีลพิเศษและคูปองเด็ด ๆ ไว้ที่นี่ที่เดียว',
    id: '/',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#171011',
    theme_color: '#171011',
    lang: 'th',
    categories: ['business', 'shopping', 'entertainment'],
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  }
}
