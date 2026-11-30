# PromoterHub

แพลตฟอร์มศูนย์กลางสำหรับโปรโมทเกม โฆษณาทั่วไป และแคมเปญการตลาด — production-ready, ไม่ใช่เดโม

## ความสามารถ

- **Dashboard สาธารณะ**: Banner สไลด์แคมเปญเด่น, กริดหมวดหมู่ (เกม / โฆษณาทั่วไป / มาแรง), การ์ดโปรโมชั่นพร้อมปุ่ม CTA, ค้นหา + เรียงลำดับ, บันทึกสถิติ view/click อัตโนมัติ
- **Admin Panel (แอปในตัว)**: เข้าสู่ระบบด้วยบัญชีจริง (username/password), จัดการโฆษณา ดีล & คูปอง หมวดหมู่ (เพิ่ม/แก้/ลบ), ตารางเวลาเปิด-ปิดแคมเปญอัตโนมัติ, สถิติ + Export CSV, อัปโหลดรูปปก, เปลี่ยนรหัสผ่าน
- **PWA**: ติดตั้งลงหน้าจอมือถือได้ พร้อมไอคอนครบ
- **ความปลอดภัย**: รหัสผ่าน bcrypt, session JWT ใน httpOnly cookie, rate limit การล็อกอิน, API แก้ไขข้อมูลทุกตัวต้องยืนยันตัวตน

## เทคโนโลยี

Next.js 16 (App Router) · TypeScript · Prisma + SQLite · Tailwind CSS 4 · shadcn/ui · TanStack Query

## เริ่มต้นอย่างรวดเร็ว (พัฒนา)

```bash
bun install
cp .env.example .env        # ตั้ง DATABASE_URL / AUTH_SECRET / ADMIN_PASSWORD
bunx prisma db push
bun run icons               # สร้างไอคอน PWA (ครั้งแรก)
bun run dev                 # http://localhost:3000
```

## Deploy ขึ้นคลาวด์/เซิร์ฟเวอร์จริง

ดูคู่มือละเอียดใน [DEPLOY.md](./DEPLOY.md) — รองรับ 2 วิธี:

| วิธี | คำสั่ง | จุดเด่น |
| --- | --- | --- |
| Docker (แนะนำ) | `docker compose up -d --build` | สตาร์ตเองเมื่อรีบูต, healthcheck, volume ถาวร |
| PM2 บน VPS | `./deploy/deploy.sh` | build + migrate + รันอัตโนมัติในสคริปต์เดียว |

## โครงสร้างหลัก

```
src/app/api/            REST API (campaigns, categories, promotions, auth, upload, stats)
src/components/promoter UI ทั้งหมด (dashboard, admin panel, login, account settings)
src/lib/                auth (bcrypt + JWT), api-guard, rate-limit, tracking, schedule
prisma/schema.prisma    5 ตาราง: Campaign, Category, Promotion, UserInteraction, AdminUser
```

## ไอคอน PWA

ไฟล์ PNG ใน `public/icons/` สร้างใหม่ได้ด้วย `node scripts/gen-pwa-icons.mjs`
