import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Play, Sparkles, Zap } from 'lucide-react'
import {
  playUpiTipChime,
  playVineBoomSound,
  speakTipMessage,
} from '../../utils/soundFx'
import { HeroOrb } from './HeroOrb'
import { HeroStagePreview, type ActiveStageDemo } from './HeroStagePreview'

export function HeroSection() {
  const [activeDemo, setActiveDemo] = useState<ActiveStageDemo | null>(null)
  const [goalAmount, setGoalAmount] = useState<number>(14200)
  const [isMuted, setIsMuted] = useState<boolean>(false)
  const [heroBannerVisible, setHeroBannerVisible] = useState<boolean>(false)

  const clearTimerRef = useRef<number | null>(null)
  const bannerTimerRef = useRef<number | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current)
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current)
    }
  }, [])

  const scheduleDemoReset = useCallback((durationMs: number) => {
    if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current)
    clearTimerRef.current = window.setTimeout(() => {
      setActiveDemo(null)
    }, durationMs)
  }, [])

  const triggerTipDemo = useCallback(
    (scrollToStage = false) => {
      const id = Date.now()
      setActiveDemo({ id, type: 'tip' })
      setGoalAmount((prev) => (prev >= 20000 ? 14200 : prev + 200))

      playUpiTipChime(isMuted)
      speakTipMessage(
        'Aarav tipped 200 rupees! Clutch 1 v 4! Keep grinding!',
        isMuted,
      )
      scheduleDemoReset(4600)

      if (scrollToStage) {
        setHeroBannerVisible(true)
        if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current)
        bannerTimerRef.current = window.setTimeout(() => {
          setHeroBannerVisible(false)
        }, 3600)
        stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    },
    [isMuted, scheduleDemoReset],
  )

  const triggerMemeDemo = useCallback(() => {
    const id = Date.now()
    setActiveDemo({ id, type: 'meme' })
    playVineBoomSound(isMuted)
    scheduleDemoReset(2400)
  }, [isMuted, scheduleDemoReset])

  return (
    <section className="relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-20">
      <HeroOrb />

      {/* Instant Hero Overlay Alert Pill when triggered via primary CTA */}
      <AnimatePresence>
        {heroBannerVisible && (
          <motion.div
            initial={{ opacity: 0, y: -18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            className="fixed left-1/2 top-20 z-50 flex w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-xl border border-[#CCFF00]/50 bg-[#0C0C10]/95 px-4 py-2.5 shadow-[0_0_40px_rgba(204,255,0,0.28)] backdrop-blur-xl"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#CCFF00]/15 text-[#CCFF00]">
                <Zap className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-[#F4F4F5]">
                  Live Demo Fired: Aarav_GG tipped ₹200
                </p>
                <p className="font-mono text-[10px] text-[#CCFF00]">
                  0% Cut • TTS + Goal Bar updated on stage
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-[#0C0C10]/85 px-3.5 py-1.5 backdrop-blur-md"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#CCFF00]" />
            <span className="font-mono text-[11px] font-medium tracking-wide text-[#F4F4F5] sm:text-xs">
              Open Access • Built for Indian &amp; Global Streamers
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="mt-6 font-display text-4xl font-bold leading-[1.06] tracking-[-0.03em] text-[#F4F4F5] sm:text-6xl lg:text-[68px]"
          >
            Everything your stream needs.{' '}
            <span className="bg-gradient-to-b from-[#F4F4F5] via-[#F4F4F5] to-[#8E8E98] bg-clip-text text-transparent">
              One browser tab.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#8E8E98] sm:text-lg"
          >
            Instant OBS overlays, 0%-cut UPI tip alerts with TTS, a live meme soundbox,
            unified multi-chat, and multistream tools — zero setup required.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24 }}
            className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center"
          >
            <Link
              to="/studio"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#CCFF00] px-6 py-3.5 text-sm font-semibold text-[#050507] shadow-[0_0_32px_-6px_rgba(204,255,0,0.65)] transition-all duration-200 hover:bg-[#d8ff33] hover:shadow-[0_0_40px_-4px_rgba(204,255,0,0.85)]"
            >
              <span>Launch Studio Free</span>
              <ArrowRight className="h-4 w-4 stroke-[2.5]" />
            </Link>

            <button
              type="button"
              onClick={() => triggerTipDemo(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0C0C10]/90 px-6 py-3.5 text-sm font-semibold text-[#F4F4F5] backdrop-blur-md transition-all duration-200 hover:border-[#CCFF00]/50 hover:bg-[#121218]"
            >
              <Play className="h-4 w-4 fill-[#CCFF00] text-[#CCFF00]" />
              <span>Try Live Alert Demo</span>
            </button>
          </motion.div>
        </div>

        <motion.div
          ref={stageRef}
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.3 }}
        >
          <HeroStagePreview
            activeDemo={activeDemo}
            goalAmount={goalAmount}
            goalTarget={20000}
            isMuted={isMuted}
            onToggleMute={() => setIsMuted((prev) => !prev)}
            onTriggerTipDemo={() => triggerTipDemo(false)}
            onTriggerMemeDemo={triggerMemeDemo}
          />
        </motion.div>
      </div>
    </section>
  )
}
