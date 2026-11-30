// Seed data for PromoterHub
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

async function main() {
  console.log('Clearing existing data...')
  await db.userInteraction.deleteMany()
  await db.promotion.deleteMany()
  await db.campaign.deleteMany()
  await db.category.deleteMany()

  console.log('Creating categories...')
  const categories = await Promise.all([
    db.category.create({ data: { name: 'RPG', nameTh: 'สวมบทบาท', slug: 'rpg', icon: 'Swords', color: '#ef4444', scope: 'GAME', sortOrder: 1 } }),
    db.category.create({ data: { name: 'Action', nameTh: 'แอ็กชัน', slug: 'action', icon: 'Zap', color: '#f97316', scope: 'GAME', sortOrder: 2 } }),
    db.category.create({ data: { name: 'Strategy', nameTh: 'กลยุทธ์', slug: 'strategy', icon: 'Crown', color: '#a855f7', scope: 'GAME', sortOrder: 3 } }),
    db.category.create({ data: { name: 'Casual', nameTh: 'แคชชวล', slug: 'casual', icon: 'Puzzle', color: '#22c55e', scope: 'GAME', sortOrder: 4 } }),
    db.category.create({ data: { name: 'Shopping', nameTh: 'ช้อปปิ้ง', slug: 'shopping', icon: 'ShoppingBag', color: '#ec4899', scope: 'GENERAL', sortOrder: 5 } }),
    db.category.create({ data: { name: 'Food', nameTh: 'อาหาร', slug: 'food', icon: 'UtensilsCrossed', color: '#f59e0b', scope: 'GENERAL', sortOrder: 6 } }),
    db.category.create({ data: { name: 'Service', nameTh: 'บริการ', slug: 'service', icon: 'Briefcase', color: '#06b6d4', scope: 'GENERAL', sortOrder: 7 } }),
    db.category.create({ data: { name: 'Finance', nameTh: 'การเงิน', slug: 'finance', icon: 'Wallet', color: '#3b82f6', scope: 'GENERAL', sortOrder: 8 } }),
  ])
  const cat = (slug: string) => categories.find((c) => c.slug === slug)!

  console.log('Creating campaigns...')
  const campaigns = await Promise.all([
    db.campaign.create({
      data: {
        title: 'Dragon Legends M',
        description: 'MMORPG มหากาพย์มังกร เปิด Open Beta แล้ววันนี้! ปักหลักฐานอาณาจักร รวมตัวผู้เล่นกว่า 1 ล้านคน พร้อมรับไอเทมยืนยันสิทธิ์ฟรีทันที',
        type: 'GAME', coverImage: '/covers/dragon-legends.svg',
        ctaLink: 'https://play.google.com/store/games?device=windows', ctaText: 'Play Now',
        status: 'ACTIVE', isFeatured: true, trending: true, categoryId: cat('rpg').id,
        views: 1520, clicks: 312,
      },
    }),
    db.campaign.create({
      data: {
        title: 'Shadow Fighter 5',
        description: 'เกมต่อสู้สายเปียกเลือดที่เรืองแสงทั่วร่างกาย ระบบคอมโบไร้ขีดจำกัด ลุยบอสใหญ่กว่า 40 ด่าน ดาวน์โหลดฟรีแล้ววันนี้',
        type: 'GAME', coverImage: '/covers/shadow-fighter.svg',
        ctaLink: 'https://store.steampowered.com/', ctaText: 'Play Now',
        status: 'ACTIVE', isFeatured: true, trending: true, categoryId: cat('action').id,
        views: 1180, clicks: 265,
      },
    }),
    db.campaign.create({
      data: {
        title: 'Empire Clash: สงครามบัลลังก์',
        description: 'เกมกลยุทธ์สร้างอาณาจักรระดับโลก ร่วมพันธมิตร ยึดครองปราสาทกลางเมือง เก็บตัวละครนำทหารระดับตำนานพร้อมสกินใหม่',
        type: 'GAME', coverImage: '/covers/empire-clash.svg',
        ctaLink: 'https://apps.apple.com/app/charts/games', ctaText: 'Play Now',
        status: 'ACTIVE', isFeatured: true, trending: false, categoryId: cat('strategy').id,
        views: 940, clicks: 158,
      },
    }),
    db.campaign.create({
      data: {
        title: 'Candy Blast Mania',
        description: 'เกมจับคู่ขนมหวานสุดฟินกว่า 2,000 ด่าน เล่นง่ายทุกวัย ต่อสู้กับเพื่อนบนกระดานผู้นำ อัปเดตด่านใหม่ทุกสัปดาห์',
        type: 'GAME', coverImage: '/covers/candy-blast.svg',
        ctaLink: 'https://play.google.com/store/games?category=game', ctaText: 'Play Now',
        status: 'ACTIVE', isFeatured: false, trending: true, categoryId: cat('casual').id,
        views: 760, clicks: 142,
      },
    }),
    db.campaign.create({
      data: {
        title: 'Racing Legends 3D',
        description: 'สนามแข่งสมจริงระดับ 3A ขับรถซุปเปอร์คาร์กว่า 120 คัน แข่งรีลไทม์กับผู้เล่นทั่วโลก พร้อมระบบปรับแต่งรถสุดล้ำ',
        type: 'GAME', coverImage: '/covers/racing-legends.svg',
        ctaLink: 'https://play.google.com/store/games?category=racing', ctaText: 'Play Now',
        status: 'ACTIVE', isFeatured: false, trending: false, categoryId: cat('action').id,
        views: 620, clicks: 96,
      },
    }),
    db.campaign.create({
      data: {
        title: 'World of Dungeons',
        description: 'RPG สำรวจดันเจี้ยนแบบ Roguelike สุ่มขุนเขา ไอเทม และบอสใหม่ทุกครั้งที่เข้าเล่น เก็บทีมฮีโร่กว่า 80 ตัว',
        type: 'GAME', coverImage: '/covers/world-dungeons.svg',
        ctaLink: 'https://store.steampowered.com/category/rpg/', ctaText: 'Play Now',
        status: 'ACTIVE', isFeatured: false, trending: false, categoryId: cat('rpg').id,
        views: 480, clicks: 74,
      },
    }),
    db.campaign.create({
      data: {
        title: 'Mecha Storm: Robot Arena',
        description: 'ประกอบหุ่นยนต์สงครามในสไตล์คุณ สั่งทีละชิ้น เก็บสกินตำนานลิมิเต็ด ก่อนหมดเวลา พร้อมโหมด PVP 5v5 เต็มรูปแบบ',
        type: 'GAME', coverImage: '/covers/mecha-storm.svg',
        ctaLink: 'https://www.epicgames.com/store/', ctaText: 'Play Now',
        status: 'ACTIVE', isFeatured: true, trending: false, categoryId: cat('action').id,
        views: 690, clicks: 121,
      },
    }),
    db.campaign.create({
      data: {
        title: 'ShopMax Mega Sale',
        description: 'ลดหนักสุดในรอบปี ส่วนลดสูงสุด 80% สินค้าไอที แฟชั่น บ้านและสวน ฟรีค่าส่งทั่วประเทศ พร้อมคูปองรายวัน',
        type: 'GENERAL', coverImage: '/covers/shopmax.svg',
        ctaLink: 'https://shopee.ph/m/flash-sale', ctaText: 'Go to Site',
        status: 'ACTIVE', isFeatured: true, trending: true, categoryId: cat('shopping').id,
        views: 1320, clicks: 288,
      },
    }),
    db.campaign.create({
      data: {
        title: 'YumEats: คูปองอาหารฟรีส่ง',
        description: 'สั่งอาหารถึงบ้านจากร้านดังกว่า 15,000 ร้าน รับส่วนลดฟรีส่งทุกบิล เก็บคูปองร้านโปรดได้ทุกวัน จัดส่งไวใน 25 นาที',
        type: 'GENERAL', coverImage: '/covers/yumeats.svg',
        ctaLink: 'https://www.foodpanda.co.th/', ctaText: 'Go to Site',
        status: 'ACTIVE', isFeatured: false, trending: true, categoryId: cat('food').id,
        views: 880, clicks: 176,
      },
    }),
    db.campaign.create({
      data: {
        title: 'StreamFlix TH Premium',
        description: 'ดูหนัง ซีรีส์ การ์ตูน และสารคดีระดับโลกแบบไร้โฆษณา ทดลองใช้พรีเมียมฟรี 30 วัน ยกเลิกได้ทุกเมื่อ',
        type: 'GENERAL', coverImage: '/covers/streamflix.svg',
        ctaLink: 'https://www.netflix.com/th/', ctaText: 'Go to Site',
        status: 'ACTIVE', isFeatured: false, trending: false, categoryId: cat('service').id,
        views: 540, clicks: 88,
      },
    }),
    db.campaign.create({
      data: {
        title: 'CryptoPay Wallet',
        description: 'กระเป๋าเงินดิจิทัลยอดนิยม เปิดบัญชีฟรี รับโบนัสสมัครครั้งแรก 100 บาท โอนเงินไวปลอดภัยทั่วโลก',
        type: 'GENERAL', coverImage: '/covers/cryptopay.svg',
        ctaLink: 'https://www.bitkub.com/', ctaText: 'Go to Site',
        status: 'ACTIVE', isFeatured: false, trending: false, categoryId: cat('finance').id,
        views: 410, clicks: 61,
      },
    }),
    db.campaign.create({
      data: {
        title: 'TripDee: โรงแรมลด 45%',
        description: 'จองโรงแรม ที่พัก และตั๋วเครื่องบินครบจบในที่เดียว เก็บส่วนลดสูงสุด 45% สำหรับการเดินทางช่วงเทศกาล',
        type: 'GENERAL', coverImage: '/covers/tripdee.svg',
        ctaLink: 'https://www.agoda.com/', ctaText: 'Go to Site',
        status: 'ACTIVE', isFeatured: true, trending: false, categoryId: cat('service').id,
        views: 700, clicks: 115,
      },
    }),
    db.campaign.create({
      data: {
        title: 'Zombie Shooter X',
        description: 'ยิงซอมบี้สุดมันส์ อาวุธล้ำสมัยกว่า 60 ชนิด เซอร์ไวเวิลโหมดท้ามรณะ (กำลังจะเปิดเร็ว ๆ นี้)',
        type: 'GAME', coverImage: '/covers/shadow-fighter.svg',
        ctaLink: 'https://store.steampowered.com/tags/shooter/', ctaText: 'Play Now',
        status: 'INACTIVE', isFeatured: false, trending: false, categoryId: cat('action').id,
        views: 120, clicks: 9,
      },
    }),
    // แคมเปญตัวอย่างที่มีตารางเวลา: เริ่มในอีก 2 วัน (ขึ้น "เร็ว ๆ นี้")
    db.campaign.create({
      data: {
        title: 'Neon Drift Racing',
        description: 'เกมแข่งรถนีออนสไตล์ไซเบอร์พังก์ เปิด Early Access พร้อมรับรถลิมิเต็ดสำหรับผู้เล่นกลุ่มแรก กำหนดวางจำหน่ายเร็ว ๆ นี้',
        type: 'GAME', coverImage: '/covers/racing-legends.svg',
        ctaLink: 'https://store.steampowered.com/tags/racing/', ctaText: 'Play Now',
        status: 'ACTIVE', isFeatured: false, trending: false, categoryId: cat('action').id,
        startsAt: new Date(Date.now() + 2 * 86400_000),
        endsAt: new Date(Date.now() + 30 * 86400_000),
        views: 210, clicks: 18,
      },
    }),
    // แคมเปญที่กำลังจะหมดเวลา (แสดง countdown ปิดใน ...)
    db.campaign.create({
      data: {
        title: 'Songkran Mega Bundle',
        description: 'แพ็กเกจไอเทมในเกมรวมดวงก่อนหมดเวลา! ซื้อครั้งเดียวรับไอเทมกองทัพกว่า 30 ชิ้น พร้อมสกินน้ำเต้าประจำปี',
        type: 'GAME', coverImage: '/covers/candy-blast.svg',
        ctaLink: 'https://store.steampowered.com/sale/', ctaText: 'Play Now',
        status: 'ACTIVE', isFeatured: false, trending: true, categoryId: cat('rpg').id,
        endsAt: new Date(Date.now() + 1.5 * 86400_000),
        views: 530, clicks: 87,
      },
    }),
  ])

  console.log('Creating promotions...')
  await Promise.all([
    db.promotion.create({
      data: {
        title: 'ShopMax ลดสูงสุด 80%',
        description: 'ใช้คูปองเพิ่มส่วนลดเมื่อซื้อครบ 500 บาท',
        code: 'SHOPMAX80', discount: '-80%',
        active: true, campaignId: campaigns[7].id,
        expiresAt: new Date(Date.now() + 14 * 86400_000),
      },
    }),
    db.promotion.create({
      data: {
        title: 'Dragon Legends เติมเพชรแถม 2 เท่า',
        description: 'ซื้อแพ็กเกจเพชรใดก็ได้ รับเพชรเพิ่มเป็นสองเท่าทันที',
        code: 'DRAGON2X', discount: 'แถม 2 เท่า',
        active: true, campaignId: campaigns[0].id,
        expiresAt: new Date(Date.now() + 7 * 86400_000),
      },
    }),
    db.promotion.create({
      data: {
        title: 'YumEats ฟรีค่าส่ง',
        description: 'สั่งอาหารขั้นต่ำ 100 บาท รับส่วนลดค่าส่งฟรีทั่วประเทศ',
        code: 'YUMFREE', discount: 'ฟรีส่ง',
        active: true, campaignId: campaigns[8].id,
        expiresAt: new Date(Date.now() + 30 * 86400_000),
      },
    }),
    db.promotion.create({
      data: {
        title: 'StreamFlix ทดลองใช้ฟรี 30 วัน',
        description: 'สมัครสมาชิกใหม่รับสิทธิ์ดูแบบพรีเมียมฟรี 30 วัน',
        code: 'FLIX30', discount: 'ฟรี 30 วัน',
        active: true, campaignId: campaigns[9].id,
        expiresAt: new Date(Date.now() + 60 * 86400_000),
      },
    }),
    db.promotion.create({
      data: {
        title: 'TripDee ลดเพิ่ม 10% สำหรับสมาชิกใหม่',
        description: 'รับส่วนลดเพิ่มเมื่อจองที่พักครั้งแรก',
        code: 'TRIPNEW10', discount: '-10%',
        active: true, campaignId: campaigns[11].id,
        expiresAt: new Date(Date.now() + 21 * 86400_000),
      },
    }),
  ])

  const total = await db.campaign.count()
  const cats = await db.category.count()
  const promos = await db.promotion.count()
  console.log(`Seed complete: ${cats} categories, ${total} campaigns, ${promos} promotions`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
