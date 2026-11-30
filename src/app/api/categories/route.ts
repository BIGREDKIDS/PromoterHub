import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { guardAdmin, isNextResponse } from '@/lib/api-guard'

export const dynamic = 'force-dynamic'

// GET /api/categories — รายการหมวดหมู่ทั้งหมด
export async function GET() {
  try {
    const categories = await db.category.findMany({
      include: { _count: { select: { campaigns: true } } },
      orderBy: { sortOrder: 'asc' },
    })
    return NextResponse.json({ categories })
  } catch (error) {
    console.error('GET /api/categories error:', error)
    return NextResponse.json({ error: 'ไม่สามารถดึงข้อมูลหมวดหมู่ได้' }, { status: 500 })
  }
}

// POST /api/categories — สร้างหมวดหมู่ใหม่
export async function POST(req: NextRequest) {
  // ตรวจสอบสิทธิ์: ต้องเข้าสู่ระบบผู้ดูแลก่อนจึงจะแก้ไขข้อมูลได้
  const __auth = await guardAdmin()
  if (isNextResponse(__auth)) return __auth
  try {
    const body = await req.json()
    const { name, nameTh, slug, icon, color, scope } = body

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'กรุณากรอกชื่อหมวดหมู่' }, { status: 400 })
    }
    if (!slug || !slug.trim()) {
      return NextResponse.json({ error: 'กรุณากรอก slug (รหัสภาษาอังกฤษ)' }, { status: 400 })
    }
    const cleanSlug = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-')

    const exists = await db.category.findUnique({ where: { slug: cleanSlug } })
    if (exists) {
      return NextResponse.json({ error: 'slug นี้ถูกใช้แล้ว' }, { status: 400 })
    }

    const maxOrder = await db.category.aggregate({ _max: { sortOrder: true } })
    const category = await db.category.create({
      data: {
        name: name.trim(),
        nameTh: nameTh?.trim() || null,
        slug: cleanSlug,
        icon: icon?.trim() || null,
        color: color?.trim() || null,
        scope: scope === 'GENERAL' ? 'GENERAL' : scope === 'ALL' ? 'ALL' : 'GAME',
        sortOrder: (maxOrder._max.sortOrder ?? 0) + 1,
      },
      include: { _count: { select: { campaigns: true } } },
    })

    return NextResponse.json({ category }, { status: 201 })
  } catch (error) {
    console.error('POST /api/categories error:', error)
    return NextResponse.json({ error: 'ไม่สามารถสร้างหมวดหมู่ได้' }, { status: 500 })
  }
}
