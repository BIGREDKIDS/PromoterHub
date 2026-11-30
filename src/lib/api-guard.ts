import { NextResponse } from 'next/server'
import { getSession, type AdminSession } from '@/lib/auth'

// ตรวจว่าผู้เรียกล็อกอินอยู่หรือไม่ — ถ้าไม่ใช่ คืน 401 พร้อมข้อความภาษาไทย
// ใช้ป้องกัน API จัดการข้อมูลทั้งหมด (POST/PUT/PATCH/DELETE)
export async function guardAdmin(): Promise<AdminSession | NextResponse> {
  const session = await getSession()
  if (!session) {
    return NextResponse.json(
      { error: 'ไม่ได้รับอนุญาต — กรุณาเข้าสู่ระบบผู้ดูแลก่อน' },
      { status: 401 },
    )
  }
  return session
}

export function isNextResponse(v: unknown): v is NextResponse {
  return v instanceof NextResponse
}
