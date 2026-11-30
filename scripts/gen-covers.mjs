// Generate modern gradient SVG cover images for seed campaigns
import { mkdirSync, writeFileSync } from 'fs'
import { join } from 'path'

const outDir = join(process.cwd(), 'public', 'covers')
mkdirSync(outDir, { recursive: true })

const covers = [
  { file: 'dragon-legends', grad: ['#7f1d1d', '#dc2626', '#f59e0b'], emoji: '🐉', title: 'DRAGON LEGENDS', sub: 'MMORPG OPEN BETA' },
  { file: 'shadow-fighter', grad: ['#18181b', '#3f3f46', '#ef4444'], emoji: '⚔️', title: 'SHADOW FIGHTER 5', sub: 'FIGHTING ARCADE' },
  { file: 'empire-clash', grad: ['#1e1b4b', '#6d28d9', '#c026d3'], emoji: '🏰', title: 'EMPIRE CLASH', sub: 'STRATEGY WAR' },
  { file: 'candy-blast', grad: ['#831843', '#db2777', '#fbbf24'], emoji: '🍬', title: 'CANDY BLAST MANIA', sub: 'CASUAL PUZZLE' },
  { file: 'racing-legends', grad: ['#0c4a6e', '#0284c7', '#22d3ee'], emoji: '🏎️', title: 'RACING LEGENDS 3D', sub: 'ARCADE RACING' },
  { file: 'world-dungeons', grad: ['#14532d', '#16a34a', '#a3e635'], emoji: '🗡️', title: 'WORLD OF DUNGEONS', sub: 'ROGUELIKE RPG' },
  { file: 'shopmax', grad: ['#500724', '#be123c', '#fb7185'], emoji: '🛍️', title: 'SHOPMAX MEGA SALE', sub: 'ลดสูงสุด 80%' },
  { file: 'yumeats', grad: ['#431407', '#ea580c', '#facc15'], emoji: '🍔', title: 'YUMEATS', sub: 'คูปองอาหารฟรีส่ง' },
  { file: 'streamflix', grad: ['#0f172a', '#334155', '#64748b'], emoji: '🎬', title: 'STREAMFLIX TH', sub: 'พรีเมียมฟรี 30 วัน' },
  { file: 'cryptopay', grad: ['#134e4a', '#0d9488', '#5eead4'], emoji: '💰', title: 'CRYPTOPAY WALLET', sub: 'รับโบนัส 100 THB' },
  { file: 'tripdee', grad: ['#1e3a8a', '#2563eb', '#60a5fa'], emoji: '✈️', title: 'TRIPDEE TRAVEL', sub: 'โรงแรมลด 45%' },
  { file: 'mecha-storm', grad: ['#312e81', '#4f46e5', '#818cf8'], emoji: '🤖', title: 'MECHA STORM', sub: 'ROBOT ARENA' },
]

function svg(c) {
  const [g1, g2, g3] = c.grad
  const id = c.file.replace(/-/g, '')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
  <defs>
    <linearGradient id="bg${id}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${g1}"/>
      <stop offset="55%" stop-color="${g2}"/>
      <stop offset="100%" stop-color="${g3}"/>
    </linearGradient>
    <radialGradient id="glow${id}" cx="30%" cy="20%" r="80%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="800" height="450" fill="url(#bg${id})"/>
  <rect width="800" height="450" fill="url(#glow${id})"/>
  <circle cx="640" cy="90" r="180" fill="#ffffff" opacity="0.08"/>
  <circle cx="120" cy="400" r="140" fill="#000000" opacity="0.18"/>
  <polygon points="0,450 260,450 90,300" fill="#000000" opacity="0.15"/>
  <polygon points="800,0 800,220 620,0" fill="#ffffff" opacity="0.10"/>
  <g opacity="0.95">
    <text x="400" y="215" font-size="150" text-anchor="middle">${c.emoji}</text>
  </g>
  <rect x="0" y="300" width="800" height="150" fill="#000000" opacity="0.35"/>
  <text x="42" y="372" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="52" fill="#ffffff" letter-spacing="1">${c.title}</text>
  <text x="44" y="412" font-family="Leelawadee UI, Noto Sans Thai, Arial, sans-serif" font-weight="500" font-size="26" fill="#ffffff" opacity="0.85">${c.sub}</text>
</svg>`
}

for (const c of covers) {
  writeFileSync(join(outDir, `${c.file}.svg`), svg(c), 'utf-8')
  console.log('created', c.file + '.svg')
}
console.log('done:', covers.length, 'covers')
