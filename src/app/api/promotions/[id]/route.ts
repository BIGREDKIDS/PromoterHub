import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { guardAdmin, isNextResponse } from '@/lib/api-guard'

export const dynamic = 'force-dynamic'

// PATCH /api/promotions/[id]
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // ตรวจสอบสิทธิ์: ต้องเข้าสู่ระบบผู้ดูแลก่อนจึงจะแก้ไขข้อมูลได้
  const __auth = await guardAdmin()
  if (isNextResponse(__auth)) return __auth
  try {
    const { id } = await params
    const body = await req.json()
    const existing = await db.promotion.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'ไม่พบโปรโมชั่นนี้' }, { status: 404 })

    const data: Record<string, unknown> = {}
    for (const key of ['title', 'description', 'code', 'discount', 'active', 'campaignId']) {
      if (key in body) data[key] = body[key]
    }
    if ('expiresAt' in body) {
      if (body.expiresAt) {
        const d = new Date(body.expiresAt)
        data.expiresAt = isNaN(d.getTime()) ? null : d
      } else {
        data.expiresAt = null
      }
    }

    const promotion = await db.promotion.update({
      where: { id },
      data,
      include: { campaign: { select: { id: true, title: true, ctaLink: true, coverImage: true } } },
    })
    return NextResponse.json({ promotion })
  } catch (error) {
    console.error('PATCH /api/promotions/[id] error:', error)
    return NextResponse.json({ error: 'ไม่สามารถแก้ไขโปรโมชั่นได้' }, { status: 500 })
  }
}

// DELETE /api/promotions/[id]
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // ตรวจสอบสิทธิ์: ต้องเข้าสู่ระบบผู้ดูแลก่อนจึงจะแก้ไขข้อมูลได้
  const __auth = await guardAdmin()
  if (isNextResponse(__auth)) return __auth
  try {
    const { id } = await params
    const existing = await db.promotion.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'ไม่พบโปรโมชั่นนี้' }, { status: 404 })

    await db.promotion.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/promotions/[id] error:', error)
    return NextResponse.json({ error: 'ไม่สามารถลบโปรโมชั่นได้' }, { status: 500 })
  }
}
