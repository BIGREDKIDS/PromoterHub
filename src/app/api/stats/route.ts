import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// GET /api/stats — สถิติสำหรับ Admin Panel
export async function GET() {
  try {
    const [totalCampaigns, activeCampaigns, totalViews, totalClicks, gameCount, generalCount] =
      await Promise.all([
        db.campaign.count(),
        db.campaign.count({ where: { status: 'ACTIVE' } }),
        db.campaign.aggregate({ _sum: { views: true } }),
        db.campaign.aggregate({ _sum: { clicks: true } }),
        db.campaign.count({ where: { type: 'GAME' } }),
        db.campaign.count({ where: { type: 'GENERAL' } }),
      ])

    const views = totalViews._sum.views ?? 0
    const clicks = totalClicks._sum.clicks ?? 0
    const ctr = views > 0 ? Number(((clicks / views) * 100).toFixed(1)) : 0

    const topCampaigns = await db.campaign.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, title: true, type: true, views: true, clicks: true, coverImage: true },
      orderBy: { clicks: 'desc' },
      take: 6,
    })

    // สถิติย้อนหลัง 7 วัน
    const since = new Date(Date.now() - 7 * 86400_000)
    const recent = await db.userInteraction.findMany({
      where: { createdAt: { gte: since } },
      select: { type: true, createdAt: true },
    })
    const daily: { day: string; views: number; clicks: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000)
      const key = d.toISOString().slice(0, 10)
      const dayRec = recent.filter((r) => r.createdAt.toISOString().slice(0, 10) === key)
      daily.push({
        day: key,
        views: dayRec.filter((r) => r.type === 'VIEW').length,
        clicks: dayRec.filter((r) => r.type === 'CLICK').length,
      })
    }

    const [totalCategories, activePromotions] = await Promise.all([
      db.category.count(),
      db.promotion.count({ where: { active: true } }),
    ])

    return NextResponse.json({
      stats: {
        totalCampaigns,
        activeCampaigns,
        gameCount,
        generalCount,
        views,
        clicks,
        ctr,
        totalCategories,
        activePromotions,
        topCampaigns,
        daily,
      },
    })
  } catch (error) {
    console.error('GET /api/stats error:', error)
    return NextResponse.json({ error: 'ไม่สามารถดึงข้อมูลสถิติได้' }, { status: 500 })
  }
}
