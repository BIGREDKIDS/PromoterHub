import { NextRequest, NextResponse } from 'next/server'
import { readFile } from 'fs/promises'
import { join } from 'path'

export const dynamic = 'force-dynamic'

const UPLOAD_DIR = join(process.cwd(), 'uploads')

const MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
}

// GET /api/images/[file] — เสิร์ฟรูปภาพที่อัปโหลด
export async function GET(_req: NextRequest, { params }: { params: Promise<{ file: string }> }) {
  try {
    const { file } = await params
    // ป้องกัน path traversal
    if (!/^[a-zA-Z0-9._-]+$/.test(file)) {
      return NextResponse.json({ error: 'ชื่อไฟล์ไม่ถูกต้อง' }, { status: 400 })
    }
    const ext = file.split('.').pop()?.toLowerCase() ?? ''
    if (!MIME[ext]) {
      return NextResponse.json({ error: 'ชนิดไฟล์ไม่รองรับ' }, { status: 400 })
    }

    const buffer = await readFile(join(UPLOAD_DIR, file))
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': MIME[ext],
        'Cache-Control': 'public, max-age=86400',
      },
    })
  } catch {
    return NextResponse.json({ error: 'ไม่พบไฟล์' }, { status: 404 })
  }
}
