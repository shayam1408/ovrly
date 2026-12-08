import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowDown,
  Clock,
  Crown,
  ExternalLink,
  IndianRupee,
  MessageSquare,
  MonitorPlay,
  Pause,
  Pin,
  PinOff,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Tv,
  User,
  X,
  Zap,
} from 'lucide-react'
import { OverlayCanvasStage } from '../components/overlay/OverlayCanvasStage'
import { useStudio } from '../context/useStudio'
import type {
  ChatMessageItem,
  ChatPlatform,
  ChatViewerBadge,
} from '../types/studio'

type PlatformFilter = 'All' | ChatPlatform
type ComposerBadgeOption = 'NONE' | ChatViewerBadge

const PLATFORMS: ChatPlatform[] = ['YouTube', 'Twitch', 'Kick']
const COMPOSER_BADGES: ComposerBadgeOption[] = ['NONE', 'MOD', 'VIP', 'TIPPER']

interface PlatformStyleMeta {
  shortCode: 'YT' | 'TW' | 'KICK'
  label: ChatPlatform
  Icon: typeof MonitorPlay
  dotClass: string
  badgeClass: string
  filterActiveClass: string
  filterInactiveClass: string
  spotlightBorder: string
  spotlightGlow: string
}

const PLATFORM_META: Record<ChatPlatform, PlatformStyleMeta> = {
  YouTube: {
    shortCode: 'YT',
    label: 'YouTube',
    Icon: MonitorPlay,
    dotClass: 'bg-[#FF3B30]',
    badgeClass: 'border-[#FF3B30]/45 bg-[#FF3B30]/15 text-[#FF3B30]',
    filterActiveClass:
      'border-[#FF3B30]/80 bg-[#FF3B30] text-white font-bold shadow-[0_0_20px_-6px_rgba(255,59,48,0.65)]',
    filterInactiveClass:
      'border-white/10 bg-[#050507] text-[#8E8E98] hover:border-[#FF3B30]/45 hover:text-[#FF3B30]',
    spotlightBorder: 'rgba(255, 59, 48, 0.45)',
    spotlightGlow: 'rgba(255, 59, 48, 0.22)',
  },
  Twitch: {
    shortCode: 'TW',
    label: 'Twitch',
    Icon: Tv,
    dotClass: 'bg-[#8B5CF6]',
    badgeClass: 'border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#C4B5FD]',
    filterActiveClass:
      'border-[#8B5CF6]/80 bg-[#8B5CF6] text-white font-bold shadow-[0_0_20px_-6px_rgba(139,92,246,0.65)]',
    filterInactiveClass:
      'border-white/10 bg-[#050507] text-[#8E8E98] hover:border-[#8B5CF6]/45 hover:text-[#C4B5FD]',
    spotlightBorder: 'rgba(139, 92, 246, 0.48)',
    spotlightGlow: 'rgba(139, 92, 246, 0.24)',
  },
  Kick: {
    shortCode: 'KICK',
    label: 'Kick',
    Icon: Zap,
    dotClass: 'bg-[#CCFF00]',
    badgeClass: 'border-[#CCFF00]/45 bg-[#CCFF00]/15 text-[#CCFF00]',
    filterActiveClass:
      'border-[#CCFF00]/80 bg-[#CCFF00] text-[#050507] font-bold shadow-[0_0_20px_-6px_rgba(204,255,0,0.55)]',
    filterInactiveClass:
      'border-white/10 bg-[#050507] text-[#8E8E98] hover:border-[#CCFF00]/45 hover:text-[#CCFF00]',
    spotlightBorder: 'rgba(204, 255, 0, 0.45)',
    spotlightGlow: 'rgba(204, 255, 0, 0.2)',
  },
}

const ROLE_BADGE_META: Record<
  ChatViewerBadge,
  { Icon: typeof Shield; className: string }
> = {
  MOD: {
    Icon: Shield,
    className: 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300',
  },
  VIP: {
    Icon: Crown,
    className: 'border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#C4B5FD]',
  },
  TIPPER: {
    Icon: IndianRupee,
    className: 'border-[#CCFF00]/45 bg-[#CCFF00]/15 text-[#CCFF00]',
  },
}

function PlatformPill({
  platform,
  compact = false,
}: {
  platform: ChatPlatform
  compact?: boolean
}) {
  const meta = PLATFORM_META[platform]
  const Icon = meta.Icon
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-md border font-mono font-bold uppercase tracking-wider ${meta.badgeClass} ${
        compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'
      }`}
    >
      <Icon className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
      <span>{meta.shortCode}</span>
    </span>
  )
}

function ViewerRoleBadge({ badge }: { badge: ChatViewerBadge }) {
  const meta = ROLE_BADGE_META[badge]
  const Icon = meta.Icon
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${meta.className}`}
    >
      <Icon className="h-2.5 w-2.5" />
      <span>{badge}</span>
    </span>
  )
}

export function MultiChatPage() {
  const {
    isPanicMode,
    lastChannelSyncAt,
    chatMessages,
    pinnedChatMessage,
    obsChatBoxEnabled,
    chatSimulating,
    slowModeEnabled,
    spamFilterEnabled,
    setObsChatBoxEnabled,
    setChatSimulating,
    setSlowModeEnabled,
    setSpamFilterEnabled,
    sendChatMessage,
    pinChatMessage,
    unpinChatMessage,
    clearChatFeed,
    pingOverlayChannel,
    pushToast,
  } = useStudio()

  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('All')
  const [searchQuery, setSearchQuery] = useState('')

  // Manual Message Composer state
  const [composerPlatform, setComposerPlatform] =
    useState<ChatPlatform>('YouTube')
  const [composerUsername, setComposerUsername] = useState('Streamer_OP')
  const [composerBadge, setComposerBadge] =
    useState<ComposerBadgeOption>('NONE')
  const [composerMessage, setComposerMessage] = useState('')

  // Feed scroll tracking
  const feedScrollRef = useRef<HTMLDivElement | null>(null)
  const shouldStickToBottomRef = useRef(true)
  const [showJumpToLatest, setShowJumpToLatest] = useState(false)

  const platformCounts = useMemo(() => {
    const counts: Record<PlatformFilter, number> = {
      All: chatMessages.length,
      YouTube: 0,
      Twitch: 0,
      Kick: 0,
    }
    for (const msg of chatMessages) {
      counts[msg.platform] += 1
    }
    return counts
  }, [chatMessages])

  const filteredMessages = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return chatMessages.filter((msg) => {
      if (platformFilter !== 'All' && msg.platform !== platformFilter) {
        return false
      }
      if (!query) return true
      return (
        msg.username.toLowerCase().includes(query) ||
        msg.message.toLowerCase().includes(query)
      )
    })
  }, [chatMessages, platformFilter, searchQuery])

  const syncTimeLabel = lastChannelSyncAt
    ? new Date(lastChannelSyncAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      })
    : 'Ready'

  useEffect(() => {
    const el = feedScrollRef.current
    if (!el || !shouldStickToBottomRef.current) return
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [filteredMessages.length])

  const handleFeedScroll = () => {
    const el = feedScrollRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    const nearBottom = distanceFromBottom < 48
    shouldStickToBottomRef.current = nearBottom
    setShowJumpToLatest(!nearBottom && filteredMessages.length > 0)
  }

  const handleJumpToLatest = () => {
    const el = feedScrollRef.current
    if (!el) return
    shouldStickToBottomRef.current = true
    setShowJumpToLatest(false)
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }

  const handleToggleSimulate = () => {
    const next = !chatSimulating
    setChatSimulating(next)
    pushToast(
      next ? 'Live Chat Simulator started' : 'Live Chat Simulator paused',
      next
        ? `Dripping realistic YT, Twitch & Kick messages every ${
            slowModeEnabled ? '4.2s' : '2.5s'
          }.`
        : 'Incoming simulated chat drip paused.',
      next ? 'lime' : 'neutral',
    )
  }

  const handleToggleSpamFilter = () => {
    const next = !spamFilterEnabled
    setSpamFilterEnabled(next)
    pushToast(
      next ? 'Spam Filter enabled' : 'Spam Filter disabled',
      next
        ? 'External URLs (http/www) are blocked from chat.'
        : 'Link filtering is temporarily disabled.',
      next ? 'lime' : 'neutral',
    )
  }

  const handleToggleSlowMode = () => {
    const next = !slowModeEnabled
    setSlowModeEnabled(next)
    pushToast(
      next ? 'Slow Mode enabled' : 'Slow Mode disabled',
      next
        ? 'Chat drip pace throttled to 4.2s intervals.'
        : 'Standard real-time chat pace restored (2.5s).',
      next ? 'violet' : 'neutral',
    )
  }

  const handleSendComposerMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const cleanMsg = composerMessage.trim()
    if (!cleanMsg) {
      pushToast(
        'Enter a message first',
        'Type something in the composer to post into unified chat.',
        'neutral',
      )
      return
    }

    const badges: ChatViewerBadge[] =
      composerBadge === 'NONE' ? [] : [composerBadge]

    const sent = sendChatMessage({
      platform: composerPlatform,
      username: composerUsername.trim() || 'Streamer_OP',
      message: cleanMsg,
      badges,
    })

    if (sent) {
      shouldStickToBottomRef.current = true
      setShowJumpToLatest(false)
      setComposerMessage('')
    }
  }

  const handlePinRowToggle = (msg: ChatMessageItem) => {
    if (pinnedChatMessage?.id === msg.id) {
      unpinChatMessage()
    } else {
      pinChatMessage(msg)
    }
  }

  const hasActiveFilters =
    platformFilter !== 'All' || searchQuery.trim().length > 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* 1. Top Command & Filter Bar */}
      <section className="obsidian-card relative overflow-hidden rounded-2xl p-4 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 -top-20 h-52 w-52 rounded-full bg-[#CCFF00]/[0.06] blur-3xl"
        />

        <div className="relative flex flex-col gap-4 border-b border-white/[0.08] pb-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CCFF00]/40 bg-[#CCFF00]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#CCFF00]">
                <MessageSquare className="h-3 w-3" />
                <span>Unified Multi-Chat</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#F4F4F5]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    chatSimulating
                      ? 'animate-pulse bg-[#CCFF00]'
                      : 'bg-white/40'
                  }`}
                />
                <span>YT + TW + KICK • 3 Feeds</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#050507] px-2.5 py-0.5 font-mono text-[10px] text-[#8E8E98]">
                <Radio className="h-3 w-3 text-[#CCFF00]" />
                <span>Sync: {syncTimeLabel}</span>
              </span>
            </div>

            <h2 className="mt-3 font-display text-xl font-bold tracking-tight text-[#F4F4F5] sm:text-2xl">
              Multi-Platform Chat &amp; Pin to Screen
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#8E8E98] sm:text-sm">
              Read YouTube Live, Twitch, and Kick conversations in one unified
              feed. Pin standout viewer messages straight onto your OBS overlay
              or toggle a translucent live chat box.
            </p>
          </div>

          {/* Primary Real-Time Switches: Simulate Live Chat & OBS Chat Box */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:w-auto lg:shrink-0">
            <button
              type="button"
              onClick={handleToggleSimulate}
              aria-pressed={chatSimulating}
              className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                chatSimulating
                  ? 'border-[#CCFF00]/70 bg-[#CCFF00]/15 text-[#CCFF00] shadow-[0_0_24px_-8px_rgba(204,255,0,0.5)]'
                  : 'border-white/15 bg-[#050507] text-[#F4F4F5] hover:border-[#CCFF00]/45'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                    chatSimulating
                      ? 'border-[#CCFF00]/60 bg-[#CCFF00] text-[#050507]'
                      : 'border-white/10 bg-[#0C0C10] text-[#CCFF00]'
                  }`}
                >
                  {chatSimulating ? (
                    <Pause className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current" />
                  )}
                </span>
                <div className="min-w-0">
                  <span className="block truncate text-xs font-bold">
                    Simulate Live Chat
                  </span>
                  <span className="block truncate font-mono text-[10px] text-[#8E8E98]">
                    {chatSimulating
                      ? `Live drip (${slowModeEnabled ? '4.2s' : '2.5s'})`
                      : 'Tap to stream messages'}
                  </span>
                </div>
              </div>

              <span
                className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${
                  chatSimulating
                    ? 'bg-[#CCFF00] text-[#050507]'
                    : 'border border-white/10 bg-[#0C0C10] text-[#8E8E98]'
                }`}
              >
                {chatSimulating ? 'ON' : 'OFF'}
              </span>
            </button>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-[#050507] px-3.5 py-2.5">
              <div className="min-w-0">
                <span className="block truncate text-xs font-bold text-[#F4F4F5]">
                  OBS Chat Box
                </span>
                <span className="block truncate font-mono text-[10px] text-[#8E8E98]">
                  {obsChatBoxEnabled
                    ? 'Floating chat live on /overlay'
                    : 'Hidden on /overlay'}
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={obsChatBoxEnabled}
                aria-label="Toggle OBS Chat Box on /overlay"
                onClick={() => setObsChatBoxEnabled(!obsChatBoxEnabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] ${
                  obsChatBoxEnabled
                    ? 'border-[#CCFF00]/75 bg-[#CCFF00]'
                    : 'border-white/15 bg-[#0C0C10]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full transition-transform ${
                    obsChatBoxEnabled
                      ? 'translate-x-5.5 bg-[#050507]'
                      : 'translate-x-1 bg-[#8E8E98]'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {isPanicMode && (
          <div className="relative mt-4 flex items-center gap-2 rounded-xl border border-[#FF3B30]/45 bg-[#FF3B30]/10 px-3 py-2 font-mono text-xs text-[#FF3B30]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>
              Privacy Panic Mode active — pinned spotlight cards &amp; the OBS
              Chat Box are masked on /overlay until Safe Mode is exited.
            </span>
          </div>
        )}

        {/* Filter Pills, Search Input & Moderation Controls */}
        <div className="relative mt-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* Platform Filter Pills */}
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter chat feed by platform"
          >
            <button
              type="button"
              onClick={() => setPlatformFilter('All')}
              aria-pressed={platformFilter === 'All'}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs transition-all ${
                platformFilter === 'All'
                  ? 'border-[#F4F4F5]/75 bg-[#F4F4F5] font-bold text-[#050507]'
                  : 'border-white/10 bg-[#050507] text-[#8E8E98] hover:border-white/25 hover:text-[#F4F4F5]'
              }`}
            >
              <span>All</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
                  platformFilter === 'All'
                    ? 'bg-[#050507]/15 text-[#050507]'
                    : 'bg-white/[0.06] text-[#F4F4F5]'
                }`}
              >
                {platformCounts.All}
              </span>
            </button>

            {PLATFORMS.map((platform) => {
              const meta = PLATFORM_META[platform]
              const active = platformFilter === platform
              const Icon = meta.Icon
              return (
                <button
                  key={platform}
                  type="button"
                  onClick={() => setPlatformFilter(platform)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs transition-all ${
                    active ? meta.filterActiveClass : meta.filterInactiveClass
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{meta.label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
                      active
                        ? platform === 'Kick'
                          ? 'bg-[#050507]/15 text-[#050507]'
                          : 'bg-black/25 text-white'
                        : meta.badgeClass
                    }`}
                  >
                    {platformCounts[platform]}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Search Input + Spam Filter + Slow Mode + Clear Feed */}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative min-w-0 flex-1 sm:min-w-[210px] xl:w-64 xl:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8E98]" />
              <input
                type="search"
                aria-label="Search messages by username or text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search user or message…"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#050507] py-2 pl-9 pr-8 text-xs text-[#F4F4F5] placeholder-[#8E8E98]/60 focus:border-[#CCFF00]/60 focus:outline-none sm:text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#8E8E98] transition-colors hover:text-[#F4F4F5]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleSpamFilter}
                aria-pressed={spamFilterEnabled}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-mono text-[11px] font-semibold transition-all ${
                  spamFilterEnabled
                    ? 'border-[#CCFF00]/55 bg-[#CCFF00]/15 text-[#CCFF00]'
                    : 'border-white/10 bg-[#050507] text-[#8E8E98] hover:border-white/25 hover:text-[#F4F4F5]'
                }`}
                title="Block external links (http/www) from chat"
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Spam Filter</span>
                <span className="rounded bg-black/30 px-1 py-0.5 text-[9px]">
                  {spamFilterEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleSlowMode}
                aria-pressed={slowModeEnabled}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-mono text-[11px] font-semibold transition-all ${
                  slowModeEnabled
                    ? 'border-[#8B5CF6]/65 bg-[#8B5CF6]/20 text-[#C4B5FD]'
                    : 'border-white/10 bg-[#050507] text-[#8E8E98] hover:border-white/25 hover:text-[#F4F4F5]'
                }`}
                title="Throttle simulated chat pace"
              >
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>Slow Mode</span>
                <span className="rounded bg-black/30 px-1 py-0.5 text-[9px]">
                  {slowModeEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={clearChatFeed}
                disabled={chatMessages.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#050507] px-3 py-2 font-mono text-[11px] font-semibold text-[#8E8E98] transition-colors hover:border-[#FF3B30]/50 hover:bg-[#FF3B30]/10 hover:text-[#FF3B30] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" />
                <span>Clear Feed</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2 & 3. Main Workspace: Unified Chat Feed (7 cols) + Pinned Spotlight & OBS Preview (5 cols) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* 2. Unified Chat Feed + Pin to Screen + Manual Composer (Left Column, 7 cols on lg) */}
        <div className="obsidian-card flex min-w-0 flex-col overflow-hidden rounded-2xl p-4 sm:p-5 lg:col-span-7">
          {/* Feed Top Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#CCFF00]/35 bg-[#CCFF00]/10 font-mono text-xs font-bold text-[#CCFF00]">
                01
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-bold text-[#F4F4F5] sm:text-lg">
                    Unified Live Chat Feed
                  </h3>
                  <span className="rounded-full border border-white/10 bg-[#050507] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#8E8E98]">
                    {filteredMessages.length}
                    {hasActiveFilters ? ` / ${chatMessages.length}` : ''} msgs
                  </span>
                </div>
                <p className="truncate text-xs text-[#8E8E98]">
                  Click <span className="text-[#CCFF00]">Pin to Screen</span> on
                  any message to spotlight it on OBS
                </p>
              </div>
            </div>

            {chatSimulating && (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#CCFF00]/40 bg-[#CCFF00]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#CCFF00]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#CCFF00]" />
                <span>Dripping Live</span>
              </span>
            )}
          </div>

          {/* Scrollable Message Stream */}
          <div className="relative mt-4">
            <div
              ref={feedScrollRef}
              onScroll={handleFeedScroll}
              className="max-h-[460px] min-h-[290px] space-y-2.5 overflow-y-auto pr-1"
            >
              {filteredMessages.length === 0 ? (
                <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#050507]/70 p-6 text-center">
                  <MessageSquare className="h-7 w-7 text-[#8E8E98]/60" />
                  <p className="mt-2.5 font-display text-sm font-bold text-[#F4F4F5]">
                    {chatMessages.length === 0
                      ? 'Chat feed is empty'
                      : 'No messages match your filters'}
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-[#8E8E98]">
                    {chatMessages.length === 0
                      ? 'Start the Live Chat Simulator or post a test message using the composer below.'
                      : 'Try switching back to All platforms or clearing your search query.'}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    {chatMessages.length === 0 ? (
                      <button
                        type="button"
                        onClick={handleToggleSimulate}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#CCFF00] px-3.5 py-2 font-mono text-xs font-bold text-[#050507] transition-colors hover:bg-[#d8ff33]"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Simulate Live Chat</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setPlatformFilter('All')
                          setSearchQuery('')
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0C0C10] px-3.5 py-2 font-mono text-xs font-semibold text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/50 hover:text-[#CCFF00]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reset Filters</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {filteredMessages.map((msg) => {
                    const isPinned = pinnedChatMessage?.id === msg.id
                    return (
                      <motion.article
                        key={msg.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        transition={{ duration: 0.18 }}
                        className={`rounded-xl border p-3 transition-colors sm:p-3.5 ${
                          isPinned
                            ? 'border-[#CCFF00]/65 bg-[#CCFF00]/[0.07] shadow-[0_0_24px_-12px_rgba(204,255,0,0.45)]'
                            : 'border-white/[0.08] bg-[#050507] hover:border-white/15'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <PlatformPill platform={msg.platform} />

                            {msg.badges.map((badge) => (
                              <ViewerRoleBadge key={badge} badge={badge} />
                            ))}

                            <span className="max-w-[155px] truncate font-display text-xs font-bold text-[#F4F4F5] sm:max-w-none sm:text-sm">
                              {msg.username}
                            </span>

                            <span className="font-mono text-[10px] tabular-nums text-[#8E8E98]">
                              {msg.timestampLabel}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handlePinRowToggle(msg)}
                            aria-pressed={isPinned}
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[10px] font-semibold transition-all ${
                              isPinned
                                ? 'border-[#CCFF00] bg-[#CCFF00] font-bold text-[#050507] shadow-[0_0_16px_-4px_rgba(204,255,0,0.65)] hover:bg-[#d8ff33]'
                                : 'border-white/15 bg-[#0C0C10] text-[#F4F4F5] hover:border-[#CCFF00]/60 hover:bg-[#CCFF00]/10 hover:text-[#CCFF00]'
                            }`}
                          >
                            {isPinned ? (
                              <>
                                <PinOff className="h-3 w-3 stroke-[2.2]" />
                                <span>Pinned • Unpin</span>
                              </>
                            ) : (
                              <>
                                <Pin className="h-3 w-3" />
                                <span>Pin to Screen</span>
                              </>
                            )}
                          </button>
                        </div>

                        <p className="mt-2 break-words text-xs leading-relaxed text-[#F4F4F5]/95 sm:text-sm">
                          {msg.message}
                        </p>
                      </motion.article>
                    )
                  })}
                </AnimatePresence>
              )}
            </div>

            {showJumpToLatest && filteredMessages.length > 0 && (
              <button
                type="button"
                onClick={handleJumpToLatest}
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-[#CCFF00]/55 bg-[#0C0C10]/95 px-3 py-1.5 font-mono text-[10px] font-bold text-[#CCFF00] shadow-lg backdrop-blur-md transition-colors hover:bg-[#CCFF00] hover:text-[#050507]"
              >
                <ArrowDown className="h-3 w-3" />
                <span>Jump to latest</span>
              </button>
            )}
          </div>

          {/* Manual Message Composer */}
          <form
            onSubmit={handleSendComposerMessage}
            className="mt-4 space-y-3 rounded-xl border border-white/[0.08] bg-[#050507] p-3.5 sm:p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                Manual Message Composer
              </span>
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                {spamFilterEnabled && (
                  <span className="rounded border border-[#CCFF00]/30 bg-[#CCFF00]/10 px-1.5 py-0.5 text-[#CCFF00]">
                    Links Blocked
                  </span>
                )}
                {slowModeEnabled && (
                  <span className="rounded border border-[#8B5CF6]/35 bg-[#8B5CF6]/15 px-1.5 py-0.5 text-[#C4B5FD]">
                    Slow Mode
                  </span>
                )}
              </div>
            </div>

            {/* Platform Select + Username Input */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
              <div className="min-w-0 sm:col-span-7">
                <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                  Platform
                </span>
                <div
                  className="flex flex-wrap gap-1.5"
                  role="group"
                  aria-label="Composer target platform"
                >
                  {PLATFORMS.map((platform) => {
                    const meta = PLATFORM_META[platform]
                    const selected = composerPlatform === platform
                    const Icon = meta.Icon
                    return (
                      <button
                        key={platform}
                        type="button"
                        onClick={() => setComposerPlatform(platform)}
                        aria-pressed={selected}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-xs transition-all ${
                          selected
                            ? meta.filterActiveClass
                            : 'border-white/10 bg-[#0C0C10] text-[#8E8E98] hover:border-white/25 hover:text-[#F4F4F5]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{meta.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="min-w-0 sm:col-span-5">
                <label
                  htmlFor="multichat-composer-username"
                  className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]"
                >
                  Username
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8E98]" />
                  <input
                    id="multichat-composer-username"
                    type="text"
                    value={composerUsername}
                    onChange={(e) => setComposerUsername(e.target.value)}
                    placeholder="Streamer_OP"
                    className="w-full min-w-0 rounded-lg border border-white/10 bg-[#0C0C10] py-1.5 pl-8 pr-3 font-mono text-xs text-[#F4F4F5] placeholder-[#8E8E98]/50 focus:border-[#CCFF00]/60 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Optional Viewer Role Badge Toggle */}
            <div>
              <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                Viewer Badge
              </span>
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Composer optional badge"
              >
                {COMPOSER_BADGES.map((badgeOption) => {
                  const selected = composerBadge === badgeOption
                  return (
                    <button
                      key={badgeOption}
                      type="button"
                      onClick={() => setComposerBadge(badgeOption)}
                      aria-pressed={selected}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-all ${
                        selected
                          ? badgeOption === 'NONE'
                            ? 'border-[#F4F4F5]/75 bg-[#F4F4F5] text-[#050507]'
                            : badgeOption === 'MOD'
                              ? 'border-emerald-400 bg-emerald-400 text-[#050507]'
                              : badgeOption === 'VIP'
                                ? 'border-[#8B5CF6] bg-[#8B5CF6] text-white'
                                : 'border-[#CCFF00] bg-[#CCFF00] text-[#050507]'
                          : 'border-white/10 bg-[#0C0C10] text-[#8E8E98] hover:border-white/25 hover:text-[#F4F4F5]'
                      }`}
                    >
                      <span>{badgeOption}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Message Input + Send */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                aria-label="Compose chat message"
                value={composerMessage}
                onChange={(e) => setComposerMessage(e.target.value)}
                placeholder="Type a message to inject into live chat…"
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0C0C10] px-3.5 py-2.5 text-xs text-[#F4F4F5] placeholder-[#8E8E98]/55 focus:border-[#CCFF00]/60 focus:outline-none sm:text-sm"
              />
              <button
                type="submit"
                className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#CCFF00] px-4 py-2.5 font-mono text-xs font-bold text-[#050507] shadow-[0_0_22px_-6px_rgba(204,255,0,0.6)] transition-all hover:bg-[#d8ff33] sm:w-auto"
              >
                <Send className="h-3.5 w-3.5 stroke-[2.2]" />
                <span>Send</span>
              </button>
            </div>
          </form>
        </div>

        {/* 3. Pinned Spotlight & Live OBS Preview (Right Sticky Column, 5 cols on lg) */}
        <aside className="min-w-0 space-y-5 lg:sticky lg:top-24 lg:col-span-5">
          {/* Active Spotlight Card */}
          <div className="obsidian-card relative overflow-hidden rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    pinnedChatMessage
                      ? 'animate-pulse bg-[#CCFF00]'
                      : 'bg-white/25'
                  }`}
                />
                <div className="min-w-0">
                  <h3 className="truncate font-display text-sm font-bold text-[#F4F4F5] sm:text-base">
                    Active Screen Spotlight
                  </h3>
                  <p className="truncate text-[11px] text-[#8E8E98]">
                    Pinned quote card synced to /overlay
                  </p>
                </div>
              </div>

              {pinnedChatMessage && (
                <button
                  type="button"
                  onClick={unpinChatMessage}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#FF3B30]/50 bg-[#FF3B30]/15 px-2.5 py-1 font-mono text-[11px] font-bold text-[#FF3B30] transition-colors hover:bg-[#FF3B30] hover:text-white"
                >
                  <PinOff className="h-3 w-3" />
                  <span>Unpin</span>
                </button>
              )}
            </div>

            <div className="mt-3.5">
              <AnimatePresence mode="wait">
                {pinnedChatMessage ? (
                  <motion.div
                    key={pinnedChatMessage.id}
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.2 }}
                    style={{
                      borderColor:
                        PLATFORM_META[pinnedChatMessage.platform]
                          .spotlightBorder,
                      boxShadow: `0 0 36px -16px ${
                        PLATFORM_META[pinnedChatMessage.platform].spotlightGlow
                      }`,
                    }}
                    className="relative overflow-hidden rounded-xl border bg-[#050507] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <PlatformPill platform={pinnedChatMessage.platform} />
                        {pinnedChatMessage.badges.map((badge) => (
                          <ViewerRoleBadge key={badge} badge={badge} />
                        ))}
                        <span className="truncate font-display text-sm font-bold text-[#F4F4F5]">
                          {pinnedChatMessage.username}
                        </span>
                      </div>

                      <span className="font-mono text-[10px] tabular-nums text-[#8E8E98]">
                        {pinnedChatMessage.timestampLabel}
                      </span>
                    </div>

                    <blockquote className="mt-3 break-words rounded-lg border border-white/[0.07] bg-[#0C0C10] px-3.5 py-3 text-sm font-medium leading-relaxed text-[#F4F4F5]">
                      &ldquo;{pinnedChatMessage.message}&rdquo;
                    </blockquote>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="inline-flex items-center gap-1.5 text-[#CCFF00]">
                        <Sparkles className="h-3 w-3" />
                        <span>Spotlight Active on OBS</span>
                      </span>
                      <button
                        type="button"
                        onClick={unpinChatMessage}
                        className="text-[#8E8E98] underline underline-offset-4 transition-colors hover:text-[#FF3B30]"
                      >
                        Remove from screen
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty-spotlight"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="rounded-xl border border-dashed border-white/10 bg-[#050507]/75 p-5 text-center"
                  >
                    <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#0C0C10] text-[#8E8E98]">
                      <Pin className="h-4 w-4" />
                    </div>
                    <p className="mt-2.5 font-display text-sm font-bold text-[#F4F4F5]">
                      No Message Pinned
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#8E8E98]">
                      Click{' '}
                      <span className="font-mono font-semibold text-[#CCFF00]">
                        Pin to Screen
                      </span>{' '}
                      on any chat message in the feed to display a spotlight
                      quote card on your stream.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Live 16:9 OBS Stage Preview */}
          <div className="obsidian-card overflow-hidden rounded-2xl p-4 sm:p-5">
            {/* Obsidian Browser-Source Frame Top Chrome */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#050507] px-3 py-2">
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
                <button
                  type="button"
                  onClick={pingOverlayChannel}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-[#0C0C10] text-[#8E8E98] transition-colors hover:border-[#CCFF00]/45 hover:text-[#CCFF00]"
                  title="Ping BroadcastChannel"
                  aria-label="Ping BroadcastChannel"
                >
                  <RefreshCw className="h-3 w-3" />
                </button>
                <a
                  href="/overlay"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-[#0C0C10] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/55 hover:text-[#CCFF00]"
                >
                  <span>Open /overlay</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {/* 16:9 Stage Frame */}
            <div className="mt-3 flex min-h-[215px] aspect-video w-full flex-col overflow-hidden rounded-xl border border-white/[0.1] bg-[#050507] sm:min-h-0">
              <OverlayCanvasStage
                compact
                transparentMode={false}
                enableAudioOnAlert={false}
              />
            </div>

            {/* Live Chat Overlay Telemetry Strip */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#050507] px-3 py-2 font-mono text-[11px]">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                    obsChatBoxEnabled
                      ? 'border-[#CCFF00]/45 bg-[#CCFF00]/10 text-[#CCFF00]'
                      : 'border-white/10 bg-[#0C0C10] text-[#8E8E98]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      obsChatBoxEnabled ? 'bg-[#CCFF00]' : 'bg-white/25'
                    }`}
                  />
                  <span>
                    OBS Chat Box: {obsChatBoxEnabled ? 'ON' : 'OFF'}
                  </span>
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                    pinnedChatMessage
                      ? 'border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#C4B5FD]'
                      : 'border-white/10 bg-[#0C0C10] text-[#8E8E98]'
                  }`}
                >
                  <Pin className="h-2.5 w-2.5" />
                  <span>
                    Spotlight: {pinnedChatMessage ? 'ACTIVE' : 'NONE'}
                  </span>
                </span>
              </div>

              {isPanicMode && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#FF3B30]">
                  <ShieldAlert className="h-3 w-3" />
                  <span>PANIC SHIELD</span>
                </span>
              )}
            </div>
          </div>
        </aside>
      </section>
    </motion.div>
  )
}
