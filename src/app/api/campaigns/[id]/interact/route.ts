import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// POST /api/campaigns/[id]/interact — บันทึกสถิติ VIEW / CLICK
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json().catch(() => ({}))
    const type = body?.type === 'CLICK' ? 'CLICK' : 'VIEW'
    const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.slice(0, 64) : null

    const campaign = await db.campaign.findUnique({ where: { id }, select: { id: true } })
    if (!campaign) return NextResponse.json({ error: 'ไม่พบแคมเปญนี้' }, { status: 404 })

    await db.$transaction([
      db.userInteraction.create({
        data: { campaignId: id, type, sessionId },
      }),
      db.campaign.update({
        where: { id },
        data: type === 'CLICK' ? { clicks: { increment: 1 } } : { views: { increment: 1 } },
      }),
    ])

    return NextResponse.json({ success: true, type })
  } catch (error) {
    console.error('POST /api/campaigns/[id]/interact error:', error)
    return NextResponse.json({ error: 'ไม่สามารถบันทึกสถิติได้' }, { status: 500 })
  }
}
