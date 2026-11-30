// Shared types for PromoterHub

export interface Category {
  id: string
  name: string
  nameTh: string | null
  slug: string
  icon: string | null
  color: string | null
  scope: 'GAME' | 'GENERAL' | 'ALL' | string
  sortOrder: number
  _count?: { campaigns: number }
}

export interface Promotion {
  id: string
  title: string
  description: string | null
  code: string | null
  discount: string | null
  active: boolean
  expiresAt: string | null
  campaignId: string | null
  campaign?: { id: string; title: string; ctaLink: string; coverImage: string | null } | null
}

export interface Campaign {
  id: string
  title: string
  description: string
  type: 'GAME' | 'GENERAL' | string
  coverImage: string | null
  ctaLink: string
  ctaText: string
  status: 'ACTIVE' | 'INACTIVE' | string
  isFeatured: boolean
  trending: boolean
  startsAt: string | null
  endsAt: string | null
  views: number
  clicks: number
  categoryId: string | null
  category?: Category | null
  promotions?: Promotion[]
  createdAt: string
  updatedAt: string
}

export interface Stats {
  totalCampaigns: number
  activeCampaigns: number
  gameCount: number
  generalCount: number
  views: number
  clicks: number
  ctr: number
  totalCategories: number
  activePromotions: number
  topCampaigns: { id: string; title: string; type: string; views: number; clicks: number; coverImage: string | null }[]
  daily: { day: string; views: number; clicks: number }[]
}

export type QuickFilter = 'all' | 'game' | 'general' | 'trending' | 'favorites' | `cat:${string}`
