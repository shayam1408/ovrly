import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AtSign,
  Camera,
  Check,
  Clock,
  Coffee,
  Copy,
  Disc3,
  ExternalLink,
  Flag,
  Flame,
  IndianRupee,
  Monitor,
  MonitorPlay,
  MessageCircle,
  Palette,
  Pause,
  Play,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldAlert,
  Sparkles,
  Target,
  Trash2,
  Zap,
} from 'lucide-react'
import { OverlayCanvasStage } from '../components/overlay/OverlayCanvasStage'
import { useStudio } from '../context/useStudio'
import {
  OVERLAY_THEMES,
  OVERLAY_THEME_LIST,
  SCENE_PRESETS,
} from '../data/themes'
import type { OverlaySceneId, SocialPlatform } from '../types/studio'

const STARTING_PRESET_MINUTES = [3, 5, 10, 15] as const
const SOCIAL_PLATFORMS: SocialPlatform[] = ['YouTube', 'Instagram', 'Discord', 'X']

const SCENE_ICONS: Record<OverlaySceneId, typeof Monitor> = {
  gameplay: Monitor,
  starting: Clock,
  brb: Coffee,
  ending: Flag,
}

const PLATFORM_META: Record<
  SocialPlatform,
  { Icon: typeof MonitorPlay; placeholder: string; badgeClass: string }
> = {
  YouTube: {
    Icon: MonitorPlay,
    placeholder: '@ovrlygaming',
    badgeClass: 'border-[#FF3B30]/35 bg-[#FF3B30]/10 text-[#FF3B30]',
  },
  Instagram: {
    Icon: Camera,
    placeholder: '@ovrly.live',
    badgeClass: 'border-[#8B5CF6]/35 bg-[#8B5CF6]/10 text-[#8B5CF6]',
  },
  Discord: {
    Icon: MessageCircle,
    placeholder: 'discord.gg/ovrly',
    badgeClass: 'border-[#00F0FF]/35 bg-[#00F0FF]/10 text-[#00F0FF]',
  },
  X: {
    Icon: AtSign,
    placeholder: '@ovrly_in',
    badgeClass: 'border-white/20 bg-white/[0.06] text-[#F4F4F5]',
  },
}

const BRB_QUICK_PRESETS = [
  'Grabbing chai & stretching — back in just a couple of minutes!',
  'Quick audio & lobby reset — keep the chat hyped!',
  'Be right back! Drop a follow while we queue the next match.',
]

const ENDING_QUICK_PRESETS = [
  'GGs everyone! Catch the VOD & join the squad on Discord.',
  'Thanks for hanging out tonight! Next stream drops tomorrow at 8 PM IST.',
]

function formatMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

interface ClampedNumberInputProps {
  value: number
  min: number
  max?: number
  onCommit: (next: number) => void
  className?: string
  ariaLabel?: string
}

function ClampedNumberInput({
  value,
  min,
  max,
  onCommit,
  className,
  ariaLabel,
}: ClampedNumberInputProps) {
  const [draft, setDraft] = useState<string | null>(null)

  const clampValue = (raw: number): number => {
    const rounded = Math.round(raw)
    const lower = Math.max(min, rounded)
    return typeof max === 'number' ? Math.min(max, lower) : lower
  }

  return (
    <input
      type="number"
      min={min}
      max={max}
      aria-label={ariaLabel}
      value={draft ?? String(value)}
      onChange={(e) => {
        const raw = e.target.value
        setDraft(raw)
        if (raw.trim() === '') return
        const parsed = Number(raw)
        if (!Number.isNaN(parsed)) {
          onCommit(clampValue(parsed))
        }
      }}
      onBlur={() => {
        if (draft !== null) {
          const parsed = Number(draft)
          if (!Number.isNaN(parsed) && draft.trim() !== '') {
            onCommit(clampValue(parsed))
          }
          setDraft(null)
        }
      }}
      className={className}
    />
  )
}

interface WidgetSwitchProps {
  checked: boolean
  label: string
  onToggle: () => void
}

function WidgetSwitch({ checked, label, onToggle }: WidgetSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] ${
        checked
          ? 'border-[#CCFF00]/70 bg-[#CCFF00]'
          : 'border-white/15 bg-[#050507]'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full transition-transform ${
          checked
            ? 'translate-x-5.5 bg-[#050507]'
            : 'translate-x-1 bg-[#8E8E98]'
        }`}
      />
    </button>
  )
}

export function OverlayStudioPage() {
  const {
    overlayConfig,
    isPanicMode,
    shareableOverlayUrl,
    lastChannelSyncAt,
    updateOverlayConfig,
    startStartingCountdown,
    resetStartingCountdown,
    addGoalContribution,
    boostHypeMeter,
    submitTipAlert,
    pingOverlayChannel,
    pushToast,
  } = useStudio()

  const [copiedUrl, setCopiedUrl] = useState(false)
  const [newPlatform, setNewPlatform] = useState<SocialPlatform>('X')
  const [newHandle, setNewHandle] = useState('')
  const [nowMs, setNowMs] = useState<number>(() => Date.now())

  useEffect(() => {
    if (!overlayConfig.countdownRunning || !overlayConfig.countdownTargetAt) {
      return
    }
    const timer = window.setInterval(() => {
      setNowMs(Date.now())
    }, 500)
    return () => window.clearInterval(timer)
  }, [overlayConfig.countdownRunning, overlayConfig.countdownTargetAt])

  const activeTheme = OVERLAY_THEMES[overlayConfig.themeId]
  const activeSceneMeta =
    SCENE_PRESETS.find((scene) => scene.id === overlayConfig.activeScene) ??
    SCENE_PRESETS[0]

  const { goalBar, socialRotator, nowPlaying, hypeMeter } = overlayConfig.widgets

  const goalPercent = Math.min(
    100,
    Math.round((goalBar.currentInr / Math.max(1, goalBar.targetInr)) * 100),
  )

  const remainingCountdownSeconds =
    overlayConfig.countdownRunning && overlayConfig.countdownTargetAt
      ? Math.min(
          overlayConfig.startingSoonMinutes * 60,
          Math.max(0, Math.ceil((overlayConfig.countdownTargetAt - nowMs) / 1000)),
        )
      : overlayConfig.startingSoonMinutes * 60

  const syncTimeLabel = lastChannelSyncAt
    ? new Date(lastChannelSyncAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      })
    : 'Ready'

  const handleSelectScene = useCallback(
    (sceneId: OverlaySceneId) => {
      updateOverlayConfig({ activeScene: sceneId })
    },
    [updateOverlayConfig],
  )

  const handleStartingMinutesChange = useCallback(
    (nextMinutes: number) => {
      const clamped = Math.min(30, Math.max(1, Math.round(nextMinutes)))
      if (overlayConfig.countdownRunning) {
        setNowMs(Date.now())
        startStartingCountdown(clamped)
      } else {
        updateOverlayConfig({ startingSoonMinutes: clamped })
      }
    },
    [
      overlayConfig.countdownRunning,
      startStartingCountdown,
      updateOverlayConfig,
    ],
  )

  const handleStartCountdown = useCallback(() => {
    setNowMs(Date.now())
    startStartingCountdown(overlayConfig.startingSoonMinutes)
    pushToast(
      'Starting Soon timer running',
      `${overlayConfig.startingSoonMinutes}m live countdown synced to /overlay.`,
      'lime',
    )
  }, [overlayConfig.startingSoonMinutes, pushToast, startStartingCountdown])

  const handleResetCountdown = useCallback(() => {
    resetStartingCountdown(overlayConfig.startingSoonMinutes)
    pushToast(
      'Countdown reset',
      `Timer reset to ${formatMMSS(overlayConfig.startingSoonMinutes * 60)}.`,
      'neutral',
    )
  }, [overlayConfig.startingSoonMinutes, pushToast, resetStartingCountdown])

  const handleAddSocialHandle = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      const clean = newHandle.trim()
      if (!clean) {
        pushToast(
          'Enter a handle first',
          `Provide a ${newPlatform} username or invite link.`,
          'neutral',
        )
        return
      }
      const nextId = `soc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      updateOverlayConfig((prev) => ({
        ...prev,
        widgets: {
          ...prev.widgets,
          socialRotator: {
            ...prev.widgets.socialRotator,
            handles: [
              ...prev.widgets.socialRotator.handles,
              { id: nextId, platform: newPlatform, handle: clean },
            ],
          },
        },
      }))
      setNewHandle('')
      pushToast('Social handle added', `${newPlatform}: ${clean}`, 'lime')
    },
    [newHandle, newPlatform, pushToast, updateOverlayConfig],
  )

  const handleRemoveSocialHandle = useCallback(
    (id: string) => {
      updateOverlayConfig((prev) => ({
        ...prev,
        widgets: {
          ...prev.widgets,
          socialRotator: {
            ...prev.widgets.socialRotator,
            handles: prev.widgets.socialRotator.handles.filter(
              (item) => item.id !== id,
            ),
          },
        },
      }))
    },
    [updateOverlayConfig],
  )

  const handleCopyShareableUrl = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shareableOverlayUrl)
      setCopiedUrl(true)
      pushToast('OBS Overlay URL copied', shareableOverlayUrl, 'lime')
      window.setTimeout(() => setCopiedUrl(false), 2000)
    } catch {
      pushToast(
        'OBS Overlay URL',
        `Copy manually: ${shareableOverlayUrl}`,
        'neutral',
      )
    }
  }, [pushToast, shareableOverlayUrl])

  const handleTestTip = useCallback(() => {
    submitTipAlert({
      viewerName: 'Aarav_GG',
      amountInr: 100,
      message: 'Testing live Goal Bar & Hype Meter sync!',
      chaosFx: 'confetti',
      forceBypassQueue: true,
    })
  }, [submitTipAlert])

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
    >
      {/* Left Column: Scrollable Controls (7 cols on lg/xl, full width on mobile) */}
      <div className="min-w-0 space-y-6 lg:col-span-7">
        {/* 1. Scene Switcher (1-Click Live Sync) */}
        <section className="obsidian-card rounded-2xl p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-bold text-[#F4F4F5]">
                  Scene Switcher
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CCFF00]/35 bg-[#CCFF00]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#CCFF00]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#CCFF00]" />
                  1-Click Live Sync
                </span>
              </div>
              <p className="mt-1 text-xs text-[#8E8E98]">
                Switch your active OBS browser-source slate in real time.
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {SCENE_PRESETS.map((scene) => {
              const isSelected = overlayConfig.activeScene === scene.id
              const Icon = SCENE_ICONS[scene.id]
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => handleSelectScene(scene.id)}
                  aria-pressed={isSelected}
                  className={`group flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                    isSelected
                      ? 'border-[#CCFF00]/65 bg-[#CCFF00]/[0.08] shadow-[0_0_24px_-10px_rgba(204,255,0,0.45)]'
                      : 'border-white/[0.08] bg-[#050507] hover:border-white/20 hover:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        isSelected
                          ? 'border-[#CCFF00]/50 bg-[#CCFF00]/15 text-[#CCFF00]'
                          : 'border-white/10 bg-[#0C0C10] text-[#8E8E98] group-hover:text-[#F4F4F5]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                        isSelected
                          ? 'bg-[#CCFF00] text-[#050507]'
                          : 'border border-white/10 bg-[#0C0C10] text-[#8E8E98]'
                      }`}
                    >
                      {isSelected ? 'Live' : scene.shortLabel}
                    </span>
                  </div>

                  <p className="mt-3 font-display text-sm font-bold text-[#F4F4F5]">
                    {scene.label}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#8E8E98]">
                    {scene.description}
                  </p>
                </button>
              )
            })}
          </div>

          {/* Contextual Controls for Active Scene */}
          <AnimatePresence mode="wait">
            {overlayConfig.activeScene === 'starting' && (
              <motion.div
                key="scene-starting"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="mt-4 rounded-xl border border-[#CCFF00]/25 bg-[#050507] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#CCFF00]">
                      Starting Soon Countdown
                    </p>
                    <p className="mt-0.5 text-xs text-[#8E8E98]">
                      Set 1–30 minute duration and start or reset live timer.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0C0C10] px-3 py-1.5 font-mono">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        overlayConfig.countdownRunning
                          ? 'animate-pulse bg-[#CCFF00]'
                          : 'bg-white/25'
                      }`}
                    />
                    <span className="text-sm font-bold tabular-nums text-[#F4F4F5]">
                      {formatMMSS(remainingCountdownSeconds)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex flex-col gap-1">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                        Minutes (1–30)
                      </span>
                      <ClampedNumberInput
                        min={1}
                        max={30}
                        ariaLabel="Starting soon minutes"
                        value={overlayConfig.startingSoonMinutes}
                        onCommit={handleStartingMinutesChange}
                        className="w-24 rounded-lg border border-white/15 bg-[#0C0C10] px-3 py-2 font-mono text-sm text-[#F4F4F5] focus:border-[#CCFF00] focus:outline-none"
                      />
                    </label>

                    <div className="flex flex-wrap items-center gap-1.5 pt-4">
                      {STARTING_PRESET_MINUTES.map((mins) => {
                        const activePreset =
                          overlayConfig.startingSoonMinutes === mins
                        return (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => handleStartingMinutesChange(mins)}
                            className={`rounded-lg border px-2.5 py-2 font-mono text-xs font-semibold transition-colors ${
                              activePreset
                                ? 'border-[#CCFF00]/60 bg-[#CCFF00]/15 text-[#CCFF00]'
                                : 'border-white/10 bg-[#0C0C10] text-[#8E8E98] hover:border-white/20 hover:text-[#F4F4F5]'
                            }`}
                          >
                            {mins}m
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleStartCountdown}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#CCFF00] px-3.5 py-2 font-mono text-xs font-bold text-[#050507] transition-colors hover:bg-[#d8ff33]"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>
                        {overlayConfig.countdownRunning
                          ? 'Restart Timer'
                          : 'Start Timer'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetCountdown}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0C0C10] px-3 py-2 font-mono text-xs font-medium text-[#F4F4F5] transition-colors hover:border-white/30"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {overlayConfig.activeScene === 'brb' && (
              <motion.div
                key="scene-brb"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="mt-4 rounded-xl border border-[#CCFF00]/25 bg-[#050507] p-4"
              >
                <label className="block">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#CCFF00]">
                    BRB Ticker Message
                  </span>
                  <input
                    type="text"
                    value={overlayConfig.brbTickerText}
                    onChange={(e) =>
                      updateOverlayConfig({ brbTickerText: e.target.value })
                    }
                    placeholder="Grabbing chai & stretching — back in a few minutes!"
                    className="mt-2 w-full min-w-0 rounded-lg border border-white/15 bg-[#0C0C10] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-[#8E8E98]/60 focus:border-[#CCFF00] focus:outline-none"
                  />
                </label>

                <div className="mt-2.5 flex min-w-0 flex-wrap gap-1.5">
                  {BRB_QUICK_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateOverlayConfig({ brbTickerText: preset })}
                      className="max-w-full truncate rounded-md border border-white/10 bg-[#0C0C10] px-2.5 py-1 text-left font-mono text-[10px] text-[#8E8E98] transition-colors hover:border-[#CCFF00]/40 hover:text-[#F4F4F5]"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {overlayConfig.activeScene === 'ending' && (
              <motion.div
                key="scene-ending"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="mt-4 rounded-xl border border-[#CCFF00]/25 bg-[#050507] p-4"
              >
                <label className="block">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#CCFF00]">
                    Outro Message
                  </span>
                  <input
                    type="text"
                    value={overlayConfig.endingMessage}
                    onChange={(e) =>
                      updateOverlayConfig({ endingMessage: e.target.value })
                    }
                    placeholder="GGs everyone! Catch the VOD & join the squad on Discord."
                    className="mt-2 w-full min-w-0 rounded-lg border border-white/15 bg-[#0C0C10] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-[#8E8E98]/60 focus:border-[#CCFF00] focus:outline-none"
                  />
                </label>

                <div className="mt-2.5 flex min-w-0 flex-wrap gap-1.5">
                  {ENDING_QUICK_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateOverlayConfig({ endingMessage: preset })}
                      className="max-w-full truncate rounded-md border border-white/10 bg-[#0C0C10] px-2.5 py-1 text-left font-mono text-[10px] text-[#8E8E98] transition-colors hover:border-[#CCFF00]/40 hover:text-[#F4F4F5]"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* 2. Theme / Mood Switcher */}
        <section className="obsidian-card rounded-2xl p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-[#CCFF00]" />
                <h2 className="font-display text-lg font-bold text-[#F4F4F5]">
                  Theme &amp; Mood Switcher
                </h2>
              </div>
              <p className="mt-1 text-xs text-[#8E8E98]">
                Instantly updates widget colors, borders, and glow across Studio &amp;
                /overlay.
              </p>
            </div>

            <span
              className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold"
              style={{
                borderColor: activeTheme.surfaceBorder,
                backgroundColor: activeTheme.badgeBg,
                color: activeTheme.accent,
              }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: activeTheme.accent }}
              />
              <span>{activeTheme.name}</span>
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {OVERLAY_THEME_LIST.map((theme) => {
              const isSelected = overlayConfig.themeId === theme.id
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => updateOverlayConfig({ themeId: theme.id })}
                  aria-pressed={isSelected}
                  className="flex flex-col items-start rounded-xl border p-3.5 text-left transition-all"
                  style={{
                    backgroundColor: isSelected ? theme.surfaceBg : '#050507',
                    borderColor: isSelected
                      ? theme.accent
                      : 'rgba(255, 255, 255, 0.08)',
                    boxShadow: isSelected
                      ? `0 0 28px -12px ${theme.glowRgba}`
                      : undefined,
                  }}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    {/* Color Swatches */}
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-5 w-5 rounded-md border border-white/15"
                        style={{ backgroundColor: theme.accent }}
                        title={`Primary ${theme.accent}`}
                      />
                      <span
                        className="h-5 w-5 rounded-md border border-white/15"
                        style={{ backgroundColor: theme.secondary }}
                        title={`Secondary ${theme.secondary}`}
                      />
                      <span
                        className="h-5 w-5 rounded-md border"
                        style={{
                          backgroundColor: theme.surfaceBg,
                          borderColor: theme.surfaceBorder,
                        }}
                        title="Surface glass"
                      />
                    </div>

                    {isSelected && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider"
                        style={{
                          backgroundColor: theme.accent,
                          color: theme.accentContrast,
                        }}
                      >
                        <Check className="h-3 w-3 stroke-[2.75]" />
                        Active
                      </span>
                    )}
                  </div>

                  <p className="mt-3 font-display text-sm font-bold text-[#F4F4F5]">
                    {theme.name}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#8E8E98]">
                    {theme.tagline}
                  </p>
                </button>
              )
            })}
          </div>
        </section>

        {/* 3. Modular Widget Toggles & Live Editors */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F4F4F5]">
                Widget Toggles &amp; Live Editors
              </h2>
              <p className="text-xs text-[#8E8E98]">
                Every change streams straight to your OBS layer in memory.
              </p>
            </div>
            <span className="font-mono text-[11px] text-[#8E8E98]">
              4 Modular Widgets
            </span>
          </div>

          {/* 3A. Goal Bar */}
          <div className="obsidian-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#CCFF00]/30 bg-[#CCFF00]/10 text-[#CCFF00]">
                  <Target className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-[#F4F4F5]">
                      Goal Bar
                    </h3>
                    <span className="rounded-full border border-white/10 bg-[#050507] px-2 py-0.5 font-mono text-[10px] text-[#CCFF00]">
                      {goalPercent}% Funded
                    </span>
                  </div>
                  <p className="truncate text-xs text-[#8E8E98]">
                    Live UPI tip target progress bar
                  </p>
                </div>
              </div>

              <WidgetSwitch
                checked={goalBar.enabled}
                label="Toggle Goal Bar widget"
                onToggle={() =>
                  updateOverlayConfig((prev) => ({
                    ...prev,
                    widgets: {
                      ...prev.widgets,
                      goalBar: {
                        ...prev.widgets.goalBar,
                        enabled: !prev.widgets.goalBar.enabled,
                      },
                    },
                  }))
                }
              />
            </div>

            <div className="mt-4 space-y-3 border-t border-white/[0.06] pt-4">
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                  Goal Title
                </span>
                <input
                  type="text"
                  value={goalBar.title}
                  onChange={(e) =>
                    updateOverlayConfig((prev) => ({
                      ...prev,
                      widgets: {
                        ...prev.widgets,
                        goalBar: {
                          ...prev.widgets.goalBar,
                          title: e.target.value,
                        },
                      },
                    }))
                  }
                  placeholder="Mic Goal Fund"
                  className="mt-1.5 w-full min-w-0 rounded-lg border border-white/15 bg-[#050507] px-3 py-2 text-sm text-[#F4F4F5] focus:border-[#CCFF00] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                    Current (₹)
                  </span>
                  <ClampedNumberInput
                    min={0}
                    ariaLabel="Goal current amount in INR"
                    value={goalBar.currentInr}
                    onCommit={(val) =>
                      updateOverlayConfig((prev) => ({
                        ...prev,
                        widgets: {
                          ...prev.widgets,
                          goalBar: {
                            ...prev.widgets.goalBar,
                            currentInr: val,
                          },
                        },
                      }))
                    }
                    className="mt-1.5 w-full min-w-0 rounded-lg border border-white/15 bg-[#050507] px-3 py-2 font-mono text-sm text-[#F4F4F5] focus:border-[#CCFF00] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                    Target (₹)
                  </span>
                  <ClampedNumberInput
                    min={1}
                    ariaLabel="Goal target amount in INR"
                    value={goalBar.targetInr}
                    onCommit={(val) =>
                      updateOverlayConfig((prev) => ({
                        ...prev,
                        widgets: {
                          ...prev.widgets,
                          goalBar: {
                            ...prev.widgets.goalBar,
                            targetInr: val,
                          },
                        },
                      }))
                    }
                    className="mt-1.5 w-full min-w-0 rounded-lg border border-white/15 bg-[#050507] px-3 py-2 font-mono text-sm text-[#F4F4F5] focus:border-[#CCFF00] focus:outline-none"
                  />
                </label>
              </div>

              <div className="space-y-2 rounded-xl border border-white/[0.06] bg-[#050507] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span className="truncate text-[#8E8E98]">
                    {goalBar.title || 'Untitled Goal'}
                  </span>
                  <span className="font-semibold text-[#F4F4F5]">
                    ₹{goalBar.currentInr.toLocaleString('en-IN')} / ₹
                    {goalBar.targetInr.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <motion.div
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: activeTheme.accent,
                      boxShadow: `0 0 12px ${activeTheme.glowRgba}`,
                    }}
                    initial={false}
                    animate={{ width: `${goalPercent}%` }}
                    transition={{ type: 'spring', stiffness: 160, damping: 22 }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="font-mono text-[10px] text-[#8E8E98]">
                    Quick test contributions:
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => addGoalContribution(100)}
                      className="rounded-lg border border-[#CCFF00]/40 bg-[#CCFF00]/10 px-2.5 py-1 font-mono text-xs font-semibold text-[#CCFF00] transition-colors hover:bg-[#CCFF00] hover:text-[#050507]"
                    >
                      +₹100
                    </button>
                    <button
                      type="button"
                      onClick={() => addGoalContribution(500)}
                      className="rounded-lg border border-[#CCFF00]/40 bg-[#CCFF00]/10 px-2.5 py-1 font-mono text-xs font-semibold text-[#CCFF00] transition-colors hover:bg-[#CCFF00] hover:text-[#050507]"
                    >
                      +₹500
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3B. Social Handle Rotator */}
          <div className="obsidian-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/15 text-[#8B5CF6]">
                  <Share2 className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-[#F4F4F5]">
                      Social Handle Rotator
                    </h3>
                    <span className="rounded-full border border-white/10 bg-[#050507] px-2 py-0.5 font-mono text-[10px] text-[#8E8E98]">
                      6s auto-cycle
                    </span>
                  </div>
                  <p className="truncate text-xs text-[#8E8E98]">
                    Cycles {socialRotator.handles.length} handle
                    {socialRotator.handles.length === 1 ? '' : 's'} on overlay
                  </p>
                </div>
              </div>

              <WidgetSwitch
                checked={socialRotator.enabled}
                label="Toggle Social Handle Rotator widget"
                onToggle={() =>
                  updateOverlayConfig((prev) => ({
                    ...prev,
                    widgets: {
                      ...prev.widgets,
                      socialRotator: {
                        ...prev.widgets.socialRotator,
                        enabled: !prev.widgets.socialRotator.enabled,
                      },
                    },
                  }))
                }
              />
            </div>

            <div className="mt-4 space-y-3 border-t border-white/[0.06] pt-4">
              {socialRotator.handles.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 bg-[#050507] p-3 text-center font-mono text-xs text-[#8E8E98]">
                  No social handles configured. Add one below to rotate every 6s.
                </div>
              ) : (
                <ul className="space-y-2">
                  {socialRotator.handles.map((item) => {
                    const meta = PLATFORM_META[item.platform]
                    const PlatformIcon = meta.Icon
                    return (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#050507] px-3 py-2"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${meta.badgeClass}`}
                          >
                            <PlatformIcon className="h-3 w-3" />
                            <span>{item.platform}</span>
                          </span>
                          <span className="truncate font-mono text-xs text-[#F4F4F5]">
                            {item.handle}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveSocialHandle(item.id)}
                          className="shrink-0 rounded-lg p-1.5 text-[#8E8E98] transition-colors hover:bg-[#FF3B30]/15 hover:text-[#FF3B30]"
                          aria-label={`Remove ${item.platform} handle ${item.handle}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}

              <form
                onSubmit={handleAddSocialHandle}
                className="flex flex-col gap-2 pt-1 sm:flex-row"
              >
                <select
                  aria-label="Social platform"
                  value={newPlatform}
                  onChange={(e) =>
                    setNewPlatform(e.target.value as SocialPlatform)
                  }
                  className="rounded-lg border border-white/15 bg-[#050507] px-3 py-2 font-mono text-xs text-[#F4F4F5] focus:border-[#CCFF00] focus:outline-none sm:w-36"
                >
                  {SOCIAL_PLATFORMS.map((platform) => (
                    <option key={platform} value={platform}>
                      {platform}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={newHandle}
                  onChange={(e) => setNewHandle(e.target.value)}
                  placeholder={PLATFORM_META[newPlatform].placeholder}
                  className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#050507] px-3 py-2 font-mono text-xs text-[#F4F4F5] placeholder:text-[#8E8E98]/60 focus:border-[#CCFF00] focus:outline-none"
                />

                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#CCFF00] px-3.5 py-2 font-mono text-xs font-bold text-[#050507] transition-colors hover:bg-[#d8ff33]"
                >
                  <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>Add Handle</span>
                </button>
              </form>
            </div>
          </div>

          {/* 3C. Now Playing Bar */}
          <div className="obsidian-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#050507] text-[#CCFF00]">
                  <Disc3
                    className={`h-4 w-4 ${
                      nowPlaying.isPlaying && nowPlaying.enabled
                        ? 'animate-spin'
                        : ''
                    }`}
                    style={{ animationDuration: '4s' }}
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-[#F4F4F5]">
                      Now Playing Bar
                    </h3>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${
                        nowPlaying.isPlaying
                          ? 'border-[#CCFF00]/35 bg-[#CCFF00]/10 text-[#CCFF00]'
                          : 'border-white/10 bg-[#050507] text-[#8E8E98]'
                      }`}
                    >
                      {nowPlaying.isPlaying ? 'Animating' : 'Paused'}
                    </span>
                  </div>
                  <p className="truncate text-xs text-[#8E8E98]">
                    Floating vinyl music pill for chill &amp; grind streams
                  </p>
                </div>
              </div>

              <WidgetSwitch
                checked={nowPlaying.enabled}
                label="Toggle Now Playing widget"
                onToggle={() =>
                  updateOverlayConfig((prev) => ({
                    ...prev,
                    widgets: {
                      ...prev.widgets,
                      nowPlaying: {
                        ...prev.widgets.nowPlaying,
                        enabled: !prev.widgets.nowPlaying.enabled,
                      },
                    },
                  }))
                }
              />
            </div>

            <div className="mt-4 space-y-3 border-t border-white/[0.06] pt-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                    Song Title
                  </span>
                  <input
                    type="text"
                    value={nowPlaying.songTitle}
                    onChange={(e) =>
                      updateOverlayConfig((prev) => ({
                        ...prev,
                        widgets: {
                          ...prev.widgets,
                          nowPlaying: {
                            ...prev.widgets.nowPlaying,
                            songTitle: e.target.value,
                          },
                        },
                      }))
                    }
                    placeholder="Obsidian Drift"
                    className="mt-1.5 w-full min-w-0 rounded-lg border border-white/15 bg-[#050507] px-3 py-2 text-sm text-[#F4F4F5] focus:border-[#CCFF00] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                    Artist
                  </span>
                  <input
                    type="text"
                    value={nowPlaying.artist}
                    onChange={(e) =>
                      updateOverlayConfig((prev) => ({
                        ...prev,
                        widgets: {
                          ...prev.widgets,
                          nowPlaying: {
                            ...prev.widgets.nowPlaying,
                            artist: e.target.value,
                          },
                        },
                      }))
                    }
                    placeholder="Kaito Synthwave"
                    className="mt-1.5 w-full min-w-0 rounded-lg border border-white/15 bg-[#050507] px-3 py-2 text-sm text-[#F4F4F5] focus:border-[#CCFF00] focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#050507] px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-5 items-end gap-0.5" aria-hidden="true">
                    {[12, 18, 10, 16].map((barH, idx) => (
                      <span
                        key={idx}
                        className={`w-1 rounded-full transition-all ${
                          nowPlaying.isPlaying
                            ? 'animate-pulse bg-[#CCFF00]'
                            : 'bg-white/20'
                        }`}
                        style={{
                          height: nowPlaying.isPlaying ? `${barH}px` : '5px',
                          animationDelay: `${idx * 120}ms`,
                        }}
                      />
                    ))}
                  </div>
                  <span className="truncate font-mono text-xs text-[#F4F4F5]">
                    {nowPlaying.songTitle || 'No track'} —{' '}
                    <span className="text-[#8E8E98]">
                      {nowPlaying.artist || 'Unknown Artist'}
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    updateOverlayConfig((prev) => ({
                      ...prev,
                      widgets: {
                        ...prev.widgets,
                        nowPlaying: {
                          ...prev.widgets.nowPlaying,
                          isPlaying: !prev.widgets.nowPlaying.isPlaying,
                        },
                      },
                    }))
                  }
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                    nowPlaying.isPlaying
                      ? 'border-[#CCFF00]/45 bg-[#CCFF00]/15 text-[#CCFF00]'
                      : 'border-white/15 bg-[#0C0C10] text-[#F4F4F5] hover:border-white/30'
                  }`}
                >
                  {nowPlaying.isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause Anim</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Play Anim</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* 3D. Hype Meter */}
          <div className="obsidian-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#FF3B30]/35 bg-[#FF3B30]/15 text-[#FF3B30]">
                  <Flame className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-[#F4F4F5]">
                      Hype Meter
                    </h3>
                    <span className="rounded-full border border-white/10 bg-[#050507] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#F4F4F5]">
                      {hypeMeter.level}%
                    </span>
                    {hypeMeter.celebrations > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#CCFF00]/35 bg-[#CCFF00]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#CCFF00]">
                        <Sparkles className="h-2.5 w-2.5" />
                        {hypeMeter.celebrations}× Max
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-[#8E8E98]">
                    Surges with every tip &amp; triggers burst at 100%
                  </p>
                </div>
              </div>

              <WidgetSwitch
                checked={hypeMeter.enabled}
                label="Toggle Hype Meter widget"
                onToggle={() =>
                  updateOverlayConfig((prev) => ({
                    ...prev,
                    widgets: {
                      ...prev.widgets,
                      hypeMeter: {
                        ...prev.widgets.hypeMeter,
                        enabled: !prev.widgets.hypeMeter.enabled,
                      },
                    },
                  }))
                }
              />
            </div>

            <div className="mt-4 space-y-3 border-t border-white/[0.06] pt-4">
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                  Custom Label
                </span>
                <input
                  type="text"
                  value={hypeMeter.label}
                  onChange={(e) =>
                    updateOverlayConfig((prev) => ({
                      ...prev,
                      widgets: {
                        ...prev.widgets,
                        hypeMeter: {
                          ...prev.widgets.hypeMeter,
                          label: e.target.value,
                        },
                      },
                    }))
                  }
                  placeholder="Hype Meter"
                  className="mt-1.5 w-full min-w-0 rounded-lg border border-white/15 bg-[#050507] px-3 py-2 text-sm text-[#F4F4F5] focus:border-[#CCFF00] focus:outline-none"
                />
              </label>

              <div className="space-y-2.5 rounded-xl border border-white/[0.06] bg-[#050507] p-3">
                <div className="flex items-center justify-between gap-2 font-mono text-xs">
                  <span className="truncate text-[#8E8E98]">
                    {hypeMeter.label || 'Hype Meter'}
                  </span>
                  <span
                    className="font-bold tabular-nums"
                    style={{
                      color:
                        hypeMeter.level >= 90 ? '#FF3B30' : activeTheme.accent,
                    }}
                  >
                    {hypeMeter.level}%
                  </span>
                </div>

                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <motion.div
                    className="h-full rounded-full"
                    style={{
                      background: `linear-gradient(90deg, ${activeTheme.secondary}, ${activeTheme.accent})`,
                      boxShadow: `0 0 14px ${activeTheme.glowRgba}`,
                    }}
                    initial={false}
                    animate={{ width: `${hypeMeter.level}%` }}
                    transition={{ type: 'spring', stiffness: 170, damping: 20 }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => boostHypeMeter(15)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0C0C10] px-3 py-1.5 font-mono text-xs font-semibold text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/50 hover:text-[#CCFF00]"
                  >
                    <Zap className="h-3.5 w-3.5 text-[#CCFF00]" />
                    <span>+15% Hype</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => boostHypeMeter(100)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF3B30]/45 bg-[#FF3B30]/15 px-3 py-1.5 font-mono text-xs font-semibold text-[#FF3B30] transition-colors hover:bg-[#FF3B30] hover:text-white"
                  >
                    <Flame className="h-3.5 w-3.5" />
                    <span>Trigger 100%</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Right Column: Sticky Live 16:9 Interactive Preview Stage (5 cols on lg/xl) */}
      <aside className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:col-span-5">
        <div className="obsidian-card overflow-hidden rounded-2xl p-3 sm:p-4">
          {/* Obsidian Browser-Source Frame Top Chrome */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#050507] px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#CCFF00]/80" />
              </div>
              <span className="truncate font-mono text-[11px] text-[#8E8E98]">
                obs://ovrly/overlay
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CCFF00]/35 bg-[#CCFF00]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#CCFF00]">
                <Radio className="h-3 w-3 animate-pulse" />
                <span>Sync: {syncTimeLabel}</span>
              </span>
              <button
                type="button"
                onClick={pingOverlayChannel}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-white/10 bg-[#0C0C10] text-[#8E8E98] transition-colors hover:border-[#CCFF00]/45 hover:text-[#CCFF00]"
                title="Ping BroadcastChannel"
                aria-label="Ping BroadcastChannel"
              >
                <RefreshCw className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* 16:9 Interactive Stage */}
          <div className="relative flex min-h-[215px] aspect-video w-full flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#050507] sm:min-h-0">
            <OverlayCanvasStage
              compact
              transparentMode={false}
              enableAudioOnAlert={false}
            />
          </div>

          {/* Stage Telemetry Strip */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-white/10 bg-[#050507] px-2 py-0.5 text-[#F4F4F5]">
                Scene: {activeSceneMeta.shortLabel}
              </span>
              <span
                className="rounded-md border px-2 py-0.5"
                style={{
                  borderColor: activeTheme.surfaceBorder,
                  backgroundColor: activeTheme.badgeBg,
                  color: activeTheme.accent,
                }}
              >
                {activeTheme.name}
              </span>
            </div>

            {isPanicMode && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#FF3B30]/45 bg-[#FF3B30]/15 px-2 py-0.5 text-[#FF3B30]">
                <ShieldAlert className="h-3 w-3" />
                <span>Panic Shield</span>
              </span>
            )}
          </div>

          {/* Shareable Query URL Preview */}
          <div className="mt-3 rounded-xl border border-white/[0.07] bg-[#050507] px-3 py-2">
            <span className="block font-mono text-[9px] uppercase tracking-wider text-[#8E8E98]">
              Shareable Browser Source URL
            </span>
            <p className="mt-0.5 truncate font-mono text-[11px] text-[#F4F4F5]">
              {shareableOverlayUrl}
            </p>
          </div>

          {/* Action Bar Below Preview */}
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleCopyShareableUrl}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#CCFF00] px-3 py-2.5 font-mono text-xs font-bold text-[#050507] shadow-[0_0_24px_-8px_rgba(204,255,0,0.65)] transition-colors hover:bg-[#d8ff33] sm:col-span-2"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>Copied OBS URL</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy OBS URL</span>
                </>
              )}
            </button>

            <a
              href="/overlay"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#050507] px-3 py-2.5 font-mono text-xs font-semibold text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/50 hover:text-[#CCFF00]"
            >
              <span>Open /overlay</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={handleTestTip}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-3 py-2.5 font-mono text-xs font-semibold text-[#F4F4F5] transition-colors hover:border-[#8B5CF6] hover:bg-[#8B5CF6]/25"
            >
              <IndianRupee className="h-3.5 w-3.5 text-[#CCFF00]" />
              <span>Test ₹100 Tip</span>
            </button>
          </div>
        </div>

        <p className="px-1 font-mono text-[11px] leading-relaxed text-[#8E8E98]">
          In-memory live bus: edits sync instantly via{' '}
          <code className="rounded bg-white/[0.06] px-1 py-0.5 text-[#F4F4F5]">
            BroadcastChannel(&apos;ovrly-studio-bus&apos;)
          </code>{' '}
          to open <span className="text-[#F4F4F5]">/overlay</span> tabs without
          writing widget state to localStorage.
        </p>
      </aside>
    </motion.div>
  )
}
