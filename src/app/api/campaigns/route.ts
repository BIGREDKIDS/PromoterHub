import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { guardAdmin, isNextResponse } from '@/lib/api-guard'

export const dynamic = 'force-dynamic'

// GET /api/campaigns?status=ACTIVE&type=GAME&categoryId=xxx&trending=1&featured=1&search=...&schedule=live|upcoming
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const type = searchParams.get('type')
    const categoryId = searchParams.get('categoryId')
    const trending = searchParams.get('trending')
    const featured = searchParams.get('featured')
    const search = searchParams.get('search')
    const schedule = searchParams.get('schedule')

    const where: Record<string, unknown> = {}
    if (status && status !== 'ALL') where.status = status
    if (type && type !== 'ALL') where.type = type
    if (categoryId) where.categoryId = categoryId
    if (trending === '1') where.trending = true
    if (featured === '1') where.isFeatured = true
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
      ]
    }

    // กรองตามตารางเวลาแสดงผล
    const now = new Date()
    if (schedule === 'live') {
      // กำลังแสดง: (ไม่กำหนดเวลาเริ่ม หรือเริ่มแล้ว) และ (ไม่กำหนดสิ้นสุด หรือยังไม่หมด)
      where.AND = [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ]
    } else if (schedule === 'upcoming') {
      where.startsAt = { gt: now }
    } else if (schedule === 'ended') {
      where.endsAt = { lt: now }
    }

    const campaigns = await db.campaign.findMany({
      where,
      include: {
        category: true,
        promotions: { where: { active: true }, orderBy: { createdAt: 'desc' } },
      },
      orderBy: [{ trending: 'desc' }, { createdAt: 'desc' }],
    })

    return NextResponse.json({ campaigns })
  } catch (error) {
    console.error('GET /api/campaigns error:', error)
    return NextResponse.json({ error: 'ไม่สามารถดึงข้อมูลแคมเปญได้' }, { status: 500 })
  }
}

// POST /api/campaigns — สร้างแคมเปญใหม่
export async function POST(req: NextRequest) {
  // ตรวจสอบสิทธิ์: ต้องเข้าสู่ระบบผู้ดูแลก่อนจึงจะแก้ไขข้อมูลได้
  const __auth = await guardAdmin()
  if (isNextResponse(__auth)) return __auth
  try {
    const body = await req.json()
    const {
      title, description, type, coverImage, ctaLink, ctaText,
      status, isFeatured, trending, categoryId, startsAt, endsAt,
    } = body

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'กรุณากรอกชื่อโฆษณา' }, { status: 400 })
    }
    if (!description || !description.trim()) {
      return NextResponse.json({ error: 'กรุณากรอกคำอธิบาย' }, { status: 400 })
    }
    if (!ctaLink || !ctaLink.trim()) {
      return NextResponse.json({ error: 'กรุณากรอกลิงก์ปลายทาง' }, { status: 400 })
    }

    // ตรวจตารางเวลา: เวลาสิ้นสุดต้องหลังเวลาเริ่ม
    const start = startsAt ? new Date(startsAt) : null
    const end = endsAt ? new Date(endsAt) : null
    if (start && Number.isNaN(start.getTime())) {
      return NextResponse.json({ error: 'รูปแบบเวลาเริ่มไม่ถูกต้อง' }, { status: 400 })
    }
    if (end && Number.isNaN(end.getTime())) {
      return NextResponse.json({ error: 'รูปแบบเวลาสิ้นสุดไม่ถูกต้อง' }, { status: 400 })
    }
    if (start && end && end.getTime() <= start.getTime()) {
      return NextResponse.json({ error: 'เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม' }, { status: 400 })
    }

    const campaign = await db.campaign.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        type: type === 'GAME' ? 'GAME' : 'GENERAL',
        coverImage: coverImage?.trim() || null,
        ctaLink: ctaLink.trim(),
        ctaText: ctaText?.trim() || (type === 'GAME' ? 'Play Now' : 'Go to Site'),
        status: status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
        isFeatured: Boolean(isFeatured),
        trending: Boolean(trending),
        categoryId: categoryId || null,
        startsAt: start,
        endsAt: end,
      },
      include: { category: true, promotions: true },
    })

    return NextResponse.json({ campaign }, { status: 201 })
  } catch (error) {
    console.error('POST /api/campaigns error:', error)
    return NextResponse.json({ error: 'ไม่สามารถสร้างแคมเปญได้' }, { status: 500 })
  }
}
