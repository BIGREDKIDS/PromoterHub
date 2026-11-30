#!/usr/bin/env bash
# ============================================================
# PromoterHub — สคริปต์ deploy อัตโนมัติบน VPS (ไม่ใช้ Docker)
# ใช้ได้กับ Ubuntu/Debian ที่ติดตั้ง Node.js 20+ และ bun แล้ว
# การทำงาน: ติดตั้ง deps → สร้าง .env ถ้ายังไม่มี → build → รันด้วย PM2
# ============================================================
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> [1/5] ติดตั้ง dependencies"
bun install

echo "==> [2/5] ตรวจไฟล์ .env"
if [ ! -f .env ]; then
  cp .env.example .env
  # สร้าง AUTH_SECRET แบบสุ่มให้อัตโนมัติ
  SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
  sed -i "s|^AUTH_SECRET=.*|AUTH_SECRET=${SECRET}|" .env
  echo "    สร้าง .env ใหม่แล้ว — อย่าลืมตั้ง ADMIN_PASSWORD ในไฟล์ .env!"
fi
set -a; source .env; set +a

echo "==> [3/5] สร้าง Prisma Client และอัปเดตฐานข้อมูล"
bunx prisma generate
bunx prisma db push --accept-data-loss

echo "==> [4/5] Build production"
bun run icons
bun run build
mkdir -p logs uploads db

echo "==> [5/5] เริ่มเซิร์ฟเวอร์ด้วย PM2"
if pm2 describe promoterhub > /dev/null 2>&1; then
  pm2 restart ecosystem.config.js --update-env
else
  pm2 start ecosystem.config.js
fi
pm2 save

echo ""
echo "เสร็จสิ้น! PromoterHub รันอยู่ที่ http://$(hostname -I 2>/dev/null | awk '{print $1}'):3000"
echo "- ดูสถานะ:      pm2 status"
echo "- ดู log:        pm2 logs promoterhub"
echo "- สตาร์ตตอนบูต:  pm2 startup  (รันคำสั่งที่ระบบแสดงให้ครั้งเดียว)"
