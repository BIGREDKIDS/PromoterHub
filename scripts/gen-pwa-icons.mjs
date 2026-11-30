// สร้างไอคอน PWA ขนาด 192/512 px จาก SVG ต้นฉบับ
import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const PUB = join(process.cwd(), 'public', 'icons')
mkdirSync(PUB, { recursive: true })

const iconSvg = (size) => `
<svg width="${size}" height="${size}" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1a0d0f"/>
      <stop offset="55%" stop-color="#7f1d1d"/>
      <stop offset="100%" stop-color="#dc2626"/>
    </linearGradient>
    <linearGradient id="pad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#ffe4e4"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)"/>
  <circle cx="256" cy="236" r="150" fill="#ffffff" opacity="0.06"/>
  <!-- gamepad body -->
  <path fill="url(#pad)" d="M186 172h140c50 0 88 38 96 86l10 62c6 38-24 72-62 72-20 0-38-9-50-25l-14-19h-90l-14 19c-12 16-30 25-50 25-38 0-68-34-62-72l10-62c8-48 46-86 86-86z"/>
  <!-- d-pad -->
  <rect x="150" y="270" width="24" height="76" rx="10" fill="#7f1d1d"/>
  <rect x="124" y="296" width="76" height="24" rx="10" fill="#7f1d1d"/>
  <!-- buttons -->
  <circle cx="330" cy="284" r="15" fill="#dc2626"/>
  <circle cx="368" cy="320" r="15" fill="#f59e0b"/>
  <!-- screen dot -->
  <circle cx="256" cy="236" r="26" fill="#dc2626"/>
  <circle cx="256" cy="236" r="12" fill="#ffffff"/>
  <!-- megaphone hint -->
  <path fill="#7f1d1d" opacity="0.85" d="M300 200l52-24v72l-52-24z"/>
</svg>`

for (const size of [192, 512]) {
  const out = join(PUB, `icon-${size}.png`)
  await sharp(Buffer.from(iconSvg(size))).resize(size, size).png().toFile(out)
  console.log('created', out)
}

// apple-touch-icon 180px (ไม่ต้องมีมุมโค้ง เพราะ iOS ตัดเอง)
const apple = join(PUB, 'apple-touch-icon.png')
await sharp(Buffer.from(iconSvg(180))).resize(180, 180).png().toFile(apple)
console.log('created', apple)

// favicon 32px
const fav = join(PUB, 'favicon-32.png')
await sharp(Buffer.from(iconSvg(32))).resize(32, 32).png().toFile(fav)
console.log('created', fav)
