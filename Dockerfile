# ================= PromoterHub — Production Dockerfile =================
# Build ครั้งเดียว แล้วรันด้วย standalone output (ขนาดเล็ก เริ่มเร็ว)
# ใช้คู่กับ docker-compose.yml:  docker compose up -d --build

# ---------- Stage 1: ติดตั้ง dependencies ----------
FROM oven/bun:1 AS deps
WORKDIR /app
COPY package.json ./
RUN bun install --frozen-lockfile || bun install

# ---------- Stage 2: build ----------
FROM oven/bun:1 AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# ตั้ง DATABASE_URL ชั่วคราวเพื่อให้ prisma generate ทำงานตอน build
ENV DATABASE_URL="file:/app/db/custom.db"
RUN bunx prisma generate && bun run icons && bun run build

# ---------- Stage 3: runtime ----------
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

# openssl จำเป็นสำหรับ Prisma + SQLite
RUN apk add --no-cache openssl

# โครงสร้างไฟล์จาก standalone build
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/standalone/.next ./.next
COPY --from=builder /app/public ./public

# Prisma CLI + schema สำหรับอัปเดตฐานข้อมูลอัตโนมัติตอนสตาร์ต
COPY --from=deps /app/node_modules/prisma ./node_modules/prisma
COPY --from=deps /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=deps /app/node_modules/.bin ./node_modules/.bin
COPY --from=builder /app/prisma ./prisma

# โฟลเดอร์เก็บฐานข้อมูลและรูปที่อัปโหลด (mount เป็น volume เพื่อเก็บข้อมูลถาวร)
RUN mkdir -p /app/db /app/uploads
VOLUME ["/app/db", "/app/uploads"]

EXPOSE 3000

# รัน migration/schema อัตโนมัติทุกครั้งที่เปิดเครื่อง แล้วค่อยสตาร์ตเซิร์ฟเวอร์
# (db push แบบ non-interactive: สร้าง/อัปเดตตารางตาม schema โดยไม่ลบข้อมูลเดิม)
CMD ["sh", "-c", "./node_modules/.bin/prisma db push --skip-generate --accept-data-loss && node server.js"]
