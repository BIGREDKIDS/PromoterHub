'use client'

import { useCallback, useEffect, useState } from 'react'
import useEmblaCarousel from 'embla-carousel-react'
import { ChevronLeft, ChevronRight, Gamepad2, Megaphone, Flame } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { Campaign } from '@/lib/types'
import { openCampaignLink, trackViewOnce } from '@/lib/tracking'
import { cn } from '@/lib/utils'

export function BannerSlider({ campaigns }: { campaigns: Campaign[] }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, align: 'start' })
  const [selected, setSelected] = useState(0)
  const [paused, setPaused] = useState(false)

  const onSelect = useCallback(() => {
    if (emblaApi) setSelected(emblaApi.selectedScrollSnap())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    emblaApi.on('select', onSelect)
    return () => {
      emblaApi.off('select', onSelect)
    }
  }, [emblaApi, onSelect])

  // นับ VIEW ของสไลด์ที่กำลังแสดง
  useEffect(() => {
    const c = campaigns[selected]
    if (c) trackViewOnce(c.id)
  }, [selected, campaigns])

  // Autoplay
  useEffect(() => {
    if (!emblaApi || paused || campaigns.length < 2) return
    const timer = setInterval(() => emblaApi.scrollNext(), 5000)
    return () => clearInterval(timer)
  }, [emblaApi, paused, campaigns.length])

  if (campaigns.length === 0) return null

  return (
    <section
      aria-label="แบนเนอร์โฆษณาเด่น"
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="overflow-hidden rounded-2xl md:rounded-3xl" ref={emblaRef}>
        <div className="flex">
          {campaigns.map((c) => (
            <div key={c.id} className="relative min-w-0 flex-[0_0_100%]">
              <div className="relative h-[210px] overflow-hidden sm:h-[280px] md:h-[340px] lg:h-[400px]">
                {c.coverImage ? (
                  <img
                    src={c.coverImage}
                    alt={c.title}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-red-950 via-red-700 to-amber-500" />
                )}
                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent" />

                {/* Content */}
                <div className="absolute inset-0 flex flex-col justify-end p-5 md:p-10">
                  <div className="mb-2 flex items-center gap-2 md:mb-3">
                    <Badge
                      className={cn(
                        'gap-1 border-0 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide md:text-xs',
                        c.type === 'GAME' ? 'bg-red-600 text-white' : 'bg-sky-600 text-white'
                      )}
                    >
                      {c.type === 'GAME' ? (
                        <Gamepad2 className="h-3 w-3" aria-hidden />
                      ) : (
                        <Megaphone className="h-3 w-3" aria-hidden />
                      )}
                      {c.type === 'GAME' ? 'เกม' : 'โฆษณาทั่วไป'}
                    </Badge>
                    {c.trending && (
                      <Badge className="gap-1 border-0 bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-black md:text-xs">
                        <Flame className="h-3 w-3" aria-hidden /> มาแรง
                      </Badge>
                    )}
                  </div>
                  <h2 className="max-w-xl text-2xl font-extrabold leading-tight text-white drop-shadow-lg md:text-4xl lg:text-5xl">
                    {c.title}
                  </h2>
                  <p className="mt-1 line-clamp-2 max-w-lg text-sm text-white/85 md:mt-2 md:text-base">
                    {c.description}
                  </p>
                  <div className="mt-3 md:mt-5">
                    <Button
                      size="lg"
                      onClick={() => openCampaignLink(c.id, c.ctaLink)}
                      className="h-11 min-w-[140px] bg-primary px-6 text-sm font-bold shadow-lg shadow-red-950/40 hover:bg-primary/90 md:h-12 md:text-base"
                    >
                      {c.ctaText}
                      <ChevronRight className="h-4 w-4" aria-hidden />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Arrows */}
      {campaigns.length > 1 && (
        <>
          <Button
            variant="secondary"
            size="icon"
            aria-label="สไลด์ก่อนหน้า"
            onClick={() => emblaApi?.scrollPrev()}
            className="absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 rounded-full bg-black/50 text-white hover:bg-black/70 sm:flex"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            aria-label="สไลด์ถัดไป"
            onClick={() => emblaApi?.scrollNext()}
            className="absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 rounded-full bg-black/50 text-white hover:bg-black/70 sm:flex"
          >
            <ChevronRight className="h-5 w-5" aria-hidden />
          </Button>

          {/* Dots */}
          <div className="absolute bottom-3 right-4 flex gap-1.5 md:bottom-5 md:right-6">
            {campaigns.map((c, i) => (
              <button
                key={c.id}
                aria-label={`ไปที่สไลด์ ${i + 1}`}
                onClick={() => emblaApi?.scrollTo(i)}
                className={cn(
                  'h-2 rounded-full transition-all duration-300',
                  i === selected ? 'w-6 bg-primary' : 'w-2 bg-white/50 hover:bg-white/80'
                )}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
