import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { guardAdmin, isNextResponse } from '@/lib/api-guard'

export const dynamic = 'force-dynamic'

// PATCH /api/categories/[id]
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // ตรวจสอบสิทธิ์: ต้องเข้าสู่ระบบผู้ดูแลก่อนจึงจะแก้ไขข้อมูลได้
  const __auth = await guardAdmin()
  if (isNextResponse(__auth)) return __auth
  try {
    const { id } = await params
    const body = await req.json()
    const existing = await db.category.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'ไม่พบหมวดหมู่นี้' }, { status: 404 })

    const data: Record<string, unknown> = {}
    for (const key of ['name', 'nameTh', 'icon', 'color', 'scope', 'sortOrder']) {
      if (key in body) data[key] = body[key]
    }
    if ('slug' in body && body.slug) {
      const cleanSlug = String(body.slug).trim().toLowerCase().replace(/[^a-z0-9-]/g, '-')
      const dup = await db.category.findFirst({ where: { slug: cleanSlug, NOT: { id } } })
      if (dup) return NextResponse.json({ error: 'slug นี้ถูกใช้แล้ว' }, { status: 400 })
      data.slug = cleanSlug
    }

    const category = await db.category.update({
      where: { id },
      data,
      include: { _count: { select: { campaigns: true } } },
    })
    return NextResponse.json({ category })
  } catch (error) {
    console.error('PATCH /api/categories/[id] error:', error)
    return NextResponse.json({ error: 'ไม่สามารถแก้ไขหมวดหมู่ได้' }, { status: 500 })
  }
}

// DELETE /api/categories/[id]
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // ตรวจสอบสิทธิ์: ต้องเข้าสู่ระบบผู้ดูแลก่อนจึงจะแก้ไขข้อมูลได้
  const __auth = await guardAdmin()
  if (isNextResponse(__auth)) return __auth
  try {
    const { id } = await params
    const existing = await db.category.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'ไม่พบหมวดหมู่นี้' }, { status: 404 })

    await db.category.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/categories/[id] error:', error)
    return NextResponse.json({ error: 'ไม่สามารถลบหมวดหมู่ได้' }, { status: 500 })
  }
}
