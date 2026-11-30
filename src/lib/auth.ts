// ระบบยืนยันตัวตนจริงสำหรับ PromoterHub (ฝั่งเซิร์ฟเวอร์เท่านั้น)
// bcrypt สำหรับรหัสผ่าน + JWT (jose) ใน httpOnly cookie สำหรับ session
import 'server-only'
import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'

const SESSION_COOKIE = 'ph_session'
const DEFAULT_MAX_AGE_DAYS = 7

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET
  if (!secret || secret.length < 16) {
    // สำรองไว้เผื่อกรณี deploy ลืมตั้งค่า — บังคับให้เห็นชัดใน log
    throw new Error('AUTH_SECRET ไม่ได้ถูกตั้งค่าใน .env (ต้องมีความยาวอย่างน้อย 16 ตัวอักษร)')
  }
  return new TextEncoder().encode(secret)
}

function getMaxAgeSeconds(): number {
  const days = Number(process.env.SESSION_MAX_AGE_DAYS) || DEFAULT_MAX_AGE_DAYS
  return days * 24 * 60 * 60
}

export interface AdminSession {
  userId: string
  username: string
  name: string
  role: string
}

// ---------- รหัสผ่าน ----------
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12)
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash)
}

// ---------- Session ----------
export async function createSession(user: AdminSession): Promise<void> {
  const maxAge = getMaxAgeSeconds()
  const token = await new SignJWT({ username: user.username, name: user.name, role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.userId)
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .sign(getSecretKey())

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge,
    path: '/',
  })
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
}

// อ่าน session ปัจจุบัน (ถ้าไม่ได้ล็อกอินจะได้ null)
export async function getSession(): Promise<AdminSession | null> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(SESSION_COOKIE)?.value
    if (!token) return null

    const { payload } = await jwtVerify(token, getSecretKey())
    if (!payload.sub) return null

    // ตรวจว่าบัญชียังมีอยู่จริงในฐานข้อมูล (กันกรณีลบบัญชีแล้ว token ยังหลงเหลือ)
    const user = await db.adminUser.findUnique({
      where: { id: payload.sub },
      select: { id: true, username: true, name: true, role: true },
    })
    if (!user) return null

    return { userId: user.id, username: user.username, name: user.name, role: user.role }
  } catch {
    return null
  }
}

// Guard สำหรับ API ที่ต้องล็อกอิน — คืน session หรือ null
export async function requireSession(): Promise<AdminSession | null> {
  return getSession()
}

// ---------- Bootstrap บัญชีแรก ----------
// สร้างบัญชีผู้ดูแลคนแรกจากค่า .env ถ้ายังไม่มีบัญชีใดในระบบ (ใช้ครั้งเดียวตอนติดตั้งจริง)
export async function ensureInitialAdmin(): Promise<void> {
  const count = await db.adminUser.count()
  if (count > 0) return

  const username = (process.env.ADMIN_USERNAME || 'admin').trim()
  const password = process.env.ADMIN_PASSWORD || ''
  if (!password) {
    console.error('[auth] ไม่มีบัญชีผู้ดูแลในระบบและไม่ได้ตั้ง ADMIN_PASSWORD ใน .env')
    return
  }
  const passwordHash = await hashPassword(password)
  await db.adminUser.create({
    data: { username, passwordHash, name: 'เจ้าของแอป', role: 'OWNER' },
  })
  console.log(`[auth] สร้างบัญชีผู้ดูแลเริ่มต้นสำเร็จ: ${username}`)
}
