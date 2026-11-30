import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { guardAdmin, isNextResponse } from '@/lib/api-guard'

export const dynamic = 'force-dynamic'

// GET /api/promotions?active=1
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const active = searchParams.get('active')

    const where: Record<string, unknown> = {}
    if (active === '1') where.active = true

    const promotions = await db.promotion.findMany({
      where,
      include: { campaign: { select: { id: true, title: true, ctaLink: true, coverImage: true } } },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json({ promotions })
  } catch (error) {
    console.error('GET /api/promotions error:', error)
    return NextResponse.json({ error: 'ไม่สามารถดึงข้อมูลโปรโมชั่นได้' }, { status: 500 })
  }
}

// POST /api/promotions — สร้างดีล/คูปองใหม่
export async function POST(req: NextRequest) {
  // ตรวจสอบสิทธิ์: ต้องเข้าสู่ระบบผู้ดูแลก่อนจึงจะแก้ไขข้อมูลได้
  const __auth = await guardAdmin()
  if (isNextResponse(__auth)) return __auth
  try {
    const body = await req.json()
    const { title, description, code, discount, active, expiresAt, campaignId } = body

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'กรุณากรอกชื่อโปรโมชั่น' }, { status: 400 })
    }

    let expiry: Date | null = null
    if (expiresAt) {
      const d = new Date(expiresAt)
      if (!isNaN(d.getTime())) expiry = d
    }

    const promotion = await db.promotion.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        code: code?.trim() || null,
        discount: discount?.trim() || null,
        active: Boolean(active),
        expiresAt: expiry,
        campaignId: campaignId || null,
      },
      include: { campaign: { select: { id: true, title: true, ctaLink: true, coverImage: true } } },
    })

    return NextResponse.json({ promotion }, { status: 201 })
  } catch (error) {
    console.error('POST /api/promotions error:', error)
    return NextResponse.json({ error: 'ไม่สามารถสร้างโปรโมชั่นได้' }, { status: 500 })
  }
}
