import { NextRequest, NextResponse } from 'next/server'
import { mkdir, writeFile } from 'fs/promises'
import { join } from 'path'
import { randomUUID } from 'crypto'
import { guardAdmin, isNextResponse } from '@/lib/api-guard'

export const dynamic = 'force-dynamic'

const UPLOAD_DIR = join(process.cwd(), 'uploads')
const MAX_SIZE = 5 * 1024 * 1024 // 5 MB

const ALLOWED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

// POST /api/upload — อัปโหลดรูปปกแคมเปญ (ต้องเข้าสู่ระบบผู้ดูแล)
export async function POST(req: NextRequest) {
  const auth = await guardAdmin()
  if (isNextResponse(auth)) return auth

  try {
    const formData = await req.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'กรุณาแนบไฟล์รูปภาพ' }, { status: 400 })
    }
    if (!ALLOWED[file.type]) {
      return NextResponse.json({ error: 'รองรับเฉพาะไฟล์ JPG, PNG, WebP หรือ GIF' }, { status: 400 })
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'ไฟล์ใหญ่เกิน 5 MB' }, { status: 400 })
    }

    const ext = ALLOWED[file.type]
    // ตั้งชื่อไฟล์ใหม่ด้วย UUID ป้องกันชนกันและ path traversal
    const name = `${randomUUID()}.${ext}`
    await mkdir(UPLOAD_DIR, { recursive: true })
    await writeFile(join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()))

    return NextResponse.json({ url: `/api/images/${name}` })
  } catch (err) {
    console.error('[upload]', err)
    return NextResponse.json({ error: 'อัปโหลดไม่สำเร็จ ลองอีกครั้ง' }, { status: 500 })
  }
}
