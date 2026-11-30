# PromoterHub — คู่มือติดตั้งบนคลาวด์/เซิร์ฟเวอร์จริง

แอปนี้เป็นแอปพลิเคชัน **production จริง** (ไม่ใช่เดโม): มีระบบบัญชีผู้ดูแลด้วยชื่อผู้ใช้/รหัสผ่าน,
session แบบ httpOnly cookie, และฐานข้อมูล SQLite ที่เก็บถาวร สามารถ deploy ขึ้นเซิร์ฟเวอร์
คลาวด์ได้ทันทีด้วย 2 วิธีด้านล่าง

---

## ขั้นเตรียม (ทุกวิธี)

1. เซิร์ฟเวอร์ Linux (Ubuntu 22.04+ / Debian 12) หรือบริการคลาวด์ เช่น AWS Lightsail, DigitalOcean,
   Vultr, GCP, Azure, หรือ VPS ไทยอย่าง ThaiHost/CAT
2. เปิดพอร์ต 3000 (หรือ map เป็น 80/443 ผ่าน reverse proxy)
3. โคลนโค้ดจาก GitHub repo ของโปรเจกต์นี้ลงเซิร์ฟเวอร์

```bash
git clone <URL-ของ-repo> promoterhub
cd promoterhub
```

---

## วิธีที่ 1: Docker (แนะนำ — ง่ายที่สุด, สตาร์ตอัตโนมัติเมื่อรีบูต)

ต้องมี Docker + Docker Compose ติดตั้งแล้ว:

```bash
# 1) สร้างไฟล์ตั้งค่า
cp .env.example .env

# 2) สร้างกุญแจ session แล้วใส่ใน .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
nano .env   # แก้ AUTH_SECRET และ ADMIN_PASSWORD

# 3) สร้างและรัน (ดาวน์โหลด + build อัตโนมัติ)
docker compose up -d --build
```

เสร็จแล้วเปิดเว็บที่ `http://IP-เซิร์ฟเวอร์:3000`
- เซิร์ฟเวอร์ **สตาร์ตเองทุกครั้งที่เครื่องรีบูต** (`restart: unless-stopped`)
- ถ้าแอปล้ม Docker จะรีสตาร์ตให้เอง
- ข้อมูล (ฐานข้อมูล + รูปอัปโหลด) เก็บใน Docker volume ถาวร
- อัปเดตเวอร์ชันใหม่: `git pull && docker compose up -d --build`

---

## วิธีที่ 2: รันตรงบน VPS ด้วย PM2 (สคริปต์อัตโนมัติ)

ต้องมี Node.js 20+, bun, และ PM2:

```bash
# ติดตั้งเครื่องมือ (ครั้งเดียว)
curl -fsSL https://bun.sh/install | bash
sudo npm i -g pm2

# deploy อัตโนมัติทุกขั้นตอน
chmod +x deploy/deploy.sh
./deploy/deploy.sh
```

สคริปต์จะทำให้ครบ: ติดตั้ง deps → สร้าง .env + กุญแจสุ่ม → อัปเดต schema → build →
รันผ่าน PM2 (แอปล้มรีสตาร์ตเอง, ใช้แรมเกินรีสตาร์ตเอง)

**ตั้งให้สตาร์ตอัตโนมัติเมื่อเปิดเครื่อง:**

```bash
pm2 startup          # รันคำสั่ง sudo ที่ระบบแสดงให้ 1 บรรทัด
pm2 save             # จำรายการแอปไว้สำหรับบูตครั้งถัดไป
```

---

## ครั้งแรกที่ใช้งาน

1. เปิดเว็บ → กดปุ่ม **สำหรับผู้ดูแล** → ล็อกอินด้วยบัญชีจาก `.env`
   (`ADMIN_USERNAME` / `ADMIN_PASSWORD` — ระบบสร้างบัญชีนี้ให้อัตโนมัติครั้งแรก)
2. ไปที่แท็บ **บัญชี** → **เปลี่ยนรหัสผ่าน** ทันทีเพื่อความปลอดภัย
3. เริ่มเพิ่มหมวดหมู่ โฆษณา และดีลได้เลย

## ความปลอดภัยที่ติดตั้งมาให้

- รหัสผ่านเข้ารหัส bcrypt (cost 12) — ไม่มีใครอ่านรหัสผ่านจากฐานข้อมูลได้
- Session เป็น JWT เก็บใน httpOnly + SameSite cookie (กัน XSS ขโมย session)
- จำกัดการลองล็อกอิน 8 ครั้ง/10 นาที ต่อ IP (กันเดารหัสผ่าน)
- API ทุกตัวที่แก้ไขข้อมูล (เพิ่ม/แก้/ลบ/อัปโหลด) ต้องมี session ผู้ดูแลเท่านั้น
- อัปโหลดรูปจำกัดชนิดไฟล์ (JPG/PNG/WebP/GIF) และขนาด 5 MB

## เชื่อมโดเมน + HTTPS (แนะนำสำหรับใช้งานจริง)

```bash
# ตัวอย่างด้วย Caddy (ให้ HTTPS อัตโนมัติ)
sudo apt install caddy
sudo nano /etc/caddy/Caddyfile
```

```
yourdomain.com {
    reverse_proxy 127.0.0.1:3000
}
```

```bash
sudo systemctl reload caddy
```

## สำรองข้อมูล

ข้อมูลทั้งหมดอยู่ใน 2 จุด — สำรองสม่ำเสมอ:

- `db/custom.db` (ฐานข้อมูลทั้งหมด)
- `uploads/` (รูปที่อัปโหลด)

```bash
# ตัวอย่างสำรองรายวันด้วย cron (3 ทุ่ม)
0 21 * * * tar czf /root/backup/promoterhub-$(date +\%F).tgz db/custom.db uploads/
```
