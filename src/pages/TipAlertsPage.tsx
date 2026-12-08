import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Filter,
  Flame,
  IndianRupee,
  Mic,
  MonitorPlay,
  PartyPopper,
  Play,
  Plus,
  QrCode,
  Radio,
  Send,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tv,
  Volume2,
  VolumeX,
  Wand2,
  X,
  XCircle,
  Zap,
} from 'lucide-react'
import { UpiQrCode } from '../components/alerts/UpiQrCode'
import { OverlayCanvasStage } from '../components/overlay/OverlayCanvasStage'
import { useStudio } from '../context/useStudio'
import { CHAOS_FX_META, OVERLAY_THEMES } from '../data/themes'
import type { AlertAnimationStyle, ChaosFxId } from '../types/studio'
import { playChaosSound, speakTipMessage } from '../utils/soundFx'

const QUICK_TIP_AMOUNTS = [50, 100, 200, 500] as const

const ANIMATION_OPTIONS: Array<{
  id: AlertAnimationStyle
  label: string
  badge: string
  description: string
}> = [
  {
    id: 'slide-pop',
    label: 'Slide Pop',
    badge: 'SPRING',
    description: 'Kinetic spring entrance with crisp lime edge pulse.',
  },
  {
    id: 'cyber-glitch',
    label: 'Cyber Glitch',
    badge: 'RGB',
    description: 'Chromatic jitter snap with cyber scanline flare.',
  },
  {
    id: 'glass-drop',
    label: 'Glass Drop',
    badge: 'BLUR',
    description: 'Smooth frosted drop-down settle over gameplay.',
  },
]

const CHAOS_ICONS: Record<ChaosFxId, typeof PartyPopper> = {
  confetti: PartyPopper,
  shake: Activity,
  flashbang: Zap,
  glitch: Tv,
}

const UPI_VPA_REGEX = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/

function formatClockTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

function maskPreviewMessage(message: string, blockedWords: string[]): string {
  if (!message.trim() || blockedWords.length === 0) return message
  let output = message
  for (const raw of blockedWords) {
    const word = raw.trim()
    if (!word) continue
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    output = output.replace(new RegExp(escaped, 'gi'), '***')
  }
  return output
}

export function TipAlertsPage() {
  const {
    isPanicMode,
    lastChannelSyncAt,
    overlayConfig,
    alertConfig,
    activeAlert,
    pendingQueue,
    recentAlerts,
    updateAlertConfig,
    submitTipAlert,
    approveQueuedTip,
    rejectQueuedTip,
    clearActiveAlert,
    pushToast,
  } = useStudio()

  // Creator Tip Page & Preview local interactive controls
  const [selectedQuickAmount, setSelectedQuickAmount] = useState<number | null>(200)
  const [minTipDraft, setMinTipDraft] = useState<string | null>(null)
  const [ttsMinDraft, setTtsMinDraft] = useState<string | null>(null)
  const [copiedTarget, setCopiedTarget] = useState<'link' | 'upi' | null>(null)

  // Blocklist editor input
  const [newBlockedWord, setNewBlockedWord] = useState('')

  // Custom Test Tip Deck state
  const [viewerName, setViewerName] = useState('Aarav_GG')
  const [tipAmountDraft, setTipAmountDraft] = useState('200')
  const [tipMessage, setTipMessage] = useState('Clutch 1v4! Keep grinding')
  const [selectedChaosFx, setSelectedChaosFx] = useState<ChaosFxId | null>('confetti')
  const [ttsAuditioning, setTtsAuditioning] = useState(false)

  const copyTimerRef = useRef<number | null>(null)
  const ttsTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
      if (ttsTimerRef.current) window.clearTimeout(ttsTimerRef.current)
    }
  }, [])

  const safeHandle = alertConfig.creatorHandle.trim() || 'ovrly.creator'
  const safeUpiId = alertConfig.upiId.trim() || 'creator@okaxis'
  const isValidVpa = UPI_VPA_REGEX.test(safeUpiId)

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://ovrly.app'
  const tipPageUrl = `${origin}/tip/${encodeURIComponent(safeHandle)}`
  const upiPaymentUri = useMemo(() => {
    const base = `upi://pay?pa=${encodeURIComponent(safeUpiId)}&pn=${encodeURIComponent(safeHandle)}&cu=INR`
    return selectedQuickAmount && selectedQuickAmount > 0
      ? `${base}&am=${selectedQuickAmount}`
      : base
  }, [safeHandle, safeUpiId, selectedQuickAmount])

  const effectiveChaosFx: ChaosFxId | null =
    selectedChaosFx && alertConfig.enabledChaosFx[selectedChaosFx]
      ? selectedChaosFx
      : null

  const enabledChaosCount = useMemo(
    () =>
      CHAOS_FX_META.filter((item) => Boolean(alertConfig.enabledChaosFx[item.id])).length,
    [alertConfig.enabledChaosFx],
  )

  const parsedTestAmount = useMemo(() => {
    const n = Number.parseInt(tipAmountDraft, 10)
    return Number.isNaN(n) ? 0 : Math.max(0, n)
  }, [tipAmountDraft])

  const sanitizedTestPreview = useMemo(
    () => maskPreviewMessage(tipMessage, alertConfig.blockedWords),
    [alertConfig.blockedWords, tipMessage],
  )

  const hasBlockedMatch = sanitizedTestPreview !== tipMessage
  const activeTheme = OVERLAY_THEMES[overlayConfig.themeId]
  const goalPct = Math.min(
    100,
    Math.round(
      (overlayConfig.widgets.goalBar.currentInr /
        Math.max(1, overlayConfig.widgets.goalBar.targetInr)) *
        100,
    ),
  )

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window

  const triggerCopy = useCallback(
    async (value: string, kind: 'link' | 'upi', label: string) => {
      try {
        await navigator.clipboard.writeText(value)
        setCopiedTarget(kind)
        pushToast(`${label} copied`, value, 'lime')
        if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
        copyTimerRef.current = window.setTimeout(() => {
          setCopiedTarget(null)
          copyTimerRef.current = null
        }, 2000)
      } catch {
        pushToast(label, `Copy manually: ${value}`, 'neutral')
      }
    },
    [pushToast],
  )

  const handleMinTipChange = (raw: string) => {
    setMinTipDraft(raw)
    const parsed = Number.parseInt(raw, 10)
    if (!Number.isNaN(parsed) && parsed >= 1) {
      updateAlertConfig({ minTipInr: Math.min(100000, parsed) })
    }
  }

  const handleMinTipBlur = () => {
    if (minTipDraft !== null) {
      const parsed = Number.parseInt(minTipDraft, 10)
      const clamped = Number.isNaN(parsed) ? alertConfig.minTipInr : Math.max(1, Math.min(100000, parsed))
      updateAlertConfig({ minTipInr: clamped })
      setMinTipDraft(null)
    }
  }

  const handleTtsMinChange = (raw: string) => {
    setTtsMinDraft(raw)
    const parsed = Number.parseInt(raw, 10)
    if (!Number.isNaN(parsed) && parsed >= 1) {
      updateAlertConfig({ ttsMinInr: Math.min(100000, parsed) })
    }
  }

  const handleTtsMinBlur = () => {
    if (ttsMinDraft !== null) {
      const parsed = Number.parseInt(ttsMinDraft, 10)
      const clamped = Number.isNaN(parsed) ? alertConfig.ttsMinInr : Math.max(1, Math.min(100000, parsed))
      updateAlertConfig({ ttsMinInr: clamped })
      setTtsMinDraft(null)
    }
  }

  const handleTestTtsVoice = () => {
    const cleanText =
      sanitizedTestPreview.trim() || 'Clutch 1 v 4! Keep grinding on stream.'
    const spokenAmount = parsedTestAmount > 0 ? parsedTestAmount : 200
    const spokenViewer = viewerName.trim() || 'Aarav GG'
    const fullLine = `${spokenViewer} tipped ${spokenAmount} rupees. ${cleanText}`

    speakTipMessage(fullLine, false, {
      pitch: alertConfig.ttsPitch,
      rate: alertConfig.ttsRate,
    })

    setTtsAuditioning(true)
    if (ttsTimerRef.current) window.clearTimeout(ttsTimerRef.current)
    ttsTimerRef.current = window.setTimeout(() => {
      setTtsAuditioning(false)
      ttsTimerRef.current = null
    }, 2400)

    pushToast(
      speechSupported ? 'Testing Web Speech TTS' : 'TTS preview triggered',
      speechSupported
        ? `Pitch ${alertConfig.ttsPitch.toFixed(2)} • Speed ${alertConfig.ttsRate.toFixed(2)}x`
        : 'Browser Web Speech API unavailable in this environment.',
      speechSupported ? 'violet' : 'neutral',
    )
  }

  const handleAddBlockedWord = (e: FormEvent) => {
    e.preventDefault()
    const normalized = newBlockedWord.trim().toLowerCase()
    if (!normalized) return
    if (alertConfig.blockedWords.some((w) => w.toLowerCase() === normalized)) {
      pushToast('Word already blocked', `"${normalized}" is already in your filter.`, 'neutral')
      setNewBlockedWord('')
      return
    }
    updateAlertConfig((prev) => ({
      ...prev,
      blockedWords: [...prev.blockedWords, normalized],
    }))
    setNewBlockedWord('')
    pushToast('Filter updated', `Blocked "${normalized}" from alerts & TTS.`, 'lime')
  }

  const handleRemoveBlockedWord = (wordToRemove: string) => {
    updateAlertConfig((prev) => ({
      ...prev,
      blockedWords: prev.blockedWords.filter((w) => w !== wordToRemove),
    }))
  }

  const handleToggleChaosFx = (fxId: ChaosFxId) => {
    const nextEnabled = !alertConfig.enabledChaosFx[fxId]
    updateAlertConfig((prev) => ({
      ...prev,
      enabledChaosFx: {
        ...prev.enabledChaosFx,
        [fxId]: nextEnabled,
      },
    }))
    if (!nextEnabled && selectedChaosFx === fxId) {
      setSelectedChaosFx(null)
    }
  }

  const handleFireTestTip = (e: FormEvent) => {
    e.preventDefault()
    submitTipAlert({
      viewerName,
      amountInr: parsedTestAmount > 0 ? parsedTestAmount : alertConfig.minTipInr,
      message: tipMessage,
      chaosFx: effectiveChaosFx,
    })
  }

  return (
    <div className="space-y-6">
      {/* Top Engine Telemetry Bar */}
      <section className="obsidian-card relative overflow-hidden rounded-2xl p-4 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[#CCFF00]/[0.07] blur-3xl"
        />

        <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CCFF00]/40 bg-[#CCFF00]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#CCFF00]">
                <IndianRupee className="h-3 w-3" />
                <span>0% Platform Cut • UPI Engine</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#050507] px-2.5 py-0.5 font-mono text-[10px] text-[#8E8E98]">
                <Radio className="h-3 w-3 text-[#CCFF00]" />
                <span>
                  Bus:{' '}
                  {lastChannelSyncAt
                    ? formatClockTime(lastChannelSyncAt)
                    : 'BroadcastChannel Ready'}
                </span>
              </span>
            </div>

            <h2 className="mt-2.5 font-display text-xl font-bold tracking-tight text-[#F4F4F5] sm:text-2xl">
              UPI Tip, Web Speech TTS &amp; Screen Chaos Engine
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#8E8E98] sm:text-sm">
              Accept direct bank payouts with zero SuperChat commission. Tune voice
              modulation, profanity guards, Screen Chaos triggers, and live OBS
              moderation in one command deck.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span className="rounded-lg border border-white/10 bg-[#050507] px-2.5 py-1.5 text-[#F4F4F5]">
              Min Tip <span className="text-[#CCFF00]">₹{alertConfig.minTipInr}</span>
            </span>
            <span className="rounded-lg border border-white/10 bg-[#050507] px-2.5 py-1.5 text-[#F4F4F5]">
              TTS <span className="text-[#8B5CF6]">₹{alertConfig.ttsMinInr}+</span>
            </span>
            <span
              className={`rounded-lg border px-2.5 py-1.5 ${
                alertConfig.requireApproval
                  ? 'border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#8B5CF6]'
                  : 'border-[#CCFF00]/35 bg-[#CCFF00]/10 text-[#CCFF00]'
              }`}
            >
              {alertConfig.requireApproval ? 'Queue Gate ON' : 'Instant Dispatch'}
            </span>
            <a
              href="/overlay"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#050507] px-3 py-1.5 text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/50 hover:text-[#CCFF00]"
            >
              <span>OBS Canvas</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </section>

      {/* SECTION 1: Creator Tip Page Setup + Live Tip Page Preview Card */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Setup Card */}
        <div className="obsidian-card min-w-0 rounded-2xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CCFF00]/35 bg-[#CCFF00]/10 font-mono text-xs font-bold text-[#CCFF00]">
                01
              </span>
              <div>
                <h3 className="font-display text-base font-bold text-[#F4F4F5] sm:text-lg">
                  Creator Tip Page Setup
                </h3>
                <p className="text-xs text-[#8E8E98]">
                  Configure your direct UPI VPA &amp; minimum alert thresholds
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                isValidVpa
                  ? 'border-[#CCFF00]/35 bg-[#CCFF00]/10 text-[#CCFF00]'
                  : 'border-[#FF3B30]/40 bg-[#FF3B30]/10 text-[#FF3B30]'
              }`}
            >
              {isValidVpa ? (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Valid VPA Format</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3 w-3" />
                  <span>Use name@bank</span>
                </>
              )}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Creator Handle */}
            <div className="min-w-0">
              <label
                htmlFor="creator-handle-input"
                className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
              >
                Creator Handle
              </label>
              <div className="flex items-center overflow-hidden rounded-xl border border-white/10 bg-[#050507] transition-colors focus-within:border-[#CCFF00]/60">
                <span className="border-r border-white/[0.08] bg-white/[0.02] px-3 py-2.5 font-mono text-xs text-[#8E8E98]">
                  @
                </span>
                <input
                  id="creator-handle-input"
                  type="text"
                  value={alertConfig.creatorHandle}
                  onChange={(e) =>
                    updateAlertConfig({ creatorHandle: e.target.value })
                  }
                  placeholder="ovrly.creator"
                  className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-mono text-sm text-[#F4F4F5] placeholder-[#8E8E98]/50 focus:outline-none"
                />
              </div>
            </div>

            {/* UPI ID */}
            <div className="min-w-0">
              <label
                htmlFor="upi-id-input"
                className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
              >
                UPI ID (VPA)
              </label>
              <div className="flex items-center overflow-hidden rounded-xl border border-white/10 bg-[#050507] transition-colors focus-within:border-[#CCFF00]/60">
                <span className="border-r border-white/[0.08] bg-white/[0.02] px-3 py-2.5 text-[#CCFF00]">
                  <QrCode className="h-4 w-4" />
                </span>
                <input
                  id="upi-id-input"
                  type="text"
                  value={alertConfig.upiId}
                  onChange={(e) => updateAlertConfig({ upiId: e.target.value })}
                  placeholder="name@okaxis"
                  className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-mono text-sm text-[#F4F4F5] placeholder-[#8E8E98]/50 focus:outline-none"
                />
              </div>
            </div>

            {/* Minimum Tip Amount */}
            <div className="min-w-0">
              <label
                htmlFor="min-tip-input"
                className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
              >
                Minimum Tip Amount
              </label>
              <div className="flex items-center overflow-hidden rounded-xl border border-white/10 bg-[#050507] transition-colors focus-within:border-[#CCFF00]/60">
                <span className="border-r border-white/[0.08] bg-white/[0.02] px-3 py-2.5 font-mono text-sm font-semibold text-[#CCFF00]">
                  ₹
                </span>
                <input
                  id="min-tip-input"
                  type="number"
                  min={1}
                  max={100000}
                  value={minTipDraft ?? String(alertConfig.minTipInr)}
                  onChange={(e) => handleMinTipChange(e.target.value)}
                  onBlur={handleMinTipBlur}
                  className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-mono text-sm tabular-nums text-[#F4F4F5] focus:outline-none"
                />
                <span className="pr-3 font-mono text-[10px] text-[#8E8E98]">INR</span>
              </div>
              <p className="mt-1 text-[11px] text-[#8E8E98]">
                Tips below ₹{alertConfig.minTipInr} are blocked from stream alerts.
              </p>
            </div>

            {/* TTS Minimum */}
            <div className="min-w-0">
              <label
                htmlFor="tts-min-input"
                className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
              >
                TTS Voice Minimum
              </label>
              <div className="flex items-center overflow-hidden rounded-xl border border-white/10 bg-[#050507] transition-colors focus-within:border-[#8B5CF6]/60">
                <span className="border-r border-white/[0.08] bg-white/[0.02] px-3 py-2.5 font-mono text-sm font-semibold text-[#8B5CF6]">
                  ₹
                </span>
                <input
                  id="tts-min-input"
                  type="number"
                  min={1}
                  max={100000}
                  value={ttsMinDraft ?? String(alertConfig.ttsMinInr)}
                  onChange={(e) => handleTtsMinChange(e.target.value)}
                  onBlur={handleTtsMinBlur}
                  className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-mono text-sm tabular-nums text-[#F4F4F5] focus:outline-none"
                />
                <span className="pr-3 font-mono text-[10px] text-[#8E8E98]">TTS</span>
              </div>
              <p className="mt-1 text-[11px] text-[#8E8E98]">
                Tips ≥ ₹{alertConfig.ttsMinInr} read viewer message aloud via TTS.
              </p>
            </div>
          </div>

          {/* Shareable Tip Link Bar */}
          <div className="mt-5 rounded-xl border border-white/[0.08] bg-[#050507] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                Creator Tip Page &amp; Direct UPI URI
              </span>
              <span className="font-mono text-[10px] text-[#CCFF00]">
                Instant Bank Settlement
              </span>
            </div>

            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 rounded-lg border border-white/[0.06] bg-[#0C0C10] px-3 py-2">
                <p className="truncate font-mono text-xs text-[#F4F4F5]">
                  {tipPageUrl}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => triggerCopy(tipPageUrl, 'link', 'Tip Link')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#CCFF00] px-3 py-2 font-mono text-xs font-semibold text-[#050507] transition-colors hover:bg-[#d8ff33]"
                >
                  {copiedTarget === 'link' ? (
                    <>
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => triggerCopy(upiPaymentUri, 'upi', 'UPI Payment URI')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0C0C10] px-3 py-2 font-mono text-xs text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/45 hover:text-[#CCFF00]"
                >
                  {copiedTarget === 'upi' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#CCFF00]" />
                      <span>URI Copied</span>
                    </>
                  ) : (
                    <>
                      <QrCode className="h-3.5 w-3.5" />
                      <span>Copy UPI URI</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Live Tip Page Preview Card */}
        <div className="obsidian-card relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-5 sm:p-6 lg:col-span-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -right-20 h-48 w-48 rounded-full bg-[#8B5CF6]/[0.12] blur-3xl"
          />

          <div className="relative">
            {/* Preview Top Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#CCFF00]/40 bg-[#CCFF00]/15 font-display text-sm font-bold uppercase text-[#CCFF00]">
                  {safeHandle.slice(0, 2)}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-[#F4F4F5]">
                    @{safeHandle}
                  </p>
                  <p className="font-mono text-[10px] text-[#8E8E98]">
                    LIVE TIP PAGE PREVIEW
                  </p>
                </div>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#CCFF00]/45 bg-[#CCFF00]/15 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#CCFF00]">
                <Sparkles className="h-3 w-3" />
                <span>0% Platform Cut</span>
              </span>
            </div>

            {/* Scannable QR Centerpiece */}
            <div className="mt-5 flex justify-center">
              <UpiQrCode
                upiId={safeUpiId}
                creatorHandle={safeHandle}
                amountInr={selectedQuickAmount ?? undefined}
                size={156}
              />
            </div>

            {/* Quick Tip Amount Pills */}
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[10px]">
                <span className="uppercase tracking-wider text-[#8E8E98]">
                  Quick Tip Amount
                </span>
                <span className="text-[#CCFF00]">
                  {selectedQuickAmount
                    ? `QR Preset: ₹${selectedQuickAmount}`
                    : `Open Tip (Min ₹${alertConfig.minTipInr})`}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {QUICK_TIP_AMOUNTS.map((amt) => {
                  const active = selectedQuickAmount === amt
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() =>
                        setSelectedQuickAmount((prev) => (prev === amt ? null : amt))
                      }
                      aria-pressed={active}
                      className={`rounded-xl border px-2 py-2 font-mono text-xs font-bold tabular-nums transition-all ${
                        active
                          ? 'border-[#CCFF00] bg-[#CCFF00] text-[#050507] shadow-[0_0_18px_-4px_rgba(204,255,0,0.6)]'
                          : 'border-white/10 bg-[#050507] text-[#F4F4F5] hover:border-white/25'
                      }`}
                    >
                      ₹{amt}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Copy Tip Link Primary CTA */}
          <div className="relative mt-5 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={() => triggerCopy(tipPageUrl, 'link', 'Tip Link')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#CCFF00] px-4 py-2.5 text-sm font-bold text-[#050507] shadow-[0_0_24px_-6px_rgba(204,255,0,0.55)] transition-all hover:bg-[#d8ff33]"
            >
              {copiedTarget === 'link' ? (
                <>
                  <Check className="h-4 w-4 stroke-[2.5]" />
                  <span>Tip Link Copied to Clipboard</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy Tip Link</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 2: Alert & TTS Customizer */}
      <section className="obsidian-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 font-mono text-xs font-bold text-[#8B5CF6]">
              02
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-[#F4F4F5] sm:text-lg">
                Alert &amp; TTS Customizer
              </h3>
              <p className="text-xs text-[#8E8E98]">
                Entrance choreography, alert hold timer, Web Speech voice tuning &amp;
                profanity shield
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span className="rounded-full border border-white/10 bg-[#050507] px-2.5 py-1 text-[#8E8E98]">
              Hold: <span className="text-[#CCFF00]">{alertConfig.durationSeconds}s</span>
            </span>
            <span
              className={`rounded-full border px-2.5 py-1 ${
                alertConfig.ttsEnabled
                  ? 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#8B5CF6]'
                  : 'border-white/10 bg-[#050507] text-[#8E8E98]'
              }`}
            >
              TTS {alertConfig.ttsEnabled ? 'ON' : 'OFF'}
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Animation Style & Duration */}
          <div className="min-w-0 space-y-5 lg:col-span-6">
            <div>
              <span className="mb-2.5 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                <Wand2 className="h-3.5 w-3.5 text-[#CCFF00]" />
                <span>Animation Style</span>
              </span>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {ANIMATION_OPTIONS.map((opt) => {
                  const selected = alertConfig.animationStyle === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateAlertConfig({ animationStyle: opt.id })}
                      aria-pressed={selected}
                      className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all ${
                        selected
                          ? 'border-[#CCFF00]/65 bg-[#CCFF00]/[0.08] shadow-[0_0_24px_-10px_rgba(204,255,0,0.45)]'
                          : 'border-white/10 bg-[#050507] hover:border-white/25'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider ${
                            selected
                              ? 'bg-[#CCFF00] text-[#050507]'
                              : 'bg-white/[0.06] text-[#8E8E98]'
                          }`}
                        >
                          {opt.badge}
                        </span>
                        {selected && (
                          <span className="h-2 w-2 rounded-full bg-[#CCFF00]" />
                        )}
                      </div>
                      <p className="mt-2.5 font-display text-sm font-bold text-[#F4F4F5]">
                        {opt.label}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#8E8E98]">
                        {opt.description}
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Alert Duration Slider */}
            <div className="rounded-xl border border-white/[0.08] bg-[#050507] p-4">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="alert-duration-slider"
                  className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                >
                  <Clock className="h-3.5 w-3.5 text-[#CCFF00]" />
                  <span>Alert Duration</span>
                </label>
                <span className="rounded-md border border-[#CCFF00]/35 bg-[#CCFF00]/10 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#CCFF00]">
                  {alertConfig.durationSeconds}s
                </span>
              </div>

              <input
                id="alert-duration-slider"
                type="range"
                min={4}
                max={10}
                step={1}
                value={alertConfig.durationSeconds}
                onChange={(e) =>
                  updateAlertConfig({ durationSeconds: Number(e.target.value) })
                }
                className="mt-3 h-2 w-full cursor-pointer accent-[#CCFF00]"
              />

              <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[#8E8E98]">
                <span>4s Fast</span>
                <span>6s Standard</span>
                <span>8s</span>
                <span>10s Long</span>
              </div>
            </div>

            {/* Profanity / Word Blocklist Editor */}
            <div className="rounded-xl border border-white/[0.08] bg-[#050507] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                  <Filter className="h-3.5 w-3.5 text-[#FF3B30]" />
                  <span>Profanity &amp; Word Blocklist</span>
                </span>
                <span className="font-mono text-[10px] text-[#8E8E98]">
                  {alertConfig.blockedWords.length} active
                </span>
              </div>

              <form onSubmit={handleAddBlockedWord} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newBlockedWord}
                  onChange={(e) => setNewBlockedWord(e.target.value)}
                  placeholder="Add blocked word (e.g. spam, http)"
                  aria-label="Add blocked word"
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0C0C10] px-3 py-2 font-mono text-xs text-[#F4F4F5] placeholder-[#8E8E98]/60 focus:border-[#CCFF00]/60 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#CCFF00]/45 bg-[#CCFF00]/15 px-3 py-2 font-mono text-xs font-semibold text-[#CCFF00] transition-colors hover:bg-[#CCFF00] hover:text-[#050507]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </form>

              <div className="mt-3 flex flex-wrap gap-2">
                {alertConfig.blockedWords.length > 0 ? (
                  alertConfig.blockedWords.map((word) => (
                    <span
                      key={word}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0C0C10] py-1 pl-2.5 pr-1.5 font-mono text-xs text-[#F4F4F5]"
                    >
                      <span>{word}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveBlockedWord(word)}
                        aria-label={`Remove ${word} from blocklist`}
                        className="rounded-full p-0.5 text-[#8E8E98] transition-colors hover:bg-[#FF3B30]/20 hover:text-[#FF3B30]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))
                ) : (
                  <p className="font-mono text-[11px] text-[#8E8E98]">
                    No blocked words configured — all viewer messages pass unfiltered.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Right: Web Speech API TTS Controls */}
          <div className="flex min-w-0 flex-col justify-between rounded-xl border border-white/[0.08] bg-[#050507] p-4 sm:p-5 lg:col-span-6">
            <div className="space-y-5">
              {/* TTS Master Toggle */}
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                      alertConfig.ttsEnabled
                        ? 'border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#8B5CF6]'
                        : 'border-white/10 bg-[#0C0C10] text-[#8E8E98]'
                    }`}
                  >
                    {alertConfig.ttsEnabled ? (
                      <Volume2 className="h-5 w-5" />
                    ) : (
                      <VolumeX className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <p className="font-display text-sm font-bold text-[#F4F4F5]">
                      Web Speech API TTS
                    </p>
                    <p className="text-xs text-[#8E8E98]">
                      Reads tips ≥ ₹{alertConfig.ttsMinInr} automatically on dispatch
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={alertConfig.ttsEnabled}
                  onClick={() =>
                    updateAlertConfig({ ttsEnabled: !alertConfig.ttsEnabled })
                  }
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-xs font-bold transition-all ${
                    alertConfig.ttsEnabled
                      ? 'border-[#CCFF00]/50 bg-[#CCFF00] text-[#050507]'
                      : 'border-white/15 bg-[#0C0C10] text-[#8E8E98]'
                  }`}
                >
                  <span>{alertConfig.ttsEnabled ? 'ON' : 'OFF'}</span>
                </button>
              </div>

              {/* Voice Pitch & Speed Sliders */}
              <div
                className={`space-y-4 transition-opacity ${
                  alertConfig.ttsEnabled ? 'opacity-100' : 'opacity-50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="tts-pitch-slider"
                      className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5 text-[#8B5CF6]" />
                      <span>Voice Pitch</span>
                    </label>
                    <span className="rounded-md border border-[#8B5CF6]/35 bg-[#8B5CF6]/15 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#8B5CF6]">
                      {alertConfig.ttsPitch.toFixed(2)}
                    </span>
                  </div>
                  <input
                    id="tts-pitch-slider"
                    type="range"
                    min={0.6}
                    max={1.6}
                    step={0.05}
                    disabled={!alertConfig.ttsEnabled}
                    value={alertConfig.ttsPitch}
                    onChange={(e) =>
                      updateAlertConfig({ ttsPitch: Number(e.target.value) })
                    }
                    className="mt-2.5 h-2 w-full cursor-pointer accent-[#8B5CF6] disabled:cursor-not-allowed"
                  />
                  <div className="mt-1 flex justify-between font-mono text-[10px] text-[#8E8E98]">
                    <span>0.60 Deep</span>
                    <span>1.00 Natural</span>
                    <span>1.60 High</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="tts-speed-slider"
                      className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                    >
                      <Mic className="h-3.5 w-3.5 text-[#CCFF00]" />
                      <span>Voice Speed</span>
                    </label>
                    <span className="rounded-md border border-[#CCFF00]/35 bg-[#CCFF00]/10 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#CCFF00]">
                      {alertConfig.ttsRate.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    id="tts-speed-slider"
                    type="range"
                    min={0.7}
                    max={1.5}
                    step={0.05}
                    disabled={!alertConfig.ttsEnabled}
                    value={alertConfig.ttsRate}
                    onChange={(e) =>
                      updateAlertConfig({ ttsRate: Number(e.target.value) })
                    }
                    className="mt-2.5 h-2 w-full cursor-pointer accent-[#CCFF00] disabled:cursor-not-allowed"
                  />
                  <div className="mt-1 flex justify-between font-mono text-[10px] text-[#8E8E98]">
                    <span>0.70x Slow</span>
                    <span>1.05x Crisp</span>
                    <span>1.50x Fast</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Test TTS Voice Footer */}
            <div className="mt-6 space-y-3 border-t border-white/[0.08] pt-4">
              <div className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#0C0C10] px-3 py-2 font-mono text-[11px]">
                <span className="truncate text-[#8E8E98]">
                  Preview: &ldquo;{sanitizedTestPreview.trim() || 'Clutch 1v4!'}&rdquo;
                </span>
                <span className="shrink-0 text-[#8B5CF6]">
                  {speechSupported ? 'Web Speech Ready' : 'No Browser TTS'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestTtsVoice}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#8B5CF6]/50 bg-[#8B5CF6]/20 px-4 py-2.5 font-mono text-xs font-semibold text-[#F4F4F5] transition-all hover:bg-[#8B5CF6] hover:text-white"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>
                    {ttsAuditioning ? 'Speaking Preview…' : 'Test TTS Voice'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => updateAlertConfig({ ttsPitch: 1.0, ttsRate: 1.05 })}
                  className="rounded-xl border border-white/10 bg-[#0C0C10] px-3 py-2.5 font-mono text-xs text-[#8E8E98] transition-colors hover:border-white/25 hover:text-[#F4F4F5]"
                >
                  Reset Voice
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Screen Chaos FX Simulator */}
      <section className="obsidian-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#FF3B30]/40 bg-[#FF3B30]/15 font-mono text-xs font-bold text-[#FF3B30]">
              03
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-[#F4F4F5] sm:text-lg">
                Screen Chaos FX Simulator
              </h3>
              <p className="text-xs text-[#8E8E98]">
                Control which interactive visual &amp; audio effects viewers can
                trigger on OBS with UPI tips
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#8B5CF6]">
            <Flame className="h-3.5 w-3.5" />
            <span>{enabledChaosCount}/4 FX Allowed</span>
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {CHAOS_FX_META.map((fx) => {
            const enabled = Boolean(alertConfig.enabledChaosFx[fx.id])
            const Icon = CHAOS_ICONS[fx.id]
            return (
              <div
                key={fx.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-all ${
                  enabled
                    ? 'border-[#CCFF00]/40 bg-[#050507] shadow-[0_0_24px_-14px_rgba(204,255,0,0.45)]'
                    : 'border-white/[0.08] bg-[#050507]/60 opacity-75'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                        enabled
                          ? 'border-[#CCFF00]/35 bg-[#CCFF00]/10 text-[#CCFF00]'
                          : 'border-white/10 bg-[#0C0C10] text-[#8E8E98]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={`Toggle ${fx.label}`}
                      onClick={() => handleToggleChaosFx(fx.id)}
                      className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-all ${
                        enabled
                          ? 'border-[#CCFF00]/50 bg-[#CCFF00] text-[#050507]'
                          : 'border-white/15 bg-[#0C0C10] text-[#8E8E98] hover:text-[#F4F4F5]'
                      }`}
                    >
                      {enabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>

                  <h4 className="mt-3 font-display text-sm font-bold text-[#F4F4F5]">
                    {fx.label}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#8E8E98]">
                    {fx.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                  <button
                    type="button"
                    disabled={!enabled}
                    onClick={() => {
                      setSelectedChaosFx(fx.id)
                      playChaosSound(fx.id, false)
                    }}
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#8E8E98] transition-colors hover:text-[#CCFF00] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Volume2 className="h-3 w-3" />
                    <span>Audition &amp; Arm</span>
                  </button>

                  {effectiveChaosFx === fx.id && enabled && (
                    <span className="rounded bg-[#8B5CF6]/20 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#8B5CF6]">
                      Armed
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* SECTION 4: Live Test Deck, Moderation Queue & Mini OBS Preview */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Column: Test Deck Form + Moderation Queue */}
        <div className="min-w-0 space-y-6 xl:col-span-6">
          {/* Custom Test Tip Form */}
          <div className="obsidian-card rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CCFF00]/35 bg-[#CCFF00]/10 font-mono text-xs font-bold text-[#CCFF00]">
                  04
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-[#F4F4F5] sm:text-lg">
                    Live Test Tip Deck
                  </h3>
                  <p className="text-xs text-[#8E8E98]">
                    Simulates a real UPI webhook — triggers OBS alert, Goal Bar, TTS &amp;
                    SFX
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CCFF00]/30 bg-[#CCFF00]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#CCFF00]">
                <MonitorPlay className="h-3 w-3" />
                <span>Synced to /overlay</span>
              </span>
            </div>

            <form onSubmit={handleFireTestTip} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="min-w-0">
                  <label
                    htmlFor="test-viewer-name"
                    className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                  >
                    Viewer Name
                  </label>
                  <input
                    id="test-viewer-name"
                    type="text"
                    value={viewerName}
                    onChange={(e) => setViewerName(e.target.value)}
                    placeholder="Aarav_GG"
                    className="w-full rounded-xl border border-white/10 bg-[#050507] px-3 py-2.5 font-mono text-sm text-[#F4F4F5] placeholder-[#8E8E98]/50 focus:border-[#CCFF00]/60 focus:outline-none"
                  />
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="test-tip-amount"
                    className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                  >
                    Amount (INR)
                  </label>
                  <div className="flex items-center overflow-hidden rounded-xl border border-white/10 bg-[#050507] focus-within:border-[#CCFF00]/60">
                    <span className="border-r border-white/[0.08] bg-white/[0.02] px-3 py-2.5 font-mono text-sm font-bold text-[#CCFF00]">
                      ₹
                    </span>
                    <input
                      id="test-tip-amount"
                      type="number"
                      min={1}
                      max={100000}
                      value={tipAmountDraft}
                      onChange={(e) => setTipAmountDraft(e.target.value)}
                      className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-mono text-sm tabular-nums text-[#F4F4F5] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="test-tip-message"
                    className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                  >
                    Tip Message
                  </label>
                  {hasBlockedMatch && (
                    <span className="font-mono text-[10px] text-[#FF3B30]">
                      Blocked word masked as ***
                    </span>
                  )}
                </div>
                <textarea
                  id="test-tip-message"
                  rows={2}
                  value={tipMessage}
                  onChange={(e) => setTipMessage(e.target.value)}
                  placeholder="Clutch 1v4! Keep grinding"
                  className="w-full resize-none rounded-xl border border-white/10 bg-[#050507] px-3 py-2.5 text-sm text-[#F4F4F5] placeholder-[#8E8E98]/50 focus:border-[#CCFF00]/60 focus:outline-none"
                />
              </div>

              {/* Optional Chaos FX Picker */}
              <div>
                <span className="mb-2 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                  Attach Screen Chaos FX (Optional)
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedChaosFx(null)}
                    aria-pressed={effectiveChaosFx === null}
                    className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs transition-all ${
                      effectiveChaosFx === null
                        ? 'border-[#CCFF00] bg-[#CCFF00]/15 font-semibold text-[#CCFF00]'
                        : 'border-white/10 bg-[#050507] text-[#8E8E98] hover:text-[#F4F4F5]'
                    }`}
                  >
                    None
                  </button>

                  {CHAOS_FX_META.map((fx) => {
                    const isAllowed = Boolean(alertConfig.enabledChaosFx[fx.id])
                    const isSelected = effectiveChaosFx === fx.id
                    return (
                      <button
                        key={fx.id}
                        type="button"
                        disabled={!isAllowed}
                        onClick={() => setSelectedChaosFx(fx.id)}
                        aria-pressed={isSelected}
                        className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs transition-all ${
                          !isAllowed
                            ? 'cursor-not-allowed border-white/[0.06] bg-[#050507]/40 text-[#8E8E98]/40 line-through'
                            : isSelected
                              ? 'border-[#8B5CF6] bg-[#8B5CF6]/20 font-semibold text-[#F4F4F5]'
                              : 'border-white/10 bg-[#050507] text-[#8E8E98] hover:border-white/25 hover:text-[#F4F4F5]'
                        }`}
                      >
                        {fx.shortLabel}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Dispatch Readiness Summary */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#050507] px-3 py-2 font-mono text-[11px]">
                <span className="text-[#8E8E98]">
                  {alertConfig.ttsEnabled && parsedTestAmount >= alertConfig.ttsMinInr
                    ? 'TTS readout active for this tip'
                    : alertConfig.ttsEnabled
                      ? `Chime only (below ₹${alertConfig.ttsMinInr} TTS min)`
                      : 'TTS muted globally'}
                </span>
                <span
                  className={
                    alertConfig.requireApproval
                      ? 'text-[#8B5CF6]'
                      : 'text-[#CCFF00]'
                  }
                >
                  {alertConfig.requireApproval
                    ? 'Routes to Moderation Queue'
                    : 'Direct OBS Broadcast'}
                </span>
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#CCFF00] px-4 py-3 text-sm font-bold text-[#050507] shadow-[0_0_26px_-6px_rgba(204,255,0,0.55)] transition-all hover:bg-[#d8ff33]"
              >
                <Send className="h-4 w-4 stroke-[2.2]" />
                <span>
                  {alertConfig.requireApproval
                    ? 'Queue Test Tip for Moderation'
                    : 'Fire Test Tip'}
                </span>
              </button>
            </form>
          </div>

          {/* Moderation Queue */}
          <div
            className={`obsidian-card rounded-2xl p-5 sm:p-6 ${
              alertConfig.requireApproval ? 'border-[#8B5CF6]/35' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                    alertConfig.requireApproval
                      ? 'border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#8B5CF6]'
                      : 'border-white/10 bg-[#050507] text-[#8E8E98]'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-base font-bold text-[#F4F4F5]">
                      Moderation Queue
                    </h3>
                    <span className="rounded-full border border-white/15 bg-[#050507] px-2 py-0.5 font-mono text-[10px] font-bold text-[#CCFF00]">
                      {pendingQueue.length}
                    </span>
                  </div>
                  <p className="text-xs text-[#8E8E98]">
                    Hold incoming tips for manual approval before hitting OBS
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={alertConfig.requireApproval}
                onClick={() =>
                  updateAlertConfig({
                    requireApproval: !alertConfig.requireApproval,
                  })
                }
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-xs font-semibold transition-all ${
                  alertConfig.requireApproval
                    ? 'border-[#8B5CF6] bg-[#8B5CF6] text-white shadow-[0_0_20px_-6px_rgba(139,92,246,0.75)]'
                    : 'border-white/15 bg-[#050507] text-[#8E8E98] hover:text-[#F4F4F5]'
                }`}
              >
                <span>Require Approval: {alertConfig.requireApproval ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {pendingQueue.length > 0 ? (
                pendingQueue.map((item) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl border border-[#8B5CF6]/35 bg-[#050507] p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-display text-sm font-bold text-[#F4F4F5]">
                          {item.viewerName}
                        </span>
                        <span className="rounded-md bg-[#CCFF00]/15 px-2 py-0.5 font-mono text-xs font-bold text-[#CCFF00]">
                          ₹{item.amountInr}
                        </span>
                        {item.chaosFx && (
                          <span className="rounded-md border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#8B5CF6]">
                            {item.chaosFx}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[10px] text-[#8E8E98]">
                        {formatClockTime(item.createdAt)}
                      </span>
                    </div>

                    <p className="mt-2 rounded-lg border border-white/[0.06] bg-[#0C0C10] px-3 py-2 text-xs text-[#F4F4F5]">
                      {item.message || 'No message attached.'}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => approveQueuedTip(item.id)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#CCFF00] px-3 py-2 font-mono text-xs font-bold text-[#050507] transition-colors hover:bg-[#d8ff33]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Approve (Send to OBS)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => rejectQueuedTip(item.id)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#FF3B30]/45 bg-[#FF3B30]/10 px-3 py-2 font-mono text-xs font-semibold text-[#FF3B30] transition-colors hover:bg-[#FF3B30] hover:text-white"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-white/10 bg-[#050507]/70 p-4 text-center">
                  <p className="font-mono text-xs text-[#8E8E98]">
                    {alertConfig.requireApproval
                      ? 'Queue clear. Fire a test tip above to inspect & approve before OBS.'
                      : 'Require Approval is OFF — tips broadcast immediately to OBS.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Live Mini OBS Preview + Recent Alert Activity Log */}
        <div className="min-w-0 space-y-6 xl:col-span-6">
          {/* Live Mini OBS Preview */}
          <div className="obsidian-card rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-2.5">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    activeAlert
                      ? 'animate-pulse bg-[#CCFF00]'
                      : isPanicMode
                        ? 'animate-pulse bg-[#FF3B30]'
                        : 'bg-white/30'
                  }`}
                />
                <div>
                  <h3 className="font-display text-base font-bold text-[#F4F4F5]">
                    Live Mini OBS Preview
                  </h3>
                  <p className="text-xs text-[#8E8E98]">
                    Real-time mirror of /overlay (theme: {activeTheme.name})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {activeAlert && (
                  <button
                    type="button"
                    onClick={clearActiveAlert}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#FF3B30]/45 bg-[#FF3B30]/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#FF3B30] transition-colors hover:bg-[#FF3B30] hover:text-white"
                  >
                    <Ban className="h-3 w-3" />
                    <span>Dismiss Alert</span>
                  </button>
                )}
                <a
                  href="/overlay"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#050507] px-2.5 py-1 font-mono text-[11px] text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/50 hover:text-[#CCFF00]"
                >
                  <span>Full /overlay</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {isPanicMode && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#FF3B30]/45 bg-[#FF3B30]/10 px-3 py-2 font-mono text-xs text-[#FF3B30]">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>
                  Privacy Panic Mode active — new alerts are paused until Safe Mode is
                  exited.
                </span>
              </div>
            )}

            <div className="mt-4 flex min-h-[215px] aspect-video w-full flex-col overflow-hidden rounded-xl border border-white/[0.1] bg-[#050507] sm:min-h-0">
              <OverlayCanvasStage
                compact
                transparentMode={false}
                enableAudioOnAlert={false}
              />
            </div>

            {/* Live Overlay Sync Telemetry */}
            <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-white/[0.06] bg-[#050507] p-3 font-mono text-[11px] sm:grid-cols-3">
              <div className="flex items-center justify-between gap-2 sm:block">
                <span className="text-[#8E8E98]">Active Scene</span>
                <p className="font-semibold uppercase text-[#F4F4F5]">
                  {overlayConfig.activeScene}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 sm:block">
                <span className="text-[#8E8E98]">Goal Bar Live</span>
                <p className="font-semibold text-[#CCFF00]">
                  ₹{overlayConfig.widgets.goalBar.currentInr.toLocaleString('en-IN')} ({goalPct}%)
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 sm:block">
                <span className="text-[#8E8E98]">Hype Meter</span>
                <p className="font-semibold text-[#8B5CF6]">
                  {overlayConfig.widgets.hypeMeter.level}%
                </p>
              </div>
            </div>
          </div>

          {/* Recent Alert Activity Log */}
          <div className="obsidian-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#F4F4F5]">
                  Recent Alert Activity
                </h3>
                <p className="text-xs text-[#8E8E98]">
                  Dispatched UPI tips synced across Studio &amp; OBS tabs
                </p>
              </div>
              <span className="rounded-full border border-white/10 bg-[#050507] px-2.5 py-0.5 font-mono text-[11px] text-[#8E8E98]">
                {recentAlerts.length} logged
              </span>
            </div>

            <div className="mt-4 max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
              {recentAlerts.length > 0 ? (
                recentAlerts.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-white/[0.08] bg-[#050507] p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-display text-sm font-bold text-[#F4F4F5]">
                          {item.viewerName}
                        </span>
                        <span className="rounded bg-[#CCFF00]/15 px-2 py-0.5 font-mono text-xs font-bold text-[#CCFF00]">
                          ₹{item.amountInr}
                        </span>
                      </div>

                      <span className="font-mono text-[10px] text-[#8E8E98]">
                        {formatClockTime(item.createdAt)}
                      </span>
                    </div>

                    {item.message && (
                      <p className="mt-1.5 text-xs leading-relaxed text-[#F4F4F5]/90">
                        &ldquo;{item.message}&rdquo;
                      </p>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                      <span className="rounded border border-white/10 bg-[#0C0C10] px-2 py-0.5 uppercase text-[#8E8E98]">
                        {item.animationStyle}
                      </span>
                      {item.ttsSpoken && (
                        <span className="inline-flex items-center gap-1 rounded border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-2 py-0.5 text-[#8B5CF6]">
                          <Volume2 className="h-2.5 w-2.5" />
                          <span>TTS</span>
                        </span>
                      )}
                      {item.chaosFx && (
                        <span className="inline-flex items-center gap-1 rounded border border-[#FF3B30]/40 bg-[#FF3B30]/15 px-2 py-0.5 uppercase text-[#FF3B30]">
                          <Sparkles className="h-2.5 w-2.5" />
                          <span>{item.chaosFx}</span>
                        </span>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-white/10 bg-[#050507]/70 p-5 text-center">
                  <p className="font-mono text-xs text-[#8E8E98]">
                    No alerts dispatched yet. Fire a test tip on the left to watch it
                    trigger in the Mini OBS Preview and /overlay!
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
