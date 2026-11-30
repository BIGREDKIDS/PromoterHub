import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { guardAdmin, isNextResponse } from '@/lib/api-guard'

export const dynamic = 'force-dynamic'

// GET /api/campaigns/[id]
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const campaign = await db.campaign.findUnique({
      where: { id },
      include: { category: true, promotions: true },
    })
    if (!campaign) return NextResponse.json({ error: 'ไม่พบแคมเปญนี้' }, { status: 404 })
    return NextResponse.json({ campaign })
  } catch (error) {
    console.error('GET /api/campaigns/[id] error:', error)
    return NextResponse.json({ error: 'ไม่สามารถดึงข้อมูลได้' }, { status: 500 })
  }
}

// PATCH /api/campaigns/[id] — แก้ไขแคมเปญ
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // ตรวจสอบสิทธิ์: ต้องเข้าสู่ระบบผู้ดูแลก่อนจึงจะแก้ไขข้อมูลได้
  const __auth = await guardAdmin()
  if (isNextResponse(__auth)) return __auth
  try {
    const { id } = await params
    const body = await req.json()
    const existing = await db.campaign.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'ไม่พบแคมเปญนี้' }, { status: 404 })

    const data: Record<string, unknown> = {}
    const allowed = [
      'title', 'description', 'type', 'coverImage', 'ctaLink', 'ctaText',
      'status', 'isFeatured', 'trending', 'categoryId',
    ]
    for (const key of allowed) {
      if (key in body) data[key] = body[key]
    }

    // ตารางเวลา (startsAt / endsAt) — ค่าว่าง = ลบกำหนดเวลา
    const start = body.startsAt ? new Date(body.startsAt) : null
    const end = body.endsAt ? new Date(body.endsAt) : null
    if (start && Number.isNaN(start.getTime())) {
      return NextResponse.json({ error: 'รูปแบบเวลาเริ่มไม่ถูกต้อง' }, { status: 400 })
    }
    if (end && Number.isNaN(end.getTime())) {
      return NextResponse.json({ error: 'รูปแบบเวลาสิ้นสุดไม่ถูกต้อง' }, { status: 400 })
    }
    const baseStart = start ?? (data.startsAt === undefined ? existing.startsAt : null)
    const baseEnd = end ?? (data.endsAt === undefined ? existing.endsAt : null)
    if (baseStart && baseEnd && baseEnd.getTime() <= baseStart.getTime()) {
      return NextResponse.json({ error: 'เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม' }, { status: 400 })
    }
    if ('startsAt' in body || 'endsAt' in body) {
      data.startsAt = start
      data.endsAt = end
    }

    if (data.title !== undefined && !String(data.title).trim()) {
      return NextResponse.json({ error: 'ชื่อโฆษณาห้ามว่าง' }, { status: 400 })
    }

    const campaign = await db.campaign.update({
      where: { id },
      data,
      include: { category: true, promotions: true },
    })
    return NextResponse.json({ campaign })
  } catch (error) {
    console.error('PATCH /api/campaigns/[id] error:', error)
    return NextResponse.json({ error: 'ไม่สามารถแก้ไขแคมเปญได้' }, { status: 500 })
  }
}

// DELETE /api/campaigns/[id]
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // ตรวจสอบสิทธิ์: ต้องเข้าสู่ระบบผู้ดูแลก่อนจึงจะแก้ไขข้อมูลได้
  const __auth = await guardAdmin()
  if (isNextResponse(__auth)) return __auth
  try {
    const { id } = await params
    const existing = await db.campaign.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'ไม่พบแคมเปญนี้' }, { status: 404 })

    await db.campaign.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/campaigns/[id] error:', error)
    return NextResponse.json({ error: 'ไม่สามารถลบแคมเปญได้' }, { status: 500 })
  }
}
