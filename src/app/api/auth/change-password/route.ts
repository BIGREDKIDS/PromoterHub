import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getSession, verifyPassword, hashPassword, createSession } from '@/lib/auth'
import { rateLimit, getClientIp } from '@/lib/rate-limit'

const changeSchema = z.object({
  currentPassword: z.string().min(1, 'กรุณากรอกรหัสผ่านปัจจุบัน').max(128),
  newPassword: z
    .string()
    .min(8, 'รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร')
    .max(128, 'รหัสผ่านยาวเกินไป')
    .regex(/[a-zA-Z]/, 'รหัสผ่านต้องมีตัวอักษรภาษาอังกฤษอย่างน้อย 1 ตัว')
    .regex(/[0-9]/, 'รหัสผ่านต้องมีตัวเลขอย่างน้อย 1 ตัว'),
})

export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบก่อน' }, { status: 401 })
    }

    const ip = getClientIp(req)
    const rl = rateLimit(`chpw:${ip}`, 10, 15 * 60 * 1000)
    if (!rl.ok) {
      return NextResponse.json({ error: 'พยายามหลายครั้งเกินไป ลองอีกครั้งภายหลัง' }, { status: 429 })
    }

    const body = await req.json().catch(() => null)
    const parsed = changeSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'ข้อมูลไม่ถูกต้อง' }, { status: 400 })
    }

    const user = await db.adminUser.findUnique({ where: { id: session.userId } })
    if (!user) {
      return NextResponse.json({ error: 'ไม่พบบัญชีผู้ใช้' }, { status: 404 })
    }

    const valid = await verifyPassword(parsed.data.currentPassword, user.passwordHash)
    if (!valid) {
      return NextResponse.json({ error: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' }, { status: 401 })
    }

    const same = await verifyPassword(parsed.data.newPassword, user.passwordHash)
    if (same) {
      return NextResponse.json({ error: 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม' }, { status: 400 })
    }

    const passwordHash = await hashPassword(parsed.data.newPassword)
    const updated = await db.adminUser.update({
      where: { id: user.id },
      data: { passwordHash },
    })

    // ออก session ใหม่เพื่อคงการล็อกอินไว้
    await createSession({ userId: updated.id, username: updated.username, name: updated.name, role: updated.role })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[auth/change-password]', err)
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในเซิร์ฟเวอร์' }, { status: 500 })
  }
}
