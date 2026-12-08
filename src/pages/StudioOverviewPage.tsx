import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowUpRight,
  Check,
  CheckSquare,
  Copy,
  IndianRupee,
  Layers,
  MessageSquare,
  Radio,
  RotateCcw,
  Scissors,
  Sparkles,
  Square,
  Volume2,
  Wrench,
} from 'lucide-react'
import {
  CORE_MODULES,
  READINESS_CHECKLIST,
  type CoreModuleId,
} from '../data/modules'
import { useStudio } from '../context/useStudio'
import type { ClipTag } from '../types/studio'

const MODULE_ICONS: Record<CoreModuleId, typeof Layers> = {
  overlays: Layers,
  alerts: IndianRupee,
  soundbox: Volume2,
  chat: MessageSquare,
  multistream: Radio,
  tools: Wrench,
}

const STATUS_STYLES: Record<'lime' | 'violet' | 'neutral', string> = {
  lime: 'border-[#CCFF00]/35 bg-[#CCFF00]/10 text-[#CCFF00]',
  violet: 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#8B5CF6]',
  neutral: 'border-white/15 bg-white/[0.04] text-[#F4F4F5]',
}

const CLIP_TAG_STYLES: Record<ClipTag, string> = {
  Clutch: 'border-[#CCFF00]/40 bg-[#CCFF00]/12 text-[#CCFF00]',
  Funny: 'border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#8B5CF6]',
  Fail: 'border-[#FF3B30]/45 bg-[#FF3B30]/15 text-[#FF3B30]',
  Meme: 'border-amber-400/40 bg-amber-400/12 text-amber-300',
}

export function StudioOverviewPage() {
  const {
    isLive,
    isPanicMode,
    readinessMap,
    readinessCompletedCount,
    readinessTotalCount,
    overlayUrl,
    clipLogs,
    toggleReadinessItem,
    resetReadinessChecklist,
    pingOverlayChannel,
    logClipTimestamp,
    pushToast,
  } = useStudio()

  const [copiedUrl, setCopiedUrl] = useState(false)
  const [copiedClips, setCopiedClips] = useState(false)

  const handleCopyOverlayUrl = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(overlayUrl)
      setCopiedUrl(true)
      pushToast('OBS Output URL copied', overlayUrl, 'lime')
      window.setTimeout(() => setCopiedUrl(false), 2000)
    } catch {
      pushToast('OBS Output URL', `Copy manually: ${overlayUrl}`, 'neutral')
    }
  }, [overlayUrl, pushToast])

  const handleCopyAllTimestamps = useCallback(async () => {
    if (clipLogs.length === 0) return
    const formatted = clipLogs
      .map((clip) => `[${clip.timestampLabel}] (${clip.tag}) ${clip.note}`)
      .join('\n')
    try {
      await navigator.clipboard.writeText(formatted)
      setCopiedClips(true)
      pushToast(
        'All timestamps copied',
        `${clipLogs.length} clip marker${clipLogs.length === 1 ? '' : 's'} copied to clipboard.`,
        'lime',
      )
      window.setTimeout(() => setCopiedClips(false), 2000)
    } catch {
      pushToast('Timestamps ready', 'Copy manually from Full Clip Log.', 'neutral')
    }
  }, [clipLogs, pushToast])

  const latestClips = clipLogs.slice(0, 3)

  const readinessPercent = Math.round(
    (readinessCompletedCount / Math.max(1, readinessTotalCount)) * 100,
  )

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <section className="obsidian-card relative overflow-hidden rounded-2xl p-5 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#CCFF00]/[0.06] blur-3xl"
        />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#CCFF00]/30 bg-[#050507] px-3 py-1 font-mono text-[11px] text-[#F4F4F5]">
              <Sparkles className="h-3.5 w-3.5 text-[#CCFF00]" />
              <span>ovrly V1 • All 6 Streamer OS Modules Live</span>
            </div>

            <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#F4F4F5] sm:text-3xl">
              Welcome back to your Streamer OS.
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[#8E8E98]">
              Your browser-based control deck is synced via{' '}
              <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-xs text-[#F4F4F5]">
                BroadcastChannel
              </code>
              . Complete the pre-stream checklist below or launch any module.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col lg:items-end">
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#050507] p-1.5 pl-3">
              <span className="max-w-[190px] truncate font-mono text-xs text-[#8E8E98] sm:max-w-[240px]">
                {overlayUrl}
              </span>
              <button
                type="button"
                onClick={handleCopyOverlayUrl}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#CCFF00] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#050507] transition-colors hover:bg-[#d8ff33]"
              >
                {copiedUrl ? (
                  <>
                    <Check className="h-3 w-3 stroke-[2.5]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy OBS URL</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
              <span
                className={`rounded-full border px-2.5 py-0.5 ${
                  isLive
                    ? 'border-[#FF3B30]/40 bg-[#FF3B30]/15 text-[#FF3B30]'
                    : 'border-white/10 bg-[#050507] text-[#8E8E98]'
                }`}
              >
                Status: {isLive ? 'LIVE' : 'OFFLINE'}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 ${
                  isPanicMode
                    ? 'border-[#FF3B30]/50 bg-[#FF3B30]/15 text-[#FF3B30]'
                    : 'border-white/10 bg-[#050507] text-[#8E8E98]'
                }`}
              >
                Shield: {isPanicMode ? 'PANIC' : 'CLEAR'}
              </span>
              <button
                type="button"
                onClick={pingOverlayChannel}
                className="rounded-full border border-white/10 bg-[#050507] px-2.5 py-0.5 text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/45 hover:text-[#CCFF00]"
              >
                Ping OBS Canvas
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Stream Readiness Checklist Card */}
      <section className="obsidian-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="font-display text-lg font-bold text-[#F4F4F5]">
                Stream Readiness
              </h3>
              <span className="rounded-full border border-[#CCFF00]/35 bg-[#CCFF00]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#CCFF00]">
                {readinessCompletedCount}/{readinessTotalCount} Ready
              </span>
            </div>
            <p className="mt-1 text-xs text-[#8E8E98]">
              Interactive pre-flight checks saved automatically to localStorage.
            </p>
          </div>

          <button
            type="button"
            onClick={resetReadinessChecklist}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-white/10 bg-[#050507] px-3 py-1.5 font-mono text-xs text-[#8E8E98] transition-colors hover:border-white/20 hover:text-[#F4F4F5] sm:self-auto"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
          <motion.div
            className="h-full rounded-full bg-[#CCFF00] shadow-[0_0_12px_rgba(204,255,0,0.65)]"
            initial={false}
            animate={{ width: `${readinessPercent}%` }}
            transition={{ type: 'spring', stiffness: 160, damping: 22 }}
          />
        </div>

        <div className="mt-4 divide-y divide-white/[0.06]">
          {READINESS_CHECKLIST.map((item) => {
            const checked = Boolean(readinessMap[item.id])
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 py-3.5 first:pt-2 last:pb-0 sm:flex-row sm:items-center"
              >
                <button
                  type="button"
                  onClick={() => toggleReadinessItem(item.id)}
                  className="flex items-start gap-3 text-left focus:outline-none"
                  aria-pressed={checked}
                >
                  {checked ? (
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#CCFF00]" />
                  ) : (
                    <Square className="mt-0.5 h-4 w-4 shrink-0 text-[#8E8E98]" />
                  )}
                  <div>
                    <p
                      className={`text-sm font-medium transition-colors ${
                        checked
                          ? 'text-[#8E8E98] line-through'
                          : 'text-[#F4F4F5]'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#8E8E98]">{item.hint}</p>
                  </div>
                </button>

                {item.actionLabel && (
                  <div className="pl-7 sm:pl-0">
                    {item.route ? (
                      <Link
                        to={item.route}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#050507] px-2.5 py-1.5 font-mono text-[11px] text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/45 hover:text-[#CCFF00]"
                      >
                        <span>{item.actionLabel}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={handleCopyOverlayUrl}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#050507] px-2.5 py-1.5 font-mono text-[11px] text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/45 hover:text-[#CCFF00]"
                      >
                        <Copy className="h-3 w-3" />
                        <span>{item.actionLabel}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Session Clip Log ("Clip That!") Summary Card */}
      <section className="obsidian-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="font-display text-lg font-bold text-[#F4F4F5]">
                Session Clip Log (&ldquo;Clip That!&rdquo;)
              </h3>
              <span className="rounded-full border border-[#CCFF00]/35 bg-[#CCFF00]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#CCFF00]">
                {clipLogs.length} Logged
              </span>
            </div>
            <p className="mt-1 text-xs text-[#8E8E98]">
              Bookmark stream highlights anytime with{' '}
              <kbd className="rounded border border-white/15 bg-[#050507] px-1.5 py-0.5 font-mono text-[10px] text-[#F4F4F5]">
                Alt+C
              </kbd>{' '}
              or copy VOD chapters after stream.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => logClipTimestamp('Clutch')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#CCFF00] px-3 py-1.5 text-xs font-semibold text-[#050507] shadow-[0_0_20px_-6px_rgba(204,255,0,0.5)] transition-colors hover:bg-[#d8ff33]"
            >
              <Scissors className="h-3.5 w-3.5 stroke-[2.25]" />
              <span>Clip That!</span>
            </button>

            {clipLogs.length > 0 && (
              <button
                type="button"
                onClick={handleCopyAllTimestamps}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#050507] px-3 py-1.5 font-mono text-xs text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/45 hover:text-[#CCFF00]"
              >
                {copiedClips ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#CCFF00]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy All Timestamps</span>
                  </>
                )}
              </button>
            )}

            <Link
              to="/studio/soundbox"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#050507] px-3 py-1.5 font-mono text-xs text-[#8E8E98] transition-colors hover:border-white/20 hover:text-[#F4F4F5]"
            >
              <span>Manage Full Clip Log</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {latestClips.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-white/10 bg-[#050507] px-4 py-4 text-xs text-[#8E8E98]">
            No timestamps logged yet this session. Click{' '}
            <span className="font-semibold text-[#F4F4F5]">Clip That!</span> in the
            header or press{' '}
            <span className="font-mono text-[#CCFF00]">Alt+C</span> to drop your first
            highlight marker.
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {latestClips.map((clip) => (
              <div
                key={clip.id}
                className="flex flex-wrap items-center gap-2.5 rounded-xl border border-white/[0.07] bg-[#050507] px-3.5 py-2.5 sm:flex-nowrap"
              >
                <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#CCFF00]">
                  {clip.timestampLabel}
                </span>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                    CLIP_TAG_STYLES[clip.tag]
                  }`}
                >
                  {clip.tag}
                </span>
                <p className="min-w-0 flex-1 truncate text-xs text-[#F4F4F5] sm:text-sm">
                  {clip.note}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Quick-Launch Grid for all 6 Core Modules */}
      <section>
        <div className="mb-3.5 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-[#F4F4F5]">
            Core Streamer OS Modules
          </h3>
          <span className="font-mono text-xs text-[#CCFF00]">6 Modules Live</span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {CORE_MODULES.map((mod, idx) => {
            const Icon = MODULE_ICONS[mod.id]
            return (
              <motion.div
                key={mod.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
              >
                <Link
                  to={mod.path}
                  className="obsidian-card group flex h-full flex-col justify-between rounded-2xl p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#050507] text-[#CCFF00] transition-colors group-hover:border-[#CCFF00]/40">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                          STATUS_STYLES[mod.statusTone]
                        }`}
                      >
                        {mod.statusLabel}
                      </span>
                    </div>

                    <h4 className="mt-4 font-display text-base font-bold text-[#F4F4F5] transition-colors group-hover:text-[#CCFF00]">
                      {mod.title}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#8E8E98]">
                      {mod.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3.5 font-mono text-[11px]">
                    <span className="text-[#8E8E98]">{mod.stepPhase}</span>
                    <span className="inline-flex items-center gap-1 text-[#F4F4F5] transition-colors group-hover:text-[#CCFF00]">
                      <span>Open</span>
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
