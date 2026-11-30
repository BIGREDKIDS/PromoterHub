import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import {
  verifyPassword, createSession, ensureInitialAdmin,
} from '@/lib/auth'
import { rateLimit, getClientIp } from '@/lib/rate-limit'

const loginSchema = z.object({
  username: z.string().min(1, 'กรุณากรอกชื่อผู้ใช้').max(64),
  password: z.string().min(1, 'กรุณากรอกรหัสผ่าน').max(128),
})

export async function POST(req: NextRequest) {
  try {
    // จำกัด 8 ครั้ง / 10 นาที ต่อ IP ป้องกันการเดารหัสผ่าน
    const ip = getClientIp(req)
    const rl = rateLimit(`login:${ip}`, 8, 10 * 60 * 1000)
    if (!rl.ok) {
      return NextResponse.json(
        { error: `พยายามหลายครั้งเกินไป ลองอีกครั้งใน ${Math.ceil(rl.retryAfterSec / 60)} นาที` },
        { status: 429 },
      )
    }

    const body = await req.json().catch(() => null)
    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'ข้อมูลไม่ถูกต้อง' }, { status: 400 })
    }

    // ถ้ายังไม่มีบัญชีในระบบเลย ให้สร้างบัญชีแรกจากค่า .env อัตโนมัติ
    await ensureInitialAdmin()

    const user = await db.adminUser.findUnique({ where: { username: parsed.data.username.trim() } })
    const valid = user ? await verifyPassword(parsed.data.password, user.passwordHash) : false

    if (!user || !valid) {
      // ข้อความเดียวกันทั้งสองกรณี ไม่เปิดเผยว่าชื่อผู้ใช้มีจริงหรือไม่
      return NextResponse.json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' }, { status: 401 })
    }

    await db.adminUser.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })

    await createSession({ userId: user.id, username: user.username, name: user.name, role: user.role })
    return NextResponse.json({ ok: true, user: { username: user.username, name: user.name, role: user.role } })
  } catch (err) {
    console.error('[auth/login]', err)
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในเซิร์ฟเวอร์' }, { status: 500 })
  }
}
