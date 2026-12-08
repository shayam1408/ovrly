import { AnimatePresence, motion } from 'framer-motion'
import {
  Disc3,
  Flame,
  IndianRupee,
  Radio,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'

export interface ActiveStageDemo {
  id: number
  type: 'tip' | 'meme'
}

interface HeroStagePreviewProps {
  activeDemo: ActiveStageDemo | null
  goalAmount: number
  goalTarget: number
  isMuted: boolean
  onToggleMute: () => void
  onTriggerTipDemo: () => void
  onTriggerMemeDemo: () => void
}

export function HeroStagePreview({
  activeDemo,
  goalAmount,
  goalTarget,
  isMuted,
  onToggleMute,
  onTriggerTipDemo,
  onTriggerMemeDemo,
}: HeroStagePreviewProps) {
  const goalPct = Math.min(100, Math.round((goalAmount / goalTarget) * 100))
  const isShaking = activeDemo?.type === 'meme'

  return (
    <div className="mx-auto mt-10 w-full max-w-5xl sm:mt-14">
      <div className="obsidian-card overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0C0C10] p-2 shadow-[0_32px_100px_-30px_rgba(0,0,0,1)] sm:p-3">
        {/* Top Browser/Canvas Bar */}
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#050507] px-3 py-2 sm:mb-3">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#CCFF00]/75" />
            </div>
            <span className="ml-1 hidden font-mono text-[11px] text-[#8E8E98] sm:inline">
              obs-browser-source://ovrly.app/overlay
            </span>
            <span className="font-mono text-[11px] text-[#8E8E98] sm:hidden">
              /overlay • 16:9
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF3B30]/35 bg-[#FF3B30]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FF3B30]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF3B30]" />
              Live Preview
            </span>
            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 font-mono text-[11px] text-[#8E8E98] transition-colors hover:border-white/20 hover:text-[#F4F4F5]"
              aria-label={isMuted ? 'Unmute demo audio' : 'Mute demo audio'}
            >
              {isMuted ? (
                <>
                  <VolumeX className="h-3 w-3 text-[#FF3B30]" />
                  <span>Muted</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3 w-3 text-[#CCFF00]" />
                  <span>Audio On</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 16:9 Interactive Stream Frame */}
        <motion.div
          key={isShaking ? `shake-${activeDemo?.id}` : 'steady'}
          animate={
            isShaking
              ? {
                  x: [0, -8, 8, -5, 5, -2, 2, 0],
                  y: [0, 4, -5, 3, -3, 1, 0],
                }
              : { x: 0, y: 0 }
          }
          transition={{ duration: 0.42, ease: 'easeOut' }}
          className="relative min-h-[215px] w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#060609] sm:aspect-video sm:min-h-0"
        >
          {/* Simulated Dark Game / Stream Backdrop */}
          <div className="absolute inset-0 bg-dot-matrix opacity-75" />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 62%, rgba(204,255,0,0.06) 0%, rgba(139,92,246,0.06) 35%, rgba(5,5,7,0.92) 78%)',
            }}
          />

          {/* Tactical HUD crosshair & perspective lines */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-20">
            <div className="h-32 w-32 rounded-full border border-dashed border-white/30 sm:h-48 sm:w-48" />
            <div className="absolute h-px w-48 bg-gradient-to-r from-transparent via-white/40 to-transparent sm:w-72" />
            <div className="absolute h-36 w-px bg-gradient-to-b from-transparent via-white/40 to-transparent sm:h-52" />
          </div>

          {/* Top HUD Row: Stream Status & Live Goal Bar */}
          <div className="absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2 sm:inset-x-4 sm:top-4">
            <div className="flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-[#050507]/85 px-2 py-1 backdrop-blur-md sm:px-2.5">
              <Radio className="h-3 w-3 text-[#FF3B30]" />
              <span className="font-mono text-[10px] font-semibold text-[#F4F4F5] sm:text-xs">
                1080p60
              </span>
              <span className="hidden text-white/20 sm:inline">|</span>
              <span className="hidden font-mono text-[10px] text-[#8E8E98] sm:inline sm:text-xs">
                1,428 watching
              </span>
            </div>

            <div className="w-40 min-w-0 max-w-[62%] rounded-xl border border-white/10 bg-[#050507]/85 p-1.5 backdrop-blur-md sm:w-64 sm:max-w-none sm:p-2.5">
              <div className="flex items-center justify-between gap-1.5 text-[9px] sm:gap-2 sm:text-xs">
                <span className="truncate font-medium text-[#F4F4F5]">
                  Mic Goal
                  <span className="hidden sm:inline"> Fund</span>
                </span>
                <span className="shrink-0 font-mono font-semibold text-[#CCFF00]">
                  ₹{goalAmount.toLocaleString('en-IN')}
                  <span className="hidden sm:inline">
                    {' '}
                    / ₹{goalTarget.toLocaleString('en-IN')}
                  </span>
                </span>
              </div>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10 sm:mt-1.5 sm:h-1.5">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[#CCFF00] to-[#99cc00] shadow-[0_0_12px_rgba(204,255,0,0.6)]"
                  initial={false}
                  animate={{ width: `${goalPct}%` }}
                  transition={{ type: 'spring', stiffness: 120, damping: 18 }}
                />
              </div>
            </div>
          </div>

          {/* Bottom-Left Floating "Now Playing" Pill */}
          <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full border border-white/10 bg-[#050507]/85 px-2.5 py-1.5 backdrop-blur-md sm:bottom-4 sm:left-4 sm:px-3">
            <Disc3 className="h-3.5 w-3.5 animate-spin text-[#CCFF00]" style={{ animationDuration: '4s' }} />
            <div className="flex flex-col leading-none">
              <span className="text-[9px] uppercase tracking-wider text-[#8E8E98]">
                Now Playing
              </span>
              <span className="max-w-[125px] truncate font-mono text-[10px] font-medium text-[#F4F4F5] sm:max-w-[190px] sm:text-[11px]">
                Obsidian Drift — Lofi Mix
              </span>
            </div>
            <div className="hidden items-end gap-0.5 pl-1 sm:flex" aria-hidden="true">
              <span className="h-2.5 w-0.5 animate-pulse rounded-full bg-[#CCFF00]" />
              <span className="h-3.5 w-0.5 animate-pulse rounded-full bg-[#CCFF00]" style={{ animationDelay: '150ms' }} />
              <span className="h-2 w-0.5 animate-pulse rounded-full bg-[#CCFF00]" style={{ animationDelay: '300ms' }} />
            </div>
          </div>

          {/* Bottom-Right Subtle Creator Cam Frame */}
          <div className="absolute bottom-3 right-3 hidden h-16 w-24 items-end justify-between rounded-lg border border-white/15 bg-[#0C0C10]/80 p-2 backdrop-blur-md sm:bottom-4 sm:right-4 sm:flex sm:h-24 sm:w-40">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#CCFF00]" />
              <span className="font-mono text-[10px] text-[#8E8E98]">CAM_01</span>
            </div>
            <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[9px] text-[#8E8E98]">
              0% CUT
            </span>
          </div>

          {/* Center Interactive Alert & Meme Layer */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
            <AnimatePresence mode="wait">
              {activeDemo?.type === 'tip' && (
                <motion.div
                  key={`tip-${activeDemo.id}`}
                  initial={{ opacity: 0, y: 26, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                  className="w-full max-w-md rounded-2xl border border-[#CCFF00]/50 bg-[#09090D]/95 p-3.5 shadow-[0_0_60px_-10px_rgba(204,255,0,0.4)] backdrop-blur-xl sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CCFF00]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#CCFF00]">
                      <Zap className="h-3 w-3" />
                      0% Fee UPI Alert
                    </span>
                    <span className="font-mono text-[10px] text-[#8E8E98]">
                      AI TTS ACTIVE
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-baseline gap-2">
                    <span className="font-display text-lg font-bold text-[#F4F4F5] sm:text-xl">
                      Aarav_GG
                    </span>
                    <span className="text-xs text-[#8E8E98] sm:text-sm">tipped</span>
                    <span className="font-mono text-xl font-bold text-[#CCFF00] sm:text-2xl">
                      ₹200
                    </span>
                  </div>

                  <p className="mt-1.5 rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-xs text-[#F4F4F5] sm:text-sm">
                    “Clutch 1v4! Keep grinding, zero cuts to YouTube 🔥”
                  </p>

                  {/* Animated TTS Waveform */}
                  <div className="mt-3 flex items-center gap-1.5">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#8B5CF6]">
                      Speaking
                    </span>
                    <div className="flex flex-1 items-center gap-1" aria-hidden="true">
                      {[14, 24, 18, 28, 12, 22, 26, 15, 20, 11].map((height, i) => (
                        <motion.span
                          key={i}
                          animate={{ scaleY: [0.35, 1, 0.4] }}
                          transition={{
                            duration: 0.55,
                            repeat: Infinity,
                            delay: i * 0.05,
                          }}
                          style={{ height: `${height * 0.55}px` }}
                          className="w-1 origin-center rounded-full bg-[#CCFF00]"
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeDemo?.type === 'meme' && (
                <motion.div
                  key={`meme-${activeDemo.id}`}
                  initial={{ opacity: 0, scale: 0.65, rotate: -6 }}
                  animate={{ opacity: 1, scale: 1.05, rotate: 0 }}
                  exit={{ opacity: 0, scale: 1.2 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 18 }}
                  className="relative flex flex-col items-center rounded-2xl border border-[#FF3B30]/60 bg-[#120708]/95 px-6 py-4 text-center shadow-[0_0_70px_-10px_rgba(255,59,48,0.65)] backdrop-blur-xl sm:px-8 sm:py-5"
                >
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF3B30]/20 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF3B30]">
                    <Flame className="h-3 w-3" />
                    Soundbox Triggered
                  </span>
                  <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F4F4F5] sm:text-4xl">
                    VINE BOOM 🗿
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#8E8E98]">
                    Hotkey [1] • Screen Shake FX + Sub-Bass Drop
                  </p>
                </motion.div>
              )}

              {!activeDemo && (
                <motion.div
                  key="idle-prompt"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="rounded-full border border-white/10 bg-[#050507]/85 px-3 py-1 font-mono text-[10px] text-[#8E8E98] backdrop-blur-md sm:px-3.5 sm:py-1.5 sm:text-[11px]"
                >
                  <span className="hidden sm:inline">
                    Click a live trigger below to fire an overlay event
                  </span>
                  <span className="sm:hidden">Tap trigger below</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Interactive Stage Trigger Bar */}
        <div className="mt-2.5 flex flex-col items-stretch justify-between gap-2.5 rounded-xl border border-white/[0.06] bg-[#050507] p-2.5 sm:flex-row sm:items-center sm:px-3.5">
          <div className="flex items-center gap-2 text-xs text-[#8E8E98]">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#CCFF00]" />
            <span>Interactive Stage Controls — triggers real Web Audio & overlays</span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:flex sm:items-center">
            <button
              type="button"
              onClick={onTriggerTipDemo}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#CCFF00]/40 bg-[#CCFF00]/10 px-3.5 py-2 font-mono text-xs font-semibold text-[#CCFF00] transition-all hover:bg-[#CCFF00] hover:text-[#050507]"
            >
              <IndianRupee className="h-3.5 w-3.5" />
              <span>₹200 UPI Tip + TTS</span>
            </button>
            <button
              type="button"
              onClick={onTriggerMemeDemo}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 font-mono text-xs font-semibold text-[#F4F4F5] transition-all hover:border-[#FF3B30]/60 hover:bg-[#FF3B30]/15 hover:text-[#FF3B30]"
            >
              <Flame className="h-3.5 w-3.5 text-[#FF3B30]" />
              <span>Vine Boom Meme</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
