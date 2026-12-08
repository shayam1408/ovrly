import { useEffect, useRef, useState, type RefObject } from 'react'
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion'
import {
  AtSign,
  Camera,
  Check,
  Clock,
  Disc3,
  Flame,
  HelpCircle,
  MessageSquare,
  MessagesSquare,
  MonitorPlay,
  Pin,
  Radio,
  ShieldAlert,
  Sparkles,
  Target,
  Trophy,
  Volume2,
  Zap,
} from 'lucide-react'
import { useStudio } from '../../context/useStudio'
import { OVERLAY_THEMES, type OverlayThemePreset } from '../../data/themes'
import type {
  ActiveSoundboxEvent,
  ActiveTriviaState,
  AlertAnimationStyle,
  ChaosFxId,
  ChatMessageItem,
  ChatPlatform,
  ChatViewerBadge,
  SocialHandleItem,
  SocialPlatform,
  SoundboxPad,
  SoundboxPosition,
  TipAlertItem,
} from '../../types/studio'
import { formatDurationHMS } from '../../utils/formatters'
import {
  playChaosSound,
  playSoundboxPadAudio,
  playUpiTipChime,
  speakTipMessage,
} from '../../utils/soundFx'

export interface OverlayCanvasStageProps {
  compact?: boolean
  transparentMode?: boolean
  enableAudioOnAlert?: boolean
}

interface ConfettiParticleSpec {
  id: number
  leftPct: number
  xDrift: number
  yDropPct: number
  rotateEnd: number
  delay: number
  duration: number
  width: number
  height: number
  isCircle: boolean
  colorRole: 'accent' | 'secondary' | 'white' | 'gold'
}

const CONFETTI_PARTICLES: ConfettiParticleSpec[] = Array.from(
  { length: 32 },
  (_, index) => {
    const roles: ConfettiParticleSpec['colorRole'][] = [
      'accent',
      'secondary',
      'white',
      'gold',
    ]
    return {
      id: index,
      leftPct: 6 + ((index * 29) % 88),
      xDrift: ((index % 7) - 3) * 28,
      yDropPct: 68 + ((index * 13) % 34),
      rotateEnd: (index % 2 === 0 ? 1 : -1) * (240 + ((index * 47) % 300)),
      delay: (index % 8) * 0.045,
      duration: 1.55 + (index % 5) * 0.22,
      width: index % 3 === 0 ? 9 : 7,
      height: index % 3 === 0 ? 9 : 13,
      isCircle: index % 5 === 0,
      colorRole: roles[index % roles.length],
    }
  },
)

const EQUALIZER_BARS = [
  { min: 0.28, max: 0.95, duration: 0.55, delay: 0 },
  { min: 0.35, max: 1, duration: 0.48, delay: 0.12 },
  { min: 0.25, max: 0.88, duration: 0.62, delay: 0.24 },
  { min: 0.32, max: 0.92, duration: 0.5, delay: 0.08 },
]

const TTS_WAVE_HEIGHTS = [12, 22, 16, 26, 14, 24, 20, 14, 22, 11]

const SOUNDBOX_WAVE_BARS = [10, 18, 13, 22, 15, 24, 17, 20, 12, 19, 14, 10]

const TRIVIA_OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const

const CHAT_PLATFORM_META: Record<
  ChatPlatform,
  { short: string; label: string; color: string; bg: string; border: string }
> = {
  YouTube: {
    short: 'YT',
    label: 'YouTube',
    color: '#FF3B30',
    bg: 'rgba(255, 59, 48, 0.16)',
    border: 'rgba(255, 59, 48, 0.45)',
  },
  Twitch: {
    short: 'TW',
    label: 'Twitch',
    color: '#8B5CF6',
    bg: 'rgba(139, 92, 246, 0.18)',
    border: 'rgba(139, 92, 246, 0.48)',
  },
  Kick: {
    short: 'KICK',
    label: 'Kick',
    color: '#CCFF00',
    bg: 'rgba(204, 255, 0, 0.15)',
    border: 'rgba(204, 255, 0, 0.44)',
  },
}

const CHAT_ROLE_BADGE_META: Record<
  ChatViewerBadge,
  { color: string; bg: string; border: string }
> = {
  MOD: {
    color: '#4ADE80',
    bg: 'rgba(34, 197, 94, 0.16)',
    border: 'rgba(74, 222, 128, 0.42)',
  },
  VIP: {
    color: '#C4B5FD',
    bg: 'rgba(139, 92, 246, 0.18)',
    border: 'rgba(139, 92, 246, 0.48)',
  },
  TIPPER: {
    color: '#CCFF00',
    bg: 'rgba(204, 255, 0, 0.15)',
    border: 'rgba(204, 255, 0, 0.45)',
  },
}

interface SoundboxAccentStyle {
  accentHex: string
  borderColor: string
  badgeBg: string
  badgeBorder: string
  glowRgba: string
  barGradient: string
}

const SOUNDBOX_ACCENT_STYLES: Record<SoundboxPad['accentRole'], SoundboxAccentStyle> = {
  lime: {
    accentHex: '#CCFF00',
    borderColor: 'rgba(204, 255, 0, 0.55)',
    badgeBg: 'rgba(204, 255, 0, 0.14)',
    badgeBorder: 'rgba(204, 255, 0, 0.4)',
    glowRgba: 'rgba(204, 255, 0, 0.34)',
    barGradient: 'linear-gradient(90deg, #CCFF00, #84CC16)',
  },
  crimson: {
    accentHex: '#FF3B30',
    borderColor: 'rgba(255, 59, 48, 0.55)',
    badgeBg: 'rgba(255, 59, 48, 0.15)',
    badgeBorder: 'rgba(255, 59, 48, 0.42)',
    glowRgba: 'rgba(255, 59, 48, 0.34)',
    barGradient: 'linear-gradient(90deg, #FF3B30, #FF6B4A)',
  },
  violet: {
    accentHex: '#8B5CF6',
    borderColor: 'rgba(139, 92, 246, 0.58)',
    badgeBg: 'rgba(139, 92, 246, 0.16)',
    badgeBorder: 'rgba(139, 92, 246, 0.44)',
    glowRgba: 'rgba(139, 92, 246, 0.34)',
    barGradient: 'linear-gradient(90deg, #8B5CF6, #C084FC)',
  },
  amber: {
    accentHex: '#FFB800',
    borderColor: 'rgba(255, 184, 0, 0.55)',
    badgeBg: 'rgba(255, 184, 0, 0.14)',
    badgeBorder: 'rgba(255, 184, 0, 0.4)',
    glowRgba: 'rgba(255, 184, 0, 0.32)',
    barGradient: 'linear-gradient(90deg, #FFB800, #F97316)',
  },
}

function getSoundboxPositionClass(position: SoundboxPosition): string {
  switch (position) {
    case 'top-left':
      return 'items-start justify-start'
    case 'top-right':
      return 'items-start justify-end'
    case 'center':
      return 'items-center justify-center'
    case 'bottom-left':
      return 'items-end justify-start'
    case 'bottom-right':
      return 'items-end justify-end'
  }
}

function getSoundboxMotionOffsets(position: SoundboxPosition): {
  initialY: number
  exitY: number
  initialScale: number
} {
  switch (position) {
    case 'top-left':
    case 'top-right':
      return { initialY: -16, exitY: -10, initialScale: 0.9 }
    case 'bottom-left':
    case 'bottom-right':
      return { initialY: 16, exitY: 10, initialScale: 0.9 }
    case 'center':
      return { initialY: 10, exitY: -8, initialScale: 0.82 }
  }
}

const GLITCH_SLICES = [
  { id: 1, top: '12%', height: '7%', offset: -18, color: '#00F0FF', delay: 0 },
  { id: 2, top: '31%', height: '4%', offset: 22, color: '#FF2A85', delay: 0.05 },
  { id: 3, top: '54%', height: '8%', offset: -14, color: '#CCFF00', delay: 0.09 },
  { id: 4, top: '76%', height: '5%', offset: 18, color: '#00F0FF', delay: 0.14 },
]

function formatCountdownMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}

function SocialPlatformIcon({
  platform,
  className,
}: {
  platform: SocialPlatform
  className?: string
}) {
  switch (platform) {
    case 'YouTube':
      return <MonitorPlay className={className} />
    case 'Instagram':
      return <Camera className={className} />
    case 'Discord':
      return <MessagesSquare className={className} />
    case 'X':
      return <AtSign className={className} />
  }
}

function getChaosLabel(fx: ChaosFxId): string {
  switch (fx) {
    case 'confetti':
      return 'CONFETTI'
    case 'shake':
      return 'SCREEN SHAKE'
    case 'flashbang':
      return 'FLASHBANG'
    case 'glitch':
      return 'RGB GLITCH'
  }
}

function getAlertMotionVariants(style: AlertAnimationStyle) {
  switch (style) {
    case 'cyber-glitch':
      return {
        initial: { opacity: 0, scale: 0.9, skewX: -12, x: -26 },
        animate: {
          opacity: 1,
          scale: 1,
          skewX: [8, -6, 3, 0],
          x: [-8, 8, -4, 0],
        },
        exit: { opacity: 0, scale: 0.92, skewX: 10, x: 18 },
        transition: { duration: 0.42, ease: 'easeOut' as const },
      }
    case 'glass-drop':
      return {
        initial: { opacity: 0, y: -42, scale: 0.95 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: -22, scale: 0.96 },
        transition: { type: 'spring' as const, stiffness: 220, damping: 22 },
      }
    case 'slide-pop':
    default:
      return {
        initial: { opacity: 0, y: 34, scale: 0.88 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: -18, scale: 0.94 },
        transition: { type: 'spring' as const, stiffness: 280, damping: 20 },
      }
  }
}

function LiveStatusPill({
  isLive,
  elapsedSeconds,
  theme,
  compact,
}: {
  isLive: boolean
  elapsedSeconds: number
  theme: OverlayThemePreset
  compact: boolean
}) {
  return (
    <div
      style={{
        backgroundColor: theme.surfaceBg,
        borderColor: isLive ? 'rgba(255, 59, 48, 0.48)' : theme.surfaceBorder,
        boxShadow: isLive
          ? '0 8px 28px -12px rgba(255, 59, 48, 0.45)'
          : `0 8px 24px -14px ${theme.glowRgba}`,
      }}
      className={`inline-flex shrink-0 items-center rounded-xl border backdrop-blur-xl ${
        compact
          ? 'gap-1.5 px-2 py-1 text-[9px] sm:gap-2 sm:px-2.5 sm:py-1.5 sm:text-[11px]'
          : 'gap-2 px-3 py-1.5 text-[11px] sm:px-3.5 sm:py-2 sm:text-xs'
      }`}
    >
      {isLive ? (
        <span className="inline-flex items-center gap-1.5 font-mono font-bold tracking-wider text-[#FF3B30]">
          <Radio
            className={`${
              compact ? 'h-2.5 w-2.5 sm:h-3 sm:w-3' : 'h-3.5 w-3.5'
            } animate-pulse`}
          />
          <span>LIVE</span>
          <span className="tabular-nums text-[#F4F4F5]">
            {formatDurationHMS(elapsedSeconds)}
          </span>
        </span>
      ) : (
        <span
          style={{ color: theme.textMuted }}
          className="inline-flex items-center gap-1.5 font-mono font-semibold uppercase tracking-wider"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
          <span>STANDBY</span>
        </span>
      )}

      <span
        className={`h-3 w-px bg-white/15 ${compact ? 'hidden sm:inline-block' : ''}`}
      />
      <span
        style={{ color: theme.textMuted }}
        className={`font-mono font-medium ${compact ? 'hidden sm:inline' : ''}`}
      >
        1080p60
      </span>
    </div>
  )
}

function LiveCounterPill({
  label,
  count,
  theme,
  compact,
}: {
  label: string
  count: number
  theme: OverlayThemePreset
  compact: boolean
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      style={{
        backgroundColor: theme.surfaceBg,
        borderColor: theme.surfaceBorder,
        boxShadow: `0 10px 26px -14px ${theme.glowRgba}`,
      }}
      className={`pointer-events-none inline-flex min-w-0 items-center rounded-xl border backdrop-blur-xl ${
        compact
          ? 'max-w-[148px] gap-1.5 px-2 py-0.5 text-[9px] sm:max-w-[215px] sm:gap-2 sm:px-2.5 sm:py-1 sm:text-[11px]'
          : 'max-w-[195px] gap-2 px-3 py-1.5 text-[11px] sm:max-w-[280px] sm:gap-2.5 sm:px-3.5 sm:py-1.5 sm:text-xs'
      }`}
    >
      <span
        aria-hidden="true"
        style={{
          backgroundColor: theme.accent,
          boxShadow: `0 0 8px ${theme.accent}`,
        }}
        className={`shrink-0 rounded-full ${compact ? 'h-1.5 w-1.5' : 'h-2 w-2'}`}
      />
      <span
        style={{ color: theme.textPrimary }}
        className="min-w-0 truncate font-medium tracking-tight"
      >
        {label.trim() || 'Counter'}
      </span>
      <span className="h-3 w-px shrink-0 bg-white/15" aria-hidden="true" />
      <span
        style={{
          color: theme.accent,
          textShadow: `0 0 12px ${theme.glowRgba}`,
        }}
        className={`shrink-0 font-mono font-bold tabular-nums ${
          compact ? 'text-[10px] sm:text-xs' : 'text-xs sm:text-sm'
        }`}
      >
        {count.toLocaleString('en-IN')}
      </span>
    </motion.div>
  )
}

function TopLeftHudStack({
  isLive,
  elapsedSeconds,
  counterVisible,
  counterLabel,
  counterCount,
  theme,
  compact,
}: {
  isLive: boolean
  elapsedSeconds: number
  counterVisible: boolean
  counterLabel: string
  counterCount: number
  theme: OverlayThemePreset
  compact: boolean
}) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-1.5">
      <LiveStatusPill
        isLive={isLive}
        elapsedSeconds={elapsedSeconds}
        theme={theme}
        compact={compact}
      />
      <AnimatePresence>
        {counterVisible && (
          <LiveCounterPill
            key="obs-live-counter"
            label={counterLabel}
            count={counterCount}
            theme={theme}
            compact={compact}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function GoalBarWidget({
  title,
  currentInr,
  targetInr,
  theme,
  compact,
  variant = 'hud',
}: {
  title: string
  currentInr: number
  targetInr: number
  theme: OverlayThemePreset
  compact: boolean
  variant?: 'hud' | 'card'
}) {
  const safeTarget = Math.max(1, targetInr)
  const pct = Math.min(100, Math.round((currentInr / safeTarget) * 100))

  const widthClass =
    variant === 'card'
      ? compact
        ? 'w-full max-w-[240px] sm:max-w-[300px]'
        : 'w-full max-w-md'
      : compact
        ? 'w-36 min-w-0 max-w-[56%] sm:w-56 sm:max-w-none'
        : 'w-44 min-w-0 max-w-[58%] sm:w-72 sm:max-w-none lg:w-80'

  return (
    <div
      style={{
        backgroundColor: theme.surfaceBg,
        borderColor: theme.surfaceBorder,
        boxShadow: `0 12px 32px -16px ${theme.glowRgba}`,
      }}
      className={`rounded-xl border backdrop-blur-xl ${widthClass} ${
        compact
          ? 'px-2 py-1.5 sm:px-3 sm:py-2'
          : 'px-3 py-2 sm:rounded-2xl sm:px-4 sm:py-3'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          style={{ color: theme.textPrimary }}
          className={`inline-flex min-w-0 items-center gap-1.5 truncate font-semibold ${
            compact
              ? 'text-[10px] sm:text-xs'
              : 'text-[11px] sm:text-xs lg:text-sm'
          }`}
        >
          <Target
            style={{ color: theme.accent }}
            className={`shrink-0 ${
              compact ? 'h-2.5 w-2.5 sm:h-3 sm:w-3' : 'h-3.5 w-3.5'
            }`}
          />
          <span className="truncate">{title || 'Stream Goal'}</span>
        </span>

        <span
          style={{
            backgroundColor: theme.badgeBg,
            color: theme.accent,
          }}
          className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono font-bold tabular-nums ${
            compact ? 'text-[9px] sm:text-[10px]' : 'text-[10px] sm:text-[11px]'
          }`}
        >
          {pct}%
        </span>
      </div>

      <div
        className={`mt-1 w-full overflow-hidden rounded-full bg-white/10 ${
          compact ? 'h-1 sm:mt-1.5 sm:h-1.5' : 'mt-1.5 h-1.5 sm:mt-2 sm:h-2'
        }`}
      >
        <motion.div
          className="h-full rounded-full"
          style={{
            backgroundImage: `linear-gradient(90deg, ${theme.accent}, ${theme.secondary})`,
            boxShadow: `0 0 14px ${theme.glowRgba}`,
          }}
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
        />
      </div>

      <div
        className={`mt-1 flex items-center justify-between gap-2 font-mono tabular-nums ${
          compact ? 'text-[9px] sm:text-[10px]' : 'mt-1.5 text-[10px] sm:text-xs'
        }`}
      >
        <span style={{ color: theme.accent }} className="font-bold">
          {formatInr(currentInr)}
        </span>
        <span style={{ color: theme.textMuted }}>
          / {formatInr(targetInr)}
        </span>
      </div>
    </div>
  )
}

function NowPlayingWidget({
  songTitle,
  artist,
  isPlaying,
  theme,
  compact,
}: {
  songTitle: string
  artist: string
  isPlaying: boolean
  theme: OverlayThemePreset
  compact: boolean
}) {
  return (
    <div
      style={{
        backgroundColor: theme.surfaceBg,
        borderColor: theme.surfaceBorder,
        boxShadow: `0 10px 28px -14px ${theme.glowRgba}`,
      }}
      className={`inline-flex min-w-0 items-center rounded-full border backdrop-blur-xl ${
        compact
          ? 'max-w-[165px] gap-1.5 px-2 py-1 sm:max-w-[235px] sm:gap-2 sm:px-3 sm:py-1.5'
          : 'max-w-[210px] gap-2 px-2.5 py-1.5 sm:max-w-[300px] sm:gap-2.5 sm:px-3.5 sm:py-2'
      }`}
    >
      <Disc3
        style={{
          color: theme.accent,
          animationDuration: '4s',
        }}
        className={`shrink-0 ${isPlaying ? 'animate-spin' : ''} ${
          compact ? 'h-3.5 w-3.5 sm:h-4 sm:w-4' : 'h-4 w-4 sm:h-5 sm:w-5'
        }`}
      />

      <div className="min-w-0 flex-1 leading-tight">
        <div
          style={{ color: theme.textMuted }}
          className={`font-mono uppercase tracking-wider ${
            compact ? 'text-[7px] sm:text-[8px]' : 'text-[8px] sm:text-[9px]'
          }`}
        >
          {isPlaying ? 'Now Playing' : 'Track Paused'}
        </div>
        <div
          style={{ color: theme.textPrimary }}
          className={`truncate font-medium ${
            compact
              ? 'text-[9px] sm:text-[11px]'
              : 'text-[10px] sm:text-xs'
          }`}
        >
          {songTitle || 'Untitled Track'}
          {artist ? (
            <span style={{ color: theme.textMuted }}> • {artist}</span>
          ) : null}
        </div>
      </div>

      <div
        className={`items-end gap-0.5 pr-0.5 ${
          compact ? 'hidden sm:flex' : 'flex'
        }`}
        aria-hidden="true"
      >
        {EQUALIZER_BARS.map((bar, index) => (
          <motion.span
            key={index}
            style={{
              backgroundColor: index % 2 === 0 ? theme.accent : theme.secondary,
              height: compact ? '10px' : '13px',
            }}
            animate={
              isPlaying
                ? { scaleY: [bar.min, bar.max, bar.min] }
                : { scaleY: 0.25 }
            }
            transition={
              isPlaying
                ? {
                    duration: bar.duration,
                    repeat: Infinity,
                    delay: bar.delay,
                    ease: 'easeInOut',
                  }
                : { duration: 0.25 }
            }
            className="w-0.5 origin-bottom rounded-full"
          />
        ))}
      </div>
    </div>
  )
}

function SocialRotatorPill({
  handles,
  activeIndex,
  theme,
  compact,
}: {
  handles: SocialHandleItem[]
  activeIndex: number
  theme: OverlayThemePreset
  compact: boolean
}) {
  if (handles.length === 0) return null
  const current = handles[activeIndex % handles.length]

  return (
    <div
      style={{
        backgroundColor: theme.surfaceBg,
        borderColor: theme.surfaceBorder,
        boxShadow: `0 10px 28px -14px ${theme.glowRgba}`,
      }}
      className={`inline-flex min-w-0 items-center overflow-hidden rounded-full border backdrop-blur-xl ${
        compact
          ? 'max-w-[140px] gap-1.5 px-2 py-1 sm:max-w-[205px] sm:gap-2 sm:px-2.5 sm:py-1.5'
          : 'max-w-[190px] gap-2 px-2.5 py-1.5 sm:max-w-[240px] sm:gap-2.5 sm:px-3.5 sm:py-2'
      }`}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="flex min-w-0 items-center gap-1.5 sm:gap-2"
        >
          <span
            style={{
              backgroundColor: theme.badgeBg,
              color: theme.accent,
            }}
            className={`flex shrink-0 items-center justify-center rounded-full ${
              compact ? 'h-4 w-4 sm:h-5 sm:w-5' : 'h-5 w-5 sm:h-6 sm:w-6'
            }`}
          >
            <SocialPlatformIcon
              platform={current.platform}
              className={
                compact ? 'h-2.5 w-2.5 sm:h-3 sm:w-3' : 'h-3 w-3 sm:h-3.5 sm:w-3.5'
              }
            />
          </span>
          <div className="min-w-0 leading-tight">
            <div
              style={{ color: theme.textMuted }}
              className={`font-mono uppercase tracking-wider ${
                compact ? 'text-[7px] sm:text-[8px]' : 'text-[8px] sm:text-[9px]'
              }`}
            >
              {current.platform}
            </div>
            <div
              style={{ color: theme.textPrimary }}
              className={`truncate font-mono font-medium ${
                compact ? 'text-[9px] sm:text-[11px]' : 'text-[10px] sm:text-xs'
              }`}
            >
              {current.handle}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {handles.length > 1 && (
        <div
          className={`items-center gap-0.5 ${compact ? 'hidden sm:flex' : 'hidden sm:flex'}`}
          aria-hidden="true"
        >
          {handles.map((item, idx) => (
            <span
              key={item.id}
              style={{
                backgroundColor:
                  idx === activeIndex % handles.length
                    ? theme.accent
                    : 'rgba(255,255,255,0.2)',
              }}
              className="h-1 w-1 rounded-full transition-colors"
            />
          ))}
        </div>
      )}
    </div>
  )
}

function HypeMeterWidget({
  label,
  level,
  celebrations,
  theme,
  compact,
}: {
  label: string
  level: number
  celebrations: number
  theme: OverlayThemePreset
  compact: boolean
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(level)))
  const isMax = clamped >= 100

  return (
    <div
      style={{
        backgroundColor: theme.surfaceBg,
        borderColor: isMax ? theme.accent : theme.surfaceBorder,
        boxShadow: isMax
          ? `0 0 28px -4px ${theme.glowRgba}`
          : `0 10px 28px -14px ${theme.glowRgba}`,
      }}
      className={`relative flex shrink-0 flex-col rounded-xl border backdrop-blur-xl transition-colors ${
        compact
          ? 'w-28 px-2 py-1.5 sm:w-36 sm:px-2.5 sm:py-2'
          : 'w-32 px-2.5 py-2 sm:w-40 sm:rounded-2xl sm:px-3.5 sm:py-2.5'
      }`}
    >
      <AnimatePresence>
        {isMax && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 320, damping: 18 }}
            style={{
              backgroundColor: theme.accent,
              color: theme.accentContrast,
              boxShadow: `0 0 20px ${theme.glowRgba}`,
            }}
            className={`absolute -top-2.5 right-2 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-mono font-bold uppercase tracking-wider ${
              compact ? 'text-[7px] sm:text-[8px]' : 'text-[8px] sm:text-[9px]'
            }`}
          >
            <Sparkles className="h-2.5 w-2.5" />
            <span>MAX HYPE!</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between gap-1.5">
        <span
          style={{ color: theme.textPrimary }}
          className={`inline-flex min-w-0 items-center gap-1 truncate font-semibold ${
            compact ? 'text-[9px] sm:text-[11px]' : 'text-[10px] sm:text-xs'
          }`}
        >
          <Flame
            style={{ color: isMax ? theme.accent : theme.secondary }}
            className={`shrink-0 ${isMax ? 'animate-pulse' : ''} ${
              compact ? 'h-2.5 w-2.5 sm:h-3 sm:w-3' : 'h-3.5 w-3.5'
            }`}
          />
          <span className="truncate">{label || 'Hype Meter'}</span>
        </span>

        <span
          style={{ color: theme.accent }}
          className={`shrink-0 font-mono font-bold tabular-nums ${
            compact ? 'text-[9px] sm:text-[11px]' : 'text-[10px] sm:text-xs'
          }`}
        >
          {clamped}%
        </span>
      </div>

      {/* Desktop full-canvas vertical gauge + mobile/compact horizontal gauge */}
      {!compact && (
        <div className="mt-2 hidden items-end gap-2 sm:flex">
          <div className="relative h-14 w-3 overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="absolute inset-x-0 bottom-0 rounded-full"
              style={{
                backgroundImage: `linear-gradient(0deg, ${theme.secondary}, ${theme.accent})`,
                boxShadow: `0 0 12px ${theme.glowRgba}`,
              }}
              initial={false}
              animate={{ height: `${clamped}%` }}
              transition={{ type: 'spring', stiffness: 140, damping: 18 }}
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-1">
            <span
              style={{ color: theme.textMuted }}
              className="font-mono text-[9px] uppercase tracking-wider"
            >
              {isMax ? 'Overdrive Burst' : 'Chat Energy'}
            </span>
            {celebrations > 0 && (
              <span
                style={{
                  backgroundColor: theme.badgeBg,
                  color: theme.accent,
                }}
                className="inline-flex w-fit items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold"
              >
                <Trophy className="h-2.5 w-2.5" />×{celebrations}
              </span>
            )}
          </div>
        </div>
      )}

      <div
        className={`mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10 ${
          !compact ? 'sm:hidden' : ''
        }`}
      >
        <motion.div
          className="h-full rounded-full"
          style={{
            backgroundImage: `linear-gradient(90deg, ${theme.secondary}, ${theme.accent})`,
            boxShadow: `0 0 12px ${theme.glowRgba}`,
          }}
          initial={false}
          animate={{ width: `${clamped}%` }}
          transition={{ type: 'spring', stiffness: 140, damping: 18 }}
        />
      </div>

      {compact && celebrations > 0 && (
        <div
          style={{ color: theme.textMuted }}
          className="mt-1 flex items-center justify-end gap-1 font-mono text-[8px]"
        >
          <Trophy style={{ color: theme.accent }} className="h-2 w-2" />
          <span>×{celebrations}</span>
        </div>
      )}
    </div>
  )
}

function SoundboxTipBadge({ compact }: { compact: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-[#CCFF00]/45 bg-[#CCFF00]/15 font-mono font-bold uppercase tracking-wider text-[#CCFF00] ${
        compact ? 'px-1.5 py-0.5 text-[8px] sm:text-[9px]' : 'px-2 py-0.5 text-[10px]'
      }`}
    >
      <Zap className={compact ? 'h-2 w-2' : 'h-2.5 w-2.5'} />
      <span>Tip ₹20</span>
    </span>
  )
}

function SoundboxHotkeyPill({
  hotkey,
  compact,
}: {
  hotkey: string
  compact: boolean
}) {
  if (!hotkey.trim()) return null
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md border border-white/15 bg-[#050507] font-mono font-bold uppercase text-[#F4F4F5] ${
        compact ? 'px-1.5 py-0.5 text-[8px]' : 'px-2 py-0.5 text-[10px]'
      }`}
    >
      {hotkey}
    </span>
  )
}

function SoundboxVideoFrame({
  mediaUrl,
  volume,
  enableAudioOnAlert,
  eventId,
  compact,
  videoRef,
}: {
  mediaUrl: string
  volume: number
  enableAudioOnAlert: boolean
  eventId: string
  compact: boolean
  videoRef: RefObject<HTMLVideoElement | null>
}) {
  useEffect(() => {
    const el = videoRef.current
    if (!el) return
    el.volume = Math.max(0, Math.min(1, volume))
    el.muted = !enableAudioOnAlert
    if (enableAudioOnAlert && el.paused) {
      void el.play().catch(() => undefined)
    }
  }, [enableAudioOnAlert, eventId, videoRef, volume])

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#050507]">
      <video
        ref={videoRef}
        data-event-id={eventId}
        src={mediaUrl}
        autoPlay
        loop
        playsInline
        muted={!enableAudioOnAlert}
        className={`block w-full object-cover ${
          compact
            ? 'max-h-[104px] sm:max-h-[148px]'
            : 'max-h-[210px] sm:max-h-[290px] lg:max-h-[340px]'
        }`}
      />
    </div>
  )
}

function ActiveSoundboxPopup({
  event,
  compact,
  enableAudioOnAlert,
  videoRef,
}: {
  event: ActiveSoundboxEvent
  compact: boolean
  enableAudioOnAlert: boolean
  videoRef: RefObject<HTMLVideoElement | null>
}) {
  const { pad, masterVolume, durationMs, eventId } = event
  const accentStyle =
    SOUNDBOX_ACCENT_STYLES[pad.accentRole] ?? SOUNDBOX_ACCENT_STYLES.lime
  const offsets = getSoundboxMotionOffsets(pad.position)
  const effectiveVolume = Math.max(0, Math.min(1, pad.volume * masterVolume))
  const durationSeconds = Math.max(0.8, durationMs / 1000)

  if (pad.mediaType === 'video-file' && pad.mediaUrl) {
    return (
      <motion.div
        initial={{ opacity: 0, y: offsets.initialY, scale: offsets.initialScale }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: offsets.exitY, scale: 0.92 }}
        transition={{ type: 'spring', stiffness: 360, damping: 24 }}
        style={{
          borderColor: accentStyle.borderColor,
          boxShadow: `0 0 42px -10px ${accentStyle.glowRgba}, 0 22px 44px -16px rgba(0, 0, 0, 0.94)`,
        }}
        className={`pointer-events-none relative overflow-hidden rounded-2xl border bg-[#0C0C10]/95 backdrop-blur-2xl ${
          compact
            ? 'w-[180px] max-w-full p-2 sm:w-[240px] sm:p-2.5'
            : 'w-[240px] max-w-full p-2.5 sm:w-[330px] sm:p-3 lg:w-[380px]'
        }`}
      >
        <div
          aria-hidden="true"
          style={{ backgroundImage: accentStyle.barGradient }}
          className="absolute inset-x-0 top-0 h-0.5"
        />

        <SoundboxVideoFrame
          mediaUrl={pad.mediaUrl}
          volume={effectiveVolume}
          enableAudioOnAlert={enableAudioOnAlert}
          eventId={eventId}
          compact={compact}
          videoRef={videoRef}
        />

        <div
          className={`flex items-center justify-between gap-1.5 ${
            compact ? 'mt-1.5' : 'mt-2'
          }`}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className={`truncate font-display font-bold text-[#F4F4F5] ${
                compact ? 'text-[10px] sm:text-xs' : 'text-xs sm:text-sm'
              }`}
            >
              {pad.label}
            </span>
            <SoundboxHotkeyPill hotkey={pad.hotkey} compact={compact} />
          </div>
          {pad.tipTriggerable && <SoundboxTipBadge compact={compact} />}
        </div>

        <motion.div
          aria-hidden="true"
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: durationSeconds, ease: 'linear' }}
          style={{ backgroundImage: accentStyle.barGradient }}
          className="mt-1.5 h-0.5 w-full origin-left rounded-full opacity-80"
        />
      </motion.div>
    )
  }

  if (pad.mediaType === 'image-file' && pad.mediaUrl) {
    return (
      <motion.div
        initial={{ opacity: 0, y: offsets.initialY, scale: offsets.initialScale }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: offsets.exitY, scale: 0.92 }}
        transition={{ type: 'spring', stiffness: 360, damping: 24 }}
        style={{
          borderColor: accentStyle.borderColor,
          boxShadow: `0 0 42px -10px ${accentStyle.glowRgba}, 0 22px 44px -16px rgba(0, 0, 0, 0.94)`,
        }}
        className={`pointer-events-none relative overflow-hidden rounded-2xl border bg-[#0C0C10]/95 backdrop-blur-2xl ${
          compact
            ? 'w-[180px] max-w-full p-2 sm:w-[240px] sm:p-2.5'
            : 'w-[240px] max-w-full p-2.5 sm:w-[330px] sm:p-3 lg:w-[380px]'
        }`}
      >
        <div
          aria-hidden="true"
          style={{ backgroundImage: accentStyle.barGradient }}
          className="absolute inset-x-0 top-0 h-0.5"
        />

        <motion.div
          initial={{ scale: 0.94 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#050507]"
        >
          <img
            src={pad.mediaUrl}
            alt={pad.label}
            className={`block w-full object-contain ${
              compact
                ? 'max-h-[104px] sm:max-h-[148px]'
                : 'max-h-[210px] sm:max-h-[290px] lg:max-h-[340px]'
            }`}
          />
        </motion.div>

        <div
          className={`flex items-center justify-between gap-1.5 ${
            compact ? 'mt-1.5' : 'mt-2'
          }`}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className={`truncate font-display font-bold text-[#F4F4F5] ${
                compact ? 'text-[10px] sm:text-xs' : 'text-xs sm:text-sm'
              }`}
            >
              {pad.label}
            </span>
            <SoundboxHotkeyPill hotkey={pad.hotkey} compact={compact} />
          </div>
          {pad.tipTriggerable && <SoundboxTipBadge compact={compact} />}
        </div>

        <motion.div
          aria-hidden="true"
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: durationSeconds, ease: 'linear' }}
          style={{ backgroundImage: accentStyle.barGradient }}
          className="mt-1.5 h-0.5 w-full origin-left rounded-full opacity-80"
        />
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: offsets.initialY, scale: offsets.initialScale }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: offsets.exitY, scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 380, damping: 23 }}
      style={{
        borderColor: accentStyle.borderColor,
        boxShadow: `0 0 46px -10px ${accentStyle.glowRgba}, 0 22px 44px -16px rgba(0, 0, 0, 0.94)`,
      }}
      className={`pointer-events-none relative overflow-hidden rounded-2xl border bg-[#0C0C10]/95 backdrop-blur-2xl ${
        compact
          ? 'w-auto min-w-[165px] max-w-[235px] p-2.5 sm:min-w-[215px] sm:max-w-[285px] sm:p-3'
          : 'w-auto min-w-[230px] max-w-[300px] p-3.5 sm:min-w-[290px] sm:max-w-[360px] sm:p-4'
      }`}
    >
      <div
        aria-hidden="true"
        style={{ backgroundImage: accentStyle.barGradient }}
        className="absolute inset-x-0 top-0 h-1"
      />

      <div
        aria-hidden="true"
        style={{
          background: `radial-gradient(circle at 18% 28%, ${accentStyle.badgeBg}, transparent 68%)`,
        }}
        className="pointer-events-none absolute inset-0"
      />

      <div className="relative flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5">
          <span
            style={{
              backgroundColor: accentStyle.badgeBg,
              borderColor: accentStyle.badgeBorder,
              color: accentStyle.accentHex,
            }}
            className={`inline-flex items-center rounded-full border font-mono font-bold uppercase tracking-wider ${
              compact ? 'px-1.5 py-0.5 text-[8px]' : 'px-2 py-0.5 text-[10px]'
            }`}
          >
            {pad.category === 'meme' ? 'MEME FX' : 'SOUNDBOX'}
          </span>
          <SoundboxHotkeyPill hotkey={pad.hotkey} compact={compact} />
        </div>

        {pad.tipTriggerable && <SoundboxTipBadge compact={compact} />}
      </div>

      <div
        className={`relative flex items-center ${
          compact ? 'mt-2 gap-2' : 'mt-2.5 gap-3'
        }`}
      >
        <motion.div
          initial={{ scale: 0.72, rotate: -10 }}
          animate={{ scale: [0.88, 1.08, 1], rotate: [0, -6, 6, 0] }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          style={{
            borderColor: accentStyle.badgeBorder,
            backgroundColor: 'rgba(5, 5, 7, 0.92)',
            boxShadow: `0 0 20px -6px ${accentStyle.glowRgba}`,
          }}
          className={`flex shrink-0 items-center justify-center rounded-xl border ${
            compact
              ? 'h-8 w-8 text-base sm:h-10 sm:w-10 sm:text-xl'
              : 'h-11 w-11 text-2xl sm:h-12 sm:w-12 sm:text-3xl'
          }`}
        >
          <span aria-hidden="true">{pad.popupEmoji || '🔊'}</span>
        </motion.div>

        <div className="min-w-0 flex-1">
          <div
            style={{
              textShadow: `0 0 18px ${accentStyle.glowRgba}`,
            }}
            className={`truncate font-display font-bold uppercase tracking-tight text-[#F4F4F5] ${
              compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-lg'
            }`}
          >
            {pad.popupHeadline || pad.label}
          </div>
          {pad.popupSubtitle && (
            <div
              className={`truncate text-[#8E8E98] ${
                compact ? 'text-[9px] sm:text-[11px]' : 'text-[11px] sm:text-xs'
              }`}
            >
              {pad.popupSubtitle}
            </div>
          )}
        </div>
      </div>

      <div
        className={`relative flex items-center gap-1.5 ${
          compact ? 'mt-2' : 'mt-3'
        }`}
      >
        <Volume2
          style={{ color: accentStyle.accentHex }}
          className={`shrink-0 ${compact ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'}`}
        />

        <div className="flex flex-1 items-center gap-1" aria-hidden="true">
          {SOUNDBOX_WAVE_BARS.map((height, idx) => (
            <motion.span
              key={idx}
              animate={{ scaleY: [0.28, 1, 0.34] }}
              transition={{
                duration: 0.48,
                repeat: Infinity,
                delay: idx * 0.045,
                ease: 'easeInOut',
              }}
              style={{
                height: `${Math.round(height * (compact ? 0.42 : 0.62))}px`,
                backgroundColor: accentStyle.accentHex,
                opacity: idx % 2 === 0 ? 0.95 : 0.62,
              }}
              className="flex-1 origin-center rounded-full"
            />
          ))}
        </div>
      </div>

      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{ duration: durationSeconds, ease: 'linear' }}
        style={{ backgroundImage: accentStyle.barGradient }}
        className="mt-2 h-0.5 w-full origin-left rounded-full opacity-80"
      />
    </motion.div>
  )
}

function ActiveTipAlertCard({
  alert,
  theme,
  compact,
}: {
  alert: TipAlertItem
  theme: OverlayThemePreset
  compact: boolean
}) {
  const motionCfg = getAlertMotionVariants(alert.animationStyle)
  const isGlitchStyle = alert.animationStyle === 'cyber-glitch'

  return (
    <motion.div
      key={alert.id}
      initial={motionCfg.initial}
      animate={motionCfg.animate}
      exit={motionCfg.exit}
      transition={motionCfg.transition}
      style={{
        backgroundColor: theme.surfaceBg,
        borderColor: isGlitchStyle ? theme.secondary : theme.accent,
        boxShadow: `0 0 60px -12px ${theme.glowRgba}, 0 24px 50px -18px rgba(0, 0, 0, 0.92)`,
      }}
      className={`pointer-events-none relative w-full overflow-hidden rounded-2xl border backdrop-blur-2xl ${
        compact
          ? 'max-w-[260px] p-2.5 sm:max-w-sm sm:p-4'
          : 'max-w-[320px] p-3.5 sm:max-w-md sm:p-5 lg:max-w-lg lg:p-6'
      }`}
    >
      {/* Top gradient accent bar */}
      <div
        aria-hidden="true"
        style={{
          backgroundImage: `linear-gradient(90deg, ${theme.accent}, ${theme.secondary})`,
        }}
        className="absolute inset-x-0 top-0 h-1"
      />

      {isGlitchStyle && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.08) 3px, rgba(255,255,255,0.08) 4px)',
          }}
        />
      )}

      <div className="relative flex flex-wrap items-center justify-between gap-1.5">
        <span
          style={{
            backgroundColor: theme.badgeBg,
            color: theme.accent,
          }}
          className={`inline-flex items-center gap-1 rounded-full font-mono font-bold uppercase tracking-wider ${
            compact
              ? 'px-2 py-0.5 text-[8px] sm:text-[10px]'
              : 'px-2.5 py-0.5 text-[10px] sm:text-[11px]'
          }`}
        >
          <Zap className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
          <span>0% CUT UPI</span>
        </span>

        {alert.chaosFx && (
          <span
            style={{
              backgroundColor: 'rgba(255,255,255,0.07)',
              color: theme.secondary,
              borderColor: theme.surfaceBorder,
            }}
            className={`rounded-full border font-mono font-semibold uppercase tracking-wider ${
              compact
                ? 'px-1.5 py-0.5 text-[8px] sm:text-[9px]'
                : 'px-2 py-0.5 text-[9px] sm:text-[10px]'
            }`}
          >
            {getChaosLabel(alert.chaosFx)}
          </span>
        )}
      </div>

      <div
        className={`relative flex flex-wrap items-baseline gap-x-2 gap-y-0.5 ${
          compact ? 'mt-2' : 'mt-3'
        }`}
      >
        <span
          style={{ color: theme.textPrimary }}
          className={`max-w-full truncate font-display font-bold tracking-tight ${
            compact ? 'text-sm sm:text-lg' : 'text-lg sm:text-2xl'
          }`}
        >
          {alert.viewerName}
        </span>
        <span
          style={{ color: theme.textMuted }}
          className={compact ? 'text-[10px] sm:text-xs' : 'text-xs sm:text-sm'}
        >
          tipped
        </span>
        <span
          style={{
            color: theme.accent,
            textShadow: `0 0 18px ${theme.glowRgba}`,
          }}
          className={`font-mono font-bold tabular-nums ${
            compact ? 'text-base sm:text-xl' : 'text-xl sm:text-3xl'
          }`}
        >
          {formatInr(alert.amountInr)}
        </span>
      </div>

      {alert.message.trim() && (
        <p
          style={{ color: theme.textPrimary }}
          className={`relative break-words rounded-xl border border-white/[0.08] bg-white/[0.04] leading-snug ${
            compact
              ? 'mt-1.5 px-2.5 py-1.5 text-[10px] sm:mt-2 sm:px-3 sm:py-2 sm:text-xs'
              : 'mt-2.5 px-3 py-2 text-xs sm:px-3.5 sm:py-2.5 sm:text-sm'
          }`}
        >
          “{alert.message}”
        </p>
      )}

      {alert.ttsSpoken && (
        <div
          className={`relative flex items-center gap-2 ${
            compact ? 'mt-2' : 'mt-3'
          }`}
        >
          <span
            style={{ color: theme.secondary }}
            className={`inline-flex shrink-0 items-center gap-1 font-mono font-semibold uppercase tracking-wider ${
              compact ? 'text-[8px] sm:text-[9px]' : 'text-[10px]'
            }`}
          >
            <Volume2 className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
            <span>AI TTS</span>
          </span>

          <div className="flex flex-1 items-center gap-1" aria-hidden="true">
            {TTS_WAVE_HEIGHTS.map((height, idx) => (
              <motion.span
                key={idx}
                animate={{ scaleY: [0.32, 1, 0.38] }}
                transition={{
                  duration: 0.52,
                  repeat: Infinity,
                  delay: idx * 0.05,
                }}
                style={{
                  height: `${Math.round(height * (compact ? 0.42 : 0.62))}px`,
                  backgroundColor:
                    idx % 2 === 0 ? theme.accent : theme.secondary,
                }}
                className="w-1 origin-center rounded-full"
              />
            ))}
          </div>
        </div>
      )}
    </motion.div>
  )
}

function ConfettiBurstOverlay({
  alertId,
  theme,
}: {
  alertId: string
  theme: OverlayThemePreset
}) {
  const resolveColor = (role: ConfettiParticleSpec['colorRole']) => {
    switch (role) {
      case 'accent':
        return theme.accent
      case 'secondary':
        return theme.secondary
      case 'gold':
        return '#FFB800'
      case 'white':
        return '#F4F4F5'
    }
  }

  return (
    <div
      key={`confetti-${alertId}`}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      {CONFETTI_PARTICLES.map((particle) => (
        <motion.span
          key={particle.id}
          initial={{
            opacity: 1,
            y: '-8%',
            x: 0,
            rotate: 0,
            scale: 0.9,
          }}
          animate={{
            opacity: [1, 1, 0],
            y: `${particle.yDropPct}vh`,
            x: particle.xDrift,
            rotate: particle.rotateEnd,
            scale: [0.9, 1.15, 0.85],
          }}
          transition={{
            duration: particle.duration,
            delay: particle.delay,
            ease: 'easeOut',
          }}
          style={{
            position: 'absolute',
            top: '-2%',
            left: `${particle.leftPct}%`,
            width: `${particle.width}px`,
            height: `${particle.height}px`,
            borderRadius: particle.isCircle ? '9999px' : '2px',
            backgroundColor: resolveColor(particle.colorRole),
            boxShadow: `0 0 8px ${theme.glowRgba}`,
          }}
        />
      ))}
    </div>
  )
}

function GlitchBurstOverlay({
  alertId,
}: {
  alertId: string
}) {
  return (
    <motion.div
      key={`glitch-${alertId}`}
      aria-hidden="true"
      initial={{ opacity: 0.95 }}
      animate={{ opacity: [0.95, 0.35, 0.9, 0.2, 0] }}
      transition={{ duration: 0.75, ease: 'easeOut' }}
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 1px, transparent 1px, transparent 4px)',
        }}
      />
      {GLITCH_SLICES.map((slice) => (
        <motion.div
          key={slice.id}
          initial={{ x: slice.offset, opacity: 0.85 }}
          animate={{
            x: [slice.offset, -slice.offset * 0.7, slice.offset * 0.4, 0],
            opacity: [0.85, 0.65, 0.4, 0],
          }}
          transition={{
            duration: 0.55,
            delay: slice.delay,
            ease: 'easeOut',
          }}
          style={{
            top: slice.top,
            height: slice.height,
            background: `linear-gradient(90deg, transparent 0%, ${slice.color}40 35%, rgba(255,255,255,0.35) 50%, ${slice.color}40 65%, transparent 100%)`,
          }}
          className="absolute inset-x-0 mix-blend-screen"
        />
      ))}
    </motion.div>
  )
}

function ChatRoleBadgePill({
  badge,
  compact,
}: {
  badge: ChatViewerBadge
  compact: boolean
}) {
  const style = CHAT_ROLE_BADGE_META[badge]
  return (
    <span
      style={{
        backgroundColor: style.bg,
        borderColor: style.border,
        color: style.color,
      }}
      className={`inline-flex shrink-0 items-center rounded border font-mono font-bold uppercase tracking-wider ${
        compact
          ? 'px-1 py-0.5 text-[7px] sm:text-[8px]'
          : 'px-1.5 py-0.5 text-[9px]'
      }`}
    >
      {badge}
    </span>
  )
}

function FloatingMultiChatBox({
  messages,
  theme,
  compact,
}: {
  messages: ChatMessageItem[]
  theme: OverlayThemePreset
  compact: boolean
}) {
  const latestMessages = messages.slice(-4)

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
      style={{
        backgroundColor: theme.surfaceBg,
        borderColor: theme.surfaceBorder,
        boxShadow: `0 14px 34px -16px ${theme.glowRgba}, 0 18px 40px -18px rgba(0, 0, 0, 0.88)`,
      }}
      className={`pointer-events-none absolute z-[14] overflow-hidden rounded-2xl border backdrop-blur-xl ${
        compact
          ? 'bottom-[70px] left-2.5 w-[156px] max-w-[calc(100%-1.25rem)] p-1.5 sm:bottom-14 sm:left-4 sm:w-[235px] sm:p-2'
          : 'bottom-24 left-3.5 w-[230px] max-w-[calc(100%-1.75rem)] p-2 sm:bottom-20 sm:left-6 sm:w-[320px] sm:p-2.5 lg:bottom-24 lg:left-8 lg:w-[360px] lg:p-3'
      }`}
    >
      <div
        className={`items-center justify-between gap-2 border-b border-white/[0.08] pb-1 sm:pb-1.5 ${
          compact ? 'mb-1 hidden sm:flex' : 'mb-1.5 flex'
        }`}
      >
        <span
          style={{ color: theme.textPrimary }}
          className={`inline-flex items-center gap-1.5 font-mono font-bold uppercase tracking-wider ${
            compact ? 'text-[9px]' : 'text-[10px]'
          }`}
        >
          <MessageSquare
            style={{ color: theme.accent }}
            className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'}
          />
          <span>MULTI-CHAT</span>
        </span>
        <span
          style={{ color: theme.accent }}
          className={`inline-flex items-center gap-1 font-mono uppercase tracking-wider ${
            compact ? 'text-[8px]' : 'text-[9px]'
          }`}
        >
          <span
            style={{
              backgroundColor: theme.accent,
              boxShadow: `0 0 8px ${theme.accent}`,
            }}
            className="h-1.5 w-1.5 animate-pulse rounded-full"
          />
          <span>LIVE</span>
        </span>
      </div>

      {latestMessages.length === 0 ? (
        <p
          style={{ color: theme.textMuted }}
          className={`font-mono ${
            compact ? 'text-[8px] sm:text-[9px]' : 'text-[10px]'
          }`}
        >
          Waiting for chat messages…
        </p>
      ) : (
        <div className={compact ? 'space-y-0.5 sm:space-y-1' : 'space-y-1.5'}>
          <AnimatePresence initial={false}>
            {latestMessages.map((msg) => {
              const platform = CHAT_PLATFORM_META[msg.platform]
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className={`flex min-w-0 items-start rounded-lg bg-white/[0.03] ${
                    compact
                      ? 'gap-1 px-1 py-0.5 sm:gap-1.5 sm:px-1.5 sm:py-1'
                      : 'gap-1.5 px-2 py-1'
                  }`}
                >
                  <span
                    style={{
                      backgroundColor: platform.bg,
                      borderColor: platform.border,
                      color: platform.color,
                    }}
                    className={`mt-0.5 inline-flex shrink-0 items-center rounded border font-mono font-bold uppercase leading-none ${
                      compact
                        ? 'px-1 py-[1px] text-[6.5px] sm:text-[8px]'
                        : 'px-1 py-0.5 text-[8px] sm:text-[9px]'
                    }`}
                  >
                    {platform.short}
                  </span>

                  <p
                    className={`min-w-0 flex-1 ${
                      compact
                        ? 'truncate text-[8px] leading-tight sm:text-[10px]'
                        : 'line-clamp-2 break-words text-[10px] leading-snug sm:text-xs'
                    }`}
                  >
                    <span
                      style={{ color: theme.textPrimary }}
                      className="font-semibold"
                    >
                      {msg.username}:
                    </span>{' '}
                    <span
                      style={{ color: theme.textPrimary }}
                      className="opacity-85"
                    >
                      {msg.message}
                    </span>
                  </p>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  )
}

function PinnedChatSpotlightCard({
  message,
  theme,
  compact,
}: {
  message: ChatMessageItem
  theme: OverlayThemePreset
  compact: boolean
}) {
  const platform = CHAT_PLATFORM_META[message.platform]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      style={{
        backgroundColor: theme.surfaceBg,
        borderColor: theme.surfaceBorder,
        boxShadow: `0 0 46px -14px ${theme.glowRgba}, 0 22px 44px -16px rgba(0, 0, 0, 0.94)`,
      }}
      className={`pointer-events-none relative w-full overflow-hidden rounded-2xl border backdrop-blur-2xl ${
        compact
          ? 'max-w-[235px] p-2 sm:max-w-[330px] sm:p-3'
          : 'max-w-[310px] p-3 sm:max-w-md sm:p-4 lg:max-w-lg'
      }`}
    >
      <div
        aria-hidden="true"
        style={{
          backgroundImage: `linear-gradient(90deg, ${platform.color}, ${theme.accent})`,
        }}
        className="absolute inset-x-0 top-0 h-0.5 sm:h-1"
      />

      <div className="relative flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1">
          <span
            style={{
              backgroundColor: theme.badgeBg,
              color: theme.accent,
            }}
            className={`inline-flex items-center gap-1 rounded-full font-mono font-bold uppercase tracking-wider ${
              compact
                ? 'px-1.5 py-0.5 text-[7px] sm:text-[9px]'
                : 'px-2 py-0.5 text-[9px] sm:text-[10px]'
            }`}
          >
            <Pin
              className={
                compact ? 'h-2 w-2 sm:h-2.5 sm:w-2.5' : 'h-2.5 w-2.5 sm:h-3 sm:w-3'
              }
            />
            <span>PINNED CHAT</span>
          </span>

          <span
            style={{
              backgroundColor: platform.bg,
              borderColor: platform.border,
              color: platform.color,
            }}
            className={`inline-flex items-center rounded-md border font-mono font-bold uppercase ${
              compact
                ? 'px-1 py-0.5 text-[7px] sm:text-[9px]'
                : 'px-1.5 py-0.5 text-[9px] sm:text-[10px]'
            }`}
          >
            {platform.short}
          </span>
        </div>

        {message.badges.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            {message.badges.map((badge) => (
              <ChatRoleBadgePill
                key={badge}
                badge={badge}
                compact={compact}
              />
            ))}
          </div>
        )}
      </div>

      <div
        className={`relative flex items-baseline justify-between gap-2 ${
          compact ? 'mt-1.5' : 'mt-2 sm:mt-2.5'
        }`}
      >
        <span
          style={{ color: theme.textPrimary }}
          className={`truncate font-display font-bold tracking-tight ${
            compact ? 'text-[11px] sm:text-sm' : 'text-sm sm:text-base'
          }`}
        >
          {message.username}
        </span>

        {message.timestampLabel && (
          <span
            style={{ color: theme.textMuted }}
            className={`shrink-0 font-mono ${
              compact ? 'text-[8px]' : 'text-[10px]'
            }`}
          >
            {message.timestampLabel}
          </span>
        )}
      </div>

      <div
        style={{
          borderLeftColor: platform.color,
        }}
        className={`relative rounded-r-xl border border-white/[0.06] border-l-2 bg-white/[0.04] ${
          compact
            ? 'mt-1 px-2 py-1 sm:mt-1.5 sm:px-2.5 sm:py-1.5'
            : 'mt-1.5 px-2.5 py-1.5 sm:mt-2 sm:px-3 sm:py-2'
        }`}
      >
        <p
          style={{ color: theme.textPrimary }}
          className={`break-words leading-snug ${
            compact
              ? 'line-clamp-2 text-[9px] sm:text-xs'
              : 'line-clamp-3 text-xs sm:text-sm'
          }`}
        >
          “{message.message}”
        </p>
      </div>
    </motion.div>
  )
}

function LiveTriviaOverlayCard({
  trivia,
  nowMs,
  theme,
  compact,
}: {
  trivia: ActiveTriviaState
  nowMs: number
  theme: OverlayThemePreset
  compact: boolean
}) {
  const totalMs = Math.max(1000, trivia.expiresAt - trivia.launchedAt)
  const safeNow = Math.max(trivia.launchedAt, nowMs)
  const remainingMs = trivia.revealed
    ? 0
    : Math.max(0, Math.min(totalMs, trivia.expiresAt - safeNow))
  const remainingSeconds = Math.ceil(remainingMs / 1000)
  const progressPct = trivia.revealed
    ? 100
    : Math.max(0, Math.min(100, (remainingMs / totalMs) * 100))
  const isUrgent = !trivia.revealed && remainingSeconds > 0 && remainingSeconds <= 5

  return (
    <motion.div
      initial={{ opacity: 0, x: 18, scale: 0.94 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 14, scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      style={{
        backgroundColor: theme.surfaceBg,
        borderColor: trivia.revealed ? theme.accent : theme.surfaceBorder,
        boxShadow: `0 0 46px -14px ${theme.glowRgba}, 0 22px 44px -16px rgba(0, 0, 0, 0.92)`,
      }}
      className={`pointer-events-none absolute z-[15] overflow-hidden rounded-2xl border backdrop-blur-2xl ${
        compact
          ? 'top-12 right-2.5 w-[198px] max-w-[calc(100%-1.25rem)] p-1.5 sm:top-16 sm:right-4 sm:w-[270px] sm:p-2.5'
          : 'top-24 right-3.5 w-[260px] max-w-[calc(100%-1.75rem)] p-3 sm:top-28 sm:right-6 sm:w-[350px] sm:p-4 lg:top-32 lg:right-8 lg:w-[400px]'
      }`}
    >
      <div
        aria-hidden="true"
        style={{
          backgroundImage: `linear-gradient(90deg, ${theme.secondary}, ${theme.accent})`,
        }}
        className="absolute inset-x-0 top-0 h-0.5 sm:h-1"
      />

      <div className="relative flex items-center justify-between gap-1.5">
        <span
          style={{
            backgroundColor: theme.badgeBg,
            color: theme.accent,
          }}
          className={`inline-flex min-w-0 items-center gap-1 rounded-full font-mono font-bold uppercase tracking-wider ${
            compact
              ? 'px-1.5 py-0.5 text-[7px] sm:text-[9px]'
              : 'px-2 py-0.5 text-[9px] sm:text-[10px]'
          }`}
        >
          <HelpCircle
            className={`shrink-0 ${
              compact ? 'h-2 w-2 sm:h-2.5 sm:w-2.5' : 'h-3 w-3'
            }`}
          />
          <span className="truncate">{trivia.question.category}</span>
        </span>

        <span
          style={
            trivia.revealed
              ? {
                  backgroundColor: theme.accent,
                  color: theme.accentContrast,
                }
              : isUrgent
                ? {
                    backgroundColor: 'rgba(255, 59, 48, 0.18)',
                    borderColor: 'rgba(255, 59, 48, 0.5)',
                    color: '#FF3B30',
                  }
                : {
                    backgroundColor: 'rgba(255, 255, 255, 0.06)',
                    borderColor: theme.surfaceBorder,
                    color: theme.textPrimary,
                  }
          }
          className={`inline-flex shrink-0 items-center gap-1 rounded-md border font-mono font-bold tabular-nums ${
            trivia.revealed ? 'border-transparent' : ''
          } ${
            compact
              ? 'px-1.5 py-0.5 text-[8px] sm:text-[9px]'
              : 'px-2 py-0.5 text-[10px] sm:text-[11px]'
          }`}
        >
          {trivia.revealed ? 'REVEALED' : `${remainingSeconds}s`}
        </span>
      </div>

      {/* 15-Second Countdown Bar */}
      <div
        className={`w-full overflow-hidden rounded-full bg-white/10 ${
          compact ? 'mt-1 h-1 sm:mt-1.5' : 'mt-2 h-1.5'
        }`}
      >
        <div
          style={{
            width: `${progressPct}%`,
            backgroundImage: isUrgent
              ? 'linear-gradient(90deg, #FF3B30, #FF6B4A)'
              : trivia.revealed
                ? `linear-gradient(90deg, ${theme.accent}, ${theme.accent})`
                : `linear-gradient(90deg, ${theme.secondary}, ${theme.accent})`,
            boxShadow: `0 0 12px ${theme.glowRgba}`,
          }}
          className="h-full rounded-full transition-[width] duration-300 ease-linear"
        />
      </div>

      <p
        style={{ color: theme.textPrimary }}
        className={`relative font-display font-semibold leading-snug ${
          compact
            ? 'mt-1 line-clamp-2 text-[9px] sm:mt-1.5 sm:text-xs'
            : 'mt-2 line-clamp-3 text-xs sm:mt-2.5 sm:text-sm'
        }`}
      >
        {trivia.question.question}
      </p>

      <div
        className={`relative grid grid-cols-2 ${
          compact ? 'mt-1 gap-1 sm:mt-2 sm:gap-1.5' : 'mt-2.5 gap-1.5 sm:gap-2'
        }`}
      >
        {trivia.question.options.map((optionText, idx) => {
          const isWinner =
            trivia.revealed && idx === trivia.question.answerIndex
          const isDimmed =
            trivia.revealed && idx !== trivia.question.answerIndex
          const letter = TRIVIA_OPTION_LETTERS[idx] ?? 'A'

          return (
            <div
              key={`${trivia.question.id}-opt-${letter}`}
              style={{
                backgroundColor: isWinner
                  ? theme.badgeBg
                  : 'rgba(5, 5, 7, 0.78)',
                borderColor: isWinner ? theme.accent : 'rgba(255, 255, 255, 0.1)',
                boxShadow: isWinner ? `0 0 20px -4px ${theme.glowRgba}` : undefined,
              }}
              className={`flex min-w-0 items-center justify-between rounded-lg border transition-all ${
                isDimmed ? 'opacity-45' : 'opacity-100'
              } ${
                compact
                  ? 'gap-1 px-1 py-0.5 sm:gap-1.5 sm:px-2 sm:py-1'
                  : 'gap-1.5 px-2 py-1.5 sm:px-2.5 sm:py-1.5'
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-1.5">
                <span
                  style={
                    isWinner
                      ? {
                          backgroundColor: theme.accent,
                          color: theme.accentContrast,
                        }
                      : {
                          backgroundColor: 'rgba(255, 255, 255, 0.08)',
                          color: theme.textMuted,
                        }
                  }
                  className={`flex shrink-0 items-center justify-center rounded font-mono font-bold ${
                    compact
                      ? 'h-3.5 w-3.5 text-[7px] sm:h-4 sm:w-4 sm:text-[9px]'
                      : 'h-4 w-4 text-[9px] sm:h-5 sm:w-5 sm:text-[10px]'
                  }`}
                >
                  {letter}
                </span>

                <span
                  style={{
                    color: isWinner ? theme.accent : theme.textPrimary,
                  }}
                  className={`min-w-0 flex-1 truncate font-medium ${
                    compact
                      ? 'text-[8px] sm:text-[10px]'
                      : 'text-[10px] sm:text-xs'
                  }`}
                >
                  {optionText}
                </span>
              </div>

              {isWinner && (
                <span
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentContrast,
                  }}
                  className={`inline-flex shrink-0 items-center gap-0.5 rounded font-mono font-bold uppercase tracking-wider ${
                    compact
                      ? 'px-1 py-[1px] text-[6px] sm:text-[7.5px]'
                      : 'px-1.5 py-0.5 text-[8px] sm:text-[9px]'
                  }`}
                >
                  <Check
                    className={compact ? 'h-2 w-2' : 'h-2.5 w-2.5'}
                  />
                  <span>ANSWER</span>
                </span>
              )}
            </div>
          )
        })}
      </div>
    </motion.div>
  )
}

function FlashbangOverlay({ alertId }: { alertId: string }) {
  return (
    <motion.div
      key={`flashbang-${alertId}`}
      aria-hidden="true"
      initial={{ opacity: 0.96 }}
      animate={{ opacity: 0 }}
      transition={{ duration: 0.95, ease: 'easeOut' }}
      style={{
        background:
          'radial-gradient(circle at center, rgba(255,255,255,1) 0%, rgba(255,255,255,0.92) 48%, rgba(255,255,255,0.58) 100%)',
      }}
      className="pointer-events-none absolute inset-0 z-30"
    />
  )
}

export function OverlayCanvasStage({
  compact = false,
  transparentMode = false,
  enableAudioOnAlert = false,
}: OverlayCanvasStageProps) {
  const {
    isLive,
    elapsedSeconds,
    isPanicMode,
    overlayConfig,
    alertConfig,
    activeAlert,
    activeSoundboxEvent,
    pinnedChatMessage,
    obsChatBoxEnabled,
    chatMessages,
    counterState,
    triviaState,
  } = useStudio()

  const theme = OVERLAY_THEMES[overlayConfig.themeId] ?? OVERLAY_THEMES['obsidian-lime']
  const { activeScene, widgets } = overlayConfig

  const [socialIndex, setSocialIndex] = useState(0)
  const [nowMs, setNowMs] = useState<number>(() => Date.now())
  const lastPlayedAlertIdRef = useRef<string | null>(null)
  const lastPlayedSoundboxIdRef = useRef<string | null>(null)
  const soundboxVideoRef = useRef<HTMLVideoElement | null>(null)
  const shakeControls = useAnimationControls()
  const lastShakenAlertIdRef = useRef<string | null>(null)

  const handles = widgets.socialRotator.handles
  const handlesCount = handles.length

  // Social handle rotator interval (every 6 seconds)
  useEffect(() => {
    if (isPanicMode || !widgets.socialRotator.enabled || handlesCount <= 1) {
      return
    }
    const timer = window.setInterval(() => {
      setSocialIndex((prev) => (prev + 1) % handlesCount)
    }, 6000)
    return () => window.clearInterval(timer)
  }, [handlesCount, isPanicMode, widgets.socialRotator.enabled])

  const needsStartingTick =
    !isPanicMode &&
    activeScene === 'starting' &&
    overlayConfig.countdownRunning &&
    overlayConfig.countdownTargetAt !== null
  const needsTriviaTick = !isPanicMode && triviaState !== null && !triviaState.revealed

  // Countdown tick interval for Starting Soon (1s) and Chat Trivia (500ms)
  useEffect(() => {
    if (!needsStartingTick && !needsTriviaTick) {
      return
    }
    const intervalMs = needsTriviaTick ? 500 : 1000
    const immediateCatchup = window.setTimeout(() => {
      setNowMs(Date.now())
    }, 50)
    const timer = window.setInterval(() => {
      setNowMs(Date.now())
    }, intervalMs)
    return () => {
      window.clearTimeout(immediateCatchup)
      window.clearInterval(timer)
    }
  }, [needsStartingTick, needsTriviaTick])

  // Screen shake trigger (imperative controls prevent tree remounts)
  useEffect(() => {
    if (isPanicMode || !activeAlert || activeAlert.chaosFx !== 'shake') return
    if (lastShakenAlertIdRef.current === activeAlert.id) return
    lastShakenAlertIdRef.current = activeAlert.id

    void shakeControls.start({
      x: [0, -10, 10, -7, 7, -4, 4, -2, 0],
      y: [0, 5, -6, 4, -4, 2, -2, 0],
      rotate: [0, -0.7, 0.7, -0.4, 0.4, 0],
      transition: { duration: 0.52, ease: 'easeOut' },
    })
  }, [activeAlert, isPanicMode, shakeControls])

  // Optional OBS tab audio + TTS playback for incoming tip alerts
  useEffect(() => {
    if (isPanicMode || !activeAlert) return
    if (lastPlayedAlertIdRef.current === activeAlert.id) return
    lastPlayedAlertIdRef.current = activeAlert.id

    if (!enableAudioOnAlert) return

    playUpiTipChime(false)
    if (activeAlert.chaosFx) {
      playChaosSound(activeAlert.chaosFx, false)
    }
    if (activeAlert.ttsSpoken && activeAlert.message.trim()) {
      speakTipMessage(
        `${activeAlert.viewerName} tipped ${activeAlert.amountInr} rupees. ${activeAlert.message}`,
        false,
        {
          pitch: alertConfig.ttsPitch,
          rate: alertConfig.ttsRate,
        },
      )
    }
  }, [
    activeAlert,
    alertConfig.ttsPitch,
    alertConfig.ttsRate,
    enableAudioOnAlert,
    isPanicMode,
  ])

  // Optional OBS tab audio playback for incoming Step 3 Soundbox & Meme popups
  useEffect(() => {
    if (isPanicMode || !activeSoundboxEvent) return

    const { eventId, pad, masterVolume } = activeSoundboxEvent
    const effectiveVolume = Math.max(0, Math.min(1, pad.volume * masterVolume))

    if (
      pad.mediaType === 'video-file' &&
      soundboxVideoRef.current &&
      soundboxVideoRef.current.dataset.eventId === eventId
    ) {
      soundboxVideoRef.current.volume = effectiveVolume
      soundboxVideoRef.current.muted = !enableAudioOnAlert
      if (enableAudioOnAlert && soundboxVideoRef.current.paused) {
        void soundboxVideoRef.current.play().catch(() => undefined)
      }
    }

    if (lastPlayedSoundboxIdRef.current === eventId) return
    lastPlayedSoundboxIdRef.current = eventId

    if (!enableAudioOnAlert) return

    if (pad.mediaType !== 'video-file') {
      playSoundboxPadAudio(pad, masterVolume, false)
    }
  }, [activeSoundboxEvent, enableAudioOnAlert, isPanicMode])

  const safeSocialIndex = handlesCount > 0 ? socialIndex % handlesCount : 0

  // Starting countdown calculation using pure state timestamp `nowMs`
  const maxStartingSeconds = Math.max(1, overlayConfig.startingSoonMinutes) * 60
  const countdownSeconds =
    overlayConfig.countdownRunning && overlayConfig.countdownTargetAt !== null
      ? Math.min(
          maxStartingSeconds,
          Math.max(0, Math.ceil((overlayConfig.countdownTargetAt - nowMs) / 1000)),
        )
      : maxStartingSeconds

  const isGameplay = activeScene === 'gameplay'
  const rootBgClass = transparentMode
    ? 'bg-transparent'
    : !compact && isGameplay
      ? 'bg-[#06060A]/35'
      : 'bg-[#06060A]'

  const paddingClass = compact ? 'p-2.5 sm:p-4' : 'p-3.5 sm:p-6 lg:p-8'

  return (
    <motion.div
      animate={shakeControls}
      className={`relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none ${rootBgClass}`}
    >
      {/* Active Scenes & Live Widgets (completely hidden/paused when Panic Mode is engaged) */}
      {!isPanicMode && (
        <>
          {/* GAMEPLAY SCENE */}
          {activeScene === 'gameplay' && (
            <div
              className={`relative flex min-h-0 w-full flex-1 flex-col justify-between ${paddingClass}`}
            >
              {/* Simulated studio monitor capture reticle when not in transparent OBS alpha mode */}
              {!transparentMode && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                >
                  <div className="bg-dot-matrix absolute inset-0 opacity-45" />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `radial-gradient(ellipse at 50% 55%, ${theme.backdropTint} 0%, transparent 65%)`,
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center opacity-15">
                    <div className="h-24 w-24 rounded-full border border-dashed border-white/30 sm:h-40 sm:w-40" />
                    <div className="absolute h-px w-36 bg-gradient-to-r from-transparent via-white/35 to-transparent sm:w-64" />
                    <div className="absolute h-28 w-px bg-gradient-to-b from-transparent via-white/35 to-transparent sm:h-48" />
                  </div>
                </div>
              )}

              {/* Top HUD Row: Live Indicator + Counter Stack & Goal Bar */}
              <div className="relative z-10 flex items-start justify-between gap-2">
                <TopLeftHudStack
                  isLive={isLive}
                  elapsedSeconds={elapsedSeconds}
                  counterVisible={counterState.visibleOnObs}
                  counterLabel={counterState.label}
                  counterCount={counterState.count}
                  theme={theme}
                  compact={compact}
                />

                {widgets.goalBar.enabled && (
                  <GoalBarWidget
                    title={widgets.goalBar.title}
                    currentInr={widgets.goalBar.currentInr}
                    targetInr={widgets.goalBar.targetInr}
                    theme={theme}
                    compact={compact}
                  />
                )}
              </div>

              {/* Center Spacer */}
              <div className="min-h-0 flex-1" />

              {/* Bottom HUD Row: Now Playing + Social Rotator (Left) & Hype Meter (Right) */}
              <div className="relative z-10 flex items-end justify-between gap-2">
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 sm:gap-2.5">
                  {widgets.nowPlaying.enabled && (
                    <NowPlayingWidget
                      songTitle={widgets.nowPlaying.songTitle}
                      artist={widgets.nowPlaying.artist}
                      isPlaying={widgets.nowPlaying.isPlaying}
                      theme={theme}
                      compact={compact}
                    />
                  )}
                  {widgets.socialRotator.enabled && handlesCount > 0 && (
                    <SocialRotatorPill
                      handles={handles}
                      activeIndex={safeSocialIndex}
                      theme={theme}
                      compact={compact}
                    />
                  )}
                </div>

                {widgets.hypeMeter.enabled && (
                  <HypeMeterWidget
                    label={widgets.hypeMeter.label}
                    level={widgets.hypeMeter.level}
                    celebrations={widgets.hypeMeter.celebrations}
                    theme={theme}
                    compact={compact}
                  />
                )}
              </div>
            </div>
          )}

          {/* STARTING SOON SCENE */}
          {activeScene === 'starting' && (
            <div
              className={`relative flex min-h-0 w-full flex-1 flex-col justify-between overflow-hidden bg-[#06060A] ${paddingClass}`}
            >
              {/* Radial Pulse Backdrop */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <div className="bg-dot-matrix absolute inset-0 opacity-50" />
                <motion.div
                  animate={{
                    opacity: [0.45, 0.85, 0.45],
                    scale: [0.96, 1.05, 0.96],
                  }}
                  transition={{
                    duration: 4.5,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  style={{
                    background: `radial-gradient(circle at 50% 48%, ${theme.glowRgba} 0%, ${theme.backdropTint} 38%, transparent 72%)`,
                  }}
                  className="absolute inset-0"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.div
                    animate={{ scale: [0.92, 1.06, 0.92], opacity: [0.2, 0.45, 0.2] }}
                    transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                    style={{ borderColor: theme.surfaceBorder }}
                    className={`rounded-full border ${
                      compact ? 'h-40 w-40 sm:h-64 sm:w-64' : 'h-64 w-64 sm:h-96 sm:w-96'
                    }`}
                  />
                </div>
              </div>

              {/* Top Bar */}
              <div className="relative z-10 flex items-start justify-between gap-2">
                <TopLeftHudStack
                  isLive={isLive}
                  elapsedSeconds={elapsedSeconds}
                  counterVisible={counterState.visibleOnObs}
                  counterLabel={counterState.label}
                  counterCount={counterState.count}
                  theme={theme}
                  compact={compact}
                />
                <span
                  style={{
                    backgroundColor: theme.badgeBg,
                    color: theme.accent,
                    borderColor: theme.surfaceBorder,
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border font-mono font-semibold uppercase tracking-widest ${
                    compact
                      ? 'px-2 py-0.5 text-[8px] sm:px-2.5 sm:py-1 sm:text-[10px]'
                      : 'px-3 py-1 text-[10px] sm:text-xs'
                  }`}
                >
                  <Clock className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
                  <span>
                    {overlayConfig.countdownRunning ? 'Countdown Live' : 'Pre-Show'}
                  </span>
                </span>
              </div>

              {/* Center Display Headline & Countdown */}
              <div className="relative z-10 my-auto flex flex-col items-center justify-center px-2 text-center">
                <span
                  style={{ color: theme.textMuted }}
                  className={`font-mono uppercase tracking-[0.28em] ${
                    compact ? 'text-[8px] sm:text-[10px]' : 'text-[10px] sm:text-xs'
                  }`}
                >
                  ovrly • {theme.name}
                </span>

                <h2
                  style={{ color: theme.textPrimary }}
                  className={`mt-1 font-display font-bold uppercase tracking-tight ${
                    compact
                      ? 'text-lg sm:text-3xl'
                      : 'text-3xl sm:text-5xl lg:text-6xl'
                  }`}
                >
                  STARTING SOON
                </h2>

                <div
                  style={{
                    backgroundImage: `linear-gradient(90deg, transparent, ${theme.accent}, ${theme.secondary}, transparent)`,
                  }}
                  className={`mt-1.5 h-0.5 ${compact ? 'w-20 sm:w-32' : 'w-32 sm:w-48'}`}
                />

                <div
                  style={{
                    color: theme.accent,
                    textShadow: `0 0 36px ${theme.glowRgba}`,
                    borderColor: theme.surfaceBorder,
                    backgroundColor: theme.surfaceBg,
                  }}
                  className={`mt-2.5 rounded-2xl border font-mono font-bold tabular-nums backdrop-blur-xl sm:mt-4 ${
                    compact
                      ? 'px-4 py-1 text-2xl sm:px-6 sm:py-2 sm:text-4xl'
                      : 'px-6 py-2.5 text-5xl sm:px-10 sm:py-4 sm:text-7xl lg:text-8xl'
                  }`}
                >
                  {formatCountdownMMSS(countdownSeconds)}
                </div>
              </div>

              {/* Docked Bottom Widgets: Now Playing & Goal Bar */}
              <div className="relative z-10 flex flex-wrap items-end justify-between gap-2">
                <div className="min-w-0">
                  {widgets.nowPlaying.enabled && (
                    <NowPlayingWidget
                      songTitle={widgets.nowPlaying.songTitle}
                      artist={widgets.nowPlaying.artist}
                      isPlaying={widgets.nowPlaying.isPlaying}
                      theme={theme}
                      compact={compact}
                    />
                  )}
                </div>
                {widgets.goalBar.enabled && (
                  <GoalBarWidget
                    title={widgets.goalBar.title}
                    currentInr={widgets.goalBar.currentInr}
                    targetInr={widgets.goalBar.targetInr}
                    theme={theme}
                    compact={compact}
                  />
                )}
              </div>
            </div>
          )}

          {/* BE RIGHT BACK (BRB) SCENE */}
          {activeScene === 'brb' && (
            <div
              className={`relative flex min-h-0 w-full flex-1 flex-col justify-between overflow-hidden bg-[#06060A] ${paddingClass}`}
            >
              {/* Ambient Theme Backdrop */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <div className="bg-dot-matrix absolute inset-0 opacity-50" />
                <div
                  style={{
                    background: `radial-gradient(ellipse at 50% 50%, ${theme.backdropTint} 0%, transparent 70%)`,
                  }}
                  className="absolute inset-0"
                />
              </div>

              {/* Top Bar */}
              <div className="relative z-10 flex items-start justify-between gap-2">
                <TopLeftHudStack
                  isLive={isLive}
                  elapsedSeconds={elapsedSeconds}
                  counterVisible={counterState.visibleOnObs}
                  counterLabel={counterState.label}
                  counterCount={counterState.count}
                  theme={theme}
                  compact={compact}
                />
                <span
                  style={{
                    backgroundColor: theme.surfaceBg,
                    borderColor: theme.surfaceBorder,
                    color: theme.textMuted,
                  }}
                  className={`rounded-full border font-mono uppercase tracking-widest backdrop-blur-xl ${
                    compact
                      ? 'px-2 py-0.5 text-[8px] sm:text-[10px]'
                      : 'px-3 py-1 text-[10px] sm:text-xs'
                  }`}
                >
                  Intermission
                </span>
              </div>

              {/* Bouncing Retro Emblem Arena + Centered BRB Headline */}
              <div className="relative z-10 my-1 flex min-h-0 flex-1 items-center justify-center overflow-hidden">
                <motion.div
                  aria-hidden="true"
                  animate={{
                    left: ['3%', '97%'],
                    x: ['0%', '-100%'],
                    top: ['8%', '92%'],
                    y: ['0%', '-100%'],
                  }}
                  transition={{
                    left: {
                      duration: 7.4,
                      repeat: Infinity,
                      repeatType: 'reverse',
                      ease: 'linear',
                    },
                    x: {
                      duration: 7.4,
                      repeat: Infinity,
                      repeatType: 'reverse',
                      ease: 'linear',
                    },
                    top: {
                      duration: 4.9,
                      repeat: Infinity,
                      repeatType: 'reverse',
                      ease: 'linear',
                    },
                    y: {
                      duration: 4.9,
                      repeat: Infinity,
                      repeatType: 'reverse',
                      ease: 'linear',
                    },
                  }}
                  style={{
                    backgroundColor: theme.surfaceBg,
                    borderColor: theme.accent,
                    boxShadow: `0 0 24px -4px ${theme.glowRgba}`,
                  }}
                  className={`pointer-events-none absolute flex items-center gap-1.5 rounded-xl border backdrop-blur-md ${
                    compact
                      ? 'px-2.5 py-1 sm:px-3 sm:py-1.5'
                      : 'px-3.5 py-2 sm:px-4 sm:py-2.5'
                  }`}
                >
                  <span
                    style={{ color: theme.textPrimary }}
                    className={`font-display font-bold tracking-[-0.04em] ${
                      compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-lg'
                    }`}
                  >
                    ovrly
                  </span>
                  <span
                    style={{
                      backgroundColor: theme.accent,
                      boxShadow: `0 0 10px ${theme.accent}`,
                    }}
                    className={`inline-block rounded-full ${
                      compact ? 'h-1.5 w-1.5' : 'h-2 w-2'
                    }`}
                  />
                  <span
                    style={{
                      backgroundColor: theme.badgeBg,
                      color: theme.accent,
                    }}
                    className={`rounded px-1 py-0.5 font-mono font-bold ${
                      compact ? 'text-[7px] sm:text-[8px]' : 'text-[9px]'
                    }`}
                  >
                    BRB
                  </span>
                </motion.div>

                <div className="pointer-events-none relative z-10 text-center">
                  <h2
                    style={{
                      color: theme.textPrimary,
                      textShadow: `0 0 40px ${theme.glowRgba}`,
                    }}
                    className={`font-display font-bold uppercase tracking-tight ${
                      compact
                        ? 'text-xl sm:text-3xl'
                        : 'text-3xl sm:text-5xl lg:text-7xl'
                    }`}
                  >
                    BE RIGHT BACK
                  </h2>
                  <p
                    style={{ color: theme.accent }}
                    className={`mt-1 font-mono uppercase tracking-[0.24em] ${
                      compact ? 'text-[8px] sm:text-[10px]' : 'text-[10px] sm:text-xs'
                    }`}
                  >
                    Don’t go anywhere • Stream resumes shortly
                  </p>
                </div>
              </div>

              {/* Bottom Bar: Animated Ticker + Social Rotator */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                <div
                  style={{
                    backgroundColor: theme.surfaceBg,
                    borderColor: theme.surfaceBorder,
                  }}
                  className={`relative min-w-0 flex-1 overflow-hidden rounded-full border backdrop-blur-xl ${
                    compact ? 'px-3 py-1 sm:py-1.5' : 'px-4 py-2'
                  }`}
                >
                  <motion.div
                    animate={{ x: ['0%', '-50%'] }}
                    transition={{
                      duration: 16,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                    className="flex w-max items-center gap-8 whitespace-nowrap"
                  >
                    {[0, 1].map((copy) => (
                      <span
                        key={copy}
                        style={{ color: theme.textPrimary }}
                        className={`inline-flex items-center gap-2 font-mono ${
                          compact
                            ? 'text-[9px] sm:text-[11px]'
                            : 'text-[11px] sm:text-xs'
                        }`}
                      >
                        <span
                          style={{ backgroundColor: theme.accent }}
                          className="h-1.5 w-1.5 rounded-full"
                        />
                        <span>
                          {overlayConfig.brbTickerText ||
                            'Stepping away briefly — back in a moment!'}
                        </span>
                      </span>
                    ))}
                  </motion.div>
                </div>

                {widgets.socialRotator.enabled && handlesCount > 0 && (
                  <SocialRotatorPill
                    handles={handles}
                    activeIndex={safeSocialIndex}
                    theme={theme}
                    compact={compact}
                  />
                )}
              </div>
            </div>
          )}

          {/* STREAM ENDING SCENE */}
          {activeScene === 'ending' && (
            <div
              className={`relative flex min-h-0 w-full flex-1 flex-col justify-between overflow-hidden bg-[#06060A] ${paddingClass}`}
            >
              {/* Dual-tone Outro Glow */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <div className="bg-dot-matrix absolute inset-0 opacity-50" />
                <div
                  style={{
                    background: `radial-gradient(circle at 25% 25%, ${theme.backdropTint} 0%, transparent 55%), radial-gradient(circle at 75% 75%, ${theme.glowRgba} 0%, transparent 60%)`,
                    opacity: 0.45,
                  }}
                  className="absolute inset-0"
                />
              </div>

              {/* Top Row */}
              <div className="relative z-10 flex items-start justify-between gap-2">
                <TopLeftHudStack
                  isLive={isLive}
                  elapsedSeconds={elapsedSeconds}
                  counterVisible={counterState.visibleOnObs}
                  counterLabel={counterState.label}
                  counterCount={counterState.count}
                  theme={theme}
                  compact={compact}
                />
                <span
                  style={{
                    backgroundColor: theme.badgeBg,
                    color: theme.accent,
                    borderColor: theme.surfaceBorder,
                  }}
                  className={`rounded-full border font-mono font-semibold uppercase tracking-widest ${
                    compact
                      ? 'px-2 py-0.5 text-[8px] sm:text-[10px]'
                      : 'px-3 py-1 text-[10px] sm:text-xs'
                  }`}
                >
                  Outro Slate
                </span>
              </div>

              {/* Center Outro Content */}
              <div
                className={`relative z-10 my-auto flex flex-col items-center justify-center text-center ${
                  compact ? 'gap-2 sm:gap-3' : 'gap-4 sm:gap-6'
                }`}
              >
                <div className="max-w-2xl px-2">
                  <h2
                    style={{
                      color: theme.textPrimary,
                      textShadow: `0 0 36px ${theme.glowRgba}`,
                    }}
                    className={`font-display font-bold uppercase tracking-tight ${
                      compact
                        ? 'text-lg sm:text-3xl'
                        : 'text-3xl sm:text-5xl lg:text-6xl'
                    }`}
                  >
                    STREAM ENDING
                  </h2>
                  <p
                    style={{ color: theme.textMuted }}
                    className={`mx-auto mt-1 max-w-xl leading-relaxed ${
                      compact
                        ? 'line-clamp-2 text-[10px] sm:mt-1.5 sm:text-xs'
                        : 'mt-2 text-xs sm:text-base'
                    }`}
                  >
                    {overlayConfig.endingMessage ||
                      'Thanks for tuning in! See you next stream.'}
                  </p>
                </div>

                {/* Final Goal Bar Recap */}
                {widgets.goalBar.enabled && (
                  <GoalBarWidget
                    title={widgets.goalBar.title}
                    currentInr={widgets.goalBar.currentInr}
                    targetInr={widgets.goalBar.targetInr}
                    theme={theme}
                    compact={compact}
                    variant="card"
                  />
                )}

                {/* Enabled Social Rotator Cards */}
                {widgets.socialRotator.enabled && handlesCount > 0 && (
                  <div
                    className={`flex flex-wrap items-center justify-center ${
                      compact ? 'gap-1.5 sm:gap-2' : 'gap-2 sm:gap-3'
                    }`}
                  >
                    {handles.map((item, idx) => {
                      const isHighlighted = idx === safeSocialIndex
                      return (
                        <div
                          key={item.id}
                          style={{
                            backgroundColor: theme.surfaceBg,
                            borderColor: isHighlighted
                              ? theme.accent
                              : theme.surfaceBorder,
                            boxShadow: isHighlighted
                              ? `0 0 22px -6px ${theme.glowRgba}`
                              : undefined,
                          }}
                          className={`flex items-center rounded-xl border backdrop-blur-xl transition-all ${
                            compact
                              ? 'gap-1.5 px-2 py-1 sm:px-2.5 sm:py-1.5'
                              : 'gap-2.5 px-3.5 py-2.5 sm:px-4'
                          }`}
                        >
                          <span
                            style={{
                              backgroundColor: theme.badgeBg,
                              color: theme.accent,
                            }}
                            className={`flex shrink-0 items-center justify-center rounded-lg ${
                              compact ? 'h-4 w-4 sm:h-5 sm:w-5' : 'h-7 w-7'
                            }`}
                          >
                            <SocialPlatformIcon
                              platform={item.platform}
                              className={
                                compact ? 'h-2.5 w-2.5 sm:h-3 sm:w-3' : 'h-4 w-4'
                              }
                            />
                          </span>
                          <div className="text-left leading-tight">
                            <div
                              style={{ color: theme.textMuted }}
                              className={`font-mono uppercase tracking-wider ${
                                compact ? 'text-[7px] sm:text-[8px]' : 'text-[9px]'
                              }`}
                            >
                              {item.platform}
                            </div>
                            <div
                              style={{ color: theme.textPrimary }}
                              className={`font-mono font-semibold ${
                                compact
                                  ? 'text-[9px] sm:text-[11px]'
                                  : 'text-xs sm:text-sm'
                              }`}
                            >
                              {item.handle}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Subtle Bottom Tag */}
              <div className="relative z-10 flex items-center justify-center">
                <span
                  style={{ color: theme.textMuted }}
                  className={`font-mono uppercase tracking-[0.22em] ${
                    compact ? 'text-[8px]' : 'text-[10px]'
                  }`}
                >
                  Powered by ovrly • Zero-Cut Creator OS
                </span>
              </div>
            </div>
          )}

          {/* STEP 4 OBS LIVE LAYERS */}
          <AnimatePresence>
            {obsChatBoxEnabled && (
              <FloatingMultiChatBox
                key="obs-floating-chat"
                messages={chatMessages}
                theme={theme}
                compact={compact}
              />
            )}
          </AnimatePresence>

          <div
            className={`pointer-events-none absolute inset-x-0 z-[16] flex justify-center px-2.5 sm:px-6 ${
              compact
                ? 'bottom-12 sm:bottom-14'
                : activeScene === 'gameplay'
                  ? 'bottom-20 sm:bottom-20 lg:bottom-16'
                  : 'bottom-12 sm:bottom-16'
            }`}
          >
            <AnimatePresence mode="wait">
              {pinnedChatMessage && (
                <PinnedChatSpotlightCard
                  key={pinnedChatMessage.id}
                  message={pinnedChatMessage}
                  theme={theme}
                  compact={compact}
                />
              )}
            </AnimatePresence>
          </div>

          <AnimatePresence mode="wait">
            {triviaState && (
              <LiveTriviaOverlayCard
                key={`${triviaState.question.id}-${triviaState.launchedAt}`}
                trivia={triviaState}
                nowMs={nowMs}
                theme={theme}
                compact={compact}
              />
            )}
          </AnimatePresence>

          {/* LIVE ALERT & SCREEN CHAOS FX LAYER */}
          <AnimatePresence>
            {activeAlert?.chaosFx === 'confetti' && (
              <ConfettiBurstOverlay
                key={`confetti-${activeAlert.id}`}
                alertId={activeAlert.id}
                theme={theme}
              />
            )}
          </AnimatePresence>

          <AnimatePresence>
            {activeAlert?.chaosFx === 'glitch' && (
              <GlitchBurstOverlay
                key={`glitch-${activeAlert.id}`}
                alertId={activeAlert.id}
              />
            )}
          </AnimatePresence>

          <AnimatePresence>
            {activeAlert?.chaosFx === 'flashbang' && (
              <FlashbangOverlay
                key={`flashbang-${activeAlert.id}`}
                alertId={activeAlert.id}
              />
            )}
          </AnimatePresence>

          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-3 sm:p-6">
            <AnimatePresence mode="wait">
              {activeAlert && (
                <ActiveTipAlertCard
                  key={activeAlert.id}
                  alert={activeAlert}
                  theme={theme}
                  compact={compact}
                />
              )}
            </AnimatePresence>
          </div>

          {/* LIVE STEP 3 SOUNDBOX & MEME POPUP LAYER */}
          <AnimatePresence mode="wait">
            {activeSoundboxEvent && (
              <motion.div
                key={activeSoundboxEvent.eventId}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className={`pointer-events-none absolute inset-0 z-25 flex p-3 sm:p-6 ${getSoundboxPositionClass(
                  activeSoundboxEvent.pad.position,
                )}`}
              >
                <ActiveSoundboxPopup
                  event={activeSoundboxEvent}
                  compact={compact}
                  enableAudioOnAlert={enableAudioOnAlert}
                  videoRef={soundboxVideoRef}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}

      {/* PANIC SAFE MODE PRIVACY SHIELD */}
      <AnimatePresence>
        {isPanicMode && (
          <motion.div
            key="panic-privacy-shield"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className={`absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#050507]/95 text-center backdrop-blur-2xl ${paddingClass}`}
          >
            <div
              className={`flex items-center justify-center rounded-2xl border border-[#FF3B30]/55 bg-[#FF3B30]/15 text-[#FF3B30] shadow-[0_0_55px_rgba(255,59,48,0.35)] ${
                compact ? 'h-10 w-10 sm:h-14 sm:w-14' : 'h-16 w-16 sm:h-20 sm:w-20'
              }`}
            >
              <ShieldAlert
                className={`animate-pulse ${
                  compact ? 'h-5 w-5 sm:h-7 sm:w-7' : 'h-8 w-8 sm:h-10 sm:w-10'
                }`}
              />
            </div>

            <h2
              className={`mt-3 font-display font-bold tracking-tight text-[#F4F4F5] ${
                compact ? 'text-sm sm:text-xl' : 'mt-5 text-xl sm:text-3xl'
              }`}
            >
              Stream Paused • Technical Difficulties
            </h2>

            <p
              className={`mt-1.5 max-w-md font-mono text-[#8E8E98] ${
                compact ? 'text-[9px] sm:text-xs' : 'mt-2 text-xs sm:text-sm'
              }`}
            >
              Privacy Safe Mode engaged. All stream overlays and alerts are paused
              until resumed from Studio.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
