import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { READINESS_CHECKLIST, type ExpansionSuiteId } from '../data/modules'
import { ROADMAP_ITEMS } from '../data/roadmap'
import { DEFAULT_SOUNDBOX_PADS } from '../data/soundbox'
import {
  DEFAULT_COUNTER_STATE,
  DEFAULT_MULTISTREAM_CONFIG,
  DEFAULT_SCHEDULE_SLOTS,
  INITIAL_CHAT_MESSAGES,
  SIMULATED_CHAT_POOL,
  TRIVIA_BANK,
} from '../data/step4Seeds'
import {
  buildShareableOverlayUrl,
  DEFAULT_ALERT_CONFIG,
  DEFAULT_OVERLAY_CONFIG,
  parseOverlayQueryOverrides,
} from '../data/themes'
import type {
  ActiveSoundboxEvent,
  ActiveTriviaState,
  AlertConfig,
  ChatMessageItem,
  ChatPlatform,
  ChatViewerBadge,
  ClipLogItem,
  ClipTag,
  CounterWidgetState,
  CreateCustomPadInput,
  MultistreamConfig,
  MultistreamPlatformId,
  OverlayConfig,
  ScheduleSlotItem,
  SoundboxPad,
  SubmitTipInput,
  TipAlertItem,
  TriviaQuestionItem,
} from '../types/studio'
import { formatDurationHMS } from '../utils/formatters'
import {
  playChaosSound,
  playSoundboxPadAudio,
  playUpiTipChime,
  speakTipMessage,
  stopAllSoundboxAudio,
} from '../utils/soundFx'
import {
  StudioContext,
  type StudioBroadcastEvent,
  type StudioContextValue,
  type ToastMessage,
  type ToastVariant,
  type WaitlistEntry,
} from './studioContext'

const STORAGE_KEYS = {
  IS_LIVE: 'ovrly:studio:isLive',
  LIVE_STARTED_AT: 'ovrly:studio:liveStartedAt',
  PANIC_MODE: 'ovrly:studio:isPanicMode',
  SIDEBAR_COLLAPSED: 'ovrly:studio:sidebarCollapsed',
  READINESS: 'ovrly:studio:readinessChecklist',
  WAITLIST: 'ovrly:ecosystem:waitlist',
} as const

const BROADCAST_CHANNEL_NAME = 'ovrly-studio-bus'
const MAX_VISIBLE_TOASTS = 2

const INITIAL_ROADMAP_VOTES: Record<string, number> = Object.fromEntries(
  ROADMAP_ITEMS.map((item) => [item.id, item.initialVotes]),
)

function readStoredJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeStoredJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore quota or storage restriction errors cleanly
  }
}

function sanitizeBlockedWords(message: string, blockedWords: string[]): string {
  if (!message.trim() || blockedWords.length === 0) return message
  let cleaned = message
  for (const rawWord of blockedWords) {
    const word = rawWord.trim()
    if (!word) continue
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(escaped, 'gi')
    cleaned = cleaned.replace(regex, '***')
  }
  return cleaned
}

function computeNextHype(
  currentLevel: number,
  currentCelebrations: number,
  delta: number,
): { level: number; celebrations: number; hitMax: boolean } {
  const sum = currentLevel + delta
  if (sum >= 100) {
    return {
      level: 100,
      celebrations: currentCelebrations + 1,
      hitMax: true,
    }
  }
  return {
    level: Math.max(0, sum),
    celebrations: currentCelebrations,
    hitMax: false,
  }
}

function formatCurrentHHMM(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function StudioProvider({ children }: { children: ReactNode }) {
  // Step 1 persisted shell state
  const [isLive, setIsLive] = useState<boolean>(() =>
    readStoredJson<boolean>(STORAGE_KEYS.IS_LIVE, false),
  )
  const [liveStartedAt, setLiveStartedAt] = useState<number | null>(() =>
    readStoredJson<number | null>(STORAGE_KEYS.LIVE_STARTED_AT, null),
  )
  const [isPanicMode, setIsPanicMode] = useState<boolean>(() =>
    readStoredJson<boolean>(STORAGE_KEYS.PANIC_MODE, false),
  )
  const [isSidebarCollapsed, setSidebarCollapsedState] = useState<boolean>(() =>
    readStoredJson<boolean>(STORAGE_KEYS.SIDEBAR_COLLAPSED, false),
  )
  const [readinessMap, setReadinessMap] = useState<Record<string, boolean>>(() =>
    readStoredJson<Record<string, boolean>>(STORAGE_KEYS.READINESS, {}),
  )
  const [waitlistEntries, setWaitlistEntries] = useState<WaitlistEntry[]>(() =>
    readStoredJson<WaitlistEntry[]>(STORAGE_KEYS.WAITLIST, []),
  )
  const [activeExpansionPreview, setActiveExpansionPreview] =
    useState<ExpansionSuiteId | null>(null)
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [nowTick, setNowTick] = useState<number>(() => Date.now())
  const [lastChannelSyncAt, setLastChannelSyncAt] = useState<number | null>(null)

  // Step 2 strictly in-memory state (never persisted to localStorage)
  const [overlayConfig, setOverlayConfig] = useState<OverlayConfig>(
    DEFAULT_OVERLAY_CONFIG,
  )
  const [alertConfig, setAlertConfig] = useState<AlertConfig>(DEFAULT_ALERT_CONFIG)
  const [activeAlert, setActiveAlert] = useState<TipAlertItem | null>(null)
  const [pendingQueue, setPendingQueue] = useState<TipAlertItem[]>([])
  const [recentAlerts, setRecentAlerts] = useState<TipAlertItem[]>([])

  // Step 3 strictly in-memory state (never persisted to localStorage)
  const [soundboxPads, setSoundboxPads] = useState<SoundboxPad[]>(
    DEFAULT_SOUNDBOX_PADS,
  )
  const [masterVolume, setMasterVolumeState] = useState<number>(0.85)
  const [activeSoundboxEvent, setActiveSoundboxEvent] =
    useState<ActiveSoundboxEvent | null>(null)
  const [clipLogs, setClipLogs] = useState<ClipLogItem[]>([])
  const [isRoadmapOpen, setRoadmapOpen] = useState<boolean>(false)
  const [roadmapVotes, setRoadmapVotes] = useState<Record<string, number>>(
    INITIAL_ROADMAP_VOTES,
  )
  const [upvotedRoadmapIds, setUpvotedRoadmapIds] = useState<
    Record<string, boolean>
  >({})

  // Step 4 strictly in-memory state (never persisted to localStorage)
  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>(
    INITIAL_CHAT_MESSAGES,
  )
  const [pinnedChatMessage, setPinnedChatMessage] =
    useState<ChatMessageItem | null>(null)
  const [obsChatBoxEnabled, setObsChatBoxEnabledState] = useState<boolean>(false)
  const [chatSimulating, setChatSimulating] = useState<boolean>(false)
  const [slowModeEnabled, setSlowModeEnabled] = useState<boolean>(false)
  const [spamFilterEnabled, setSpamFilterEnabled] = useState<boolean>(true)
  const [multistreamConfig, setMultistreamConfig] = useState<MultistreamConfig>(
    DEFAULT_MULTISTREAM_CONFIG,
  )
  const [counterState, setCounterState] = useState<CounterWidgetState>(
    DEFAULT_COUNTER_STATE,
  )
  const [triviaState, setTriviaState] = useState<ActiveTriviaState | null>(null)
  const [scheduleSlots, setScheduleSlots] = useState<ScheduleSlotItem[]>(
    DEFAULT_SCHEDULE_SLOTS,
  )

  const channelRef = useRef<BroadcastChannel | null>(null)
  const toastTimersRef = useRef<Record<string, number>>({})
  const activeAlertTimerRef = useRef<number | null>(null)
  const activeSoundboxTimerRef = useRef<number | null>(null)
  const hypeResetTimerRef = useRef<number | null>(null)
  const customBlobUrlsRef = useRef<Set<string>>(new Set())
  const simChatCursorRef = useRef<number>(0)
  const triviaCursorRef = useRef<number>(0)

  const stateSnapshotRef = useRef({
    isLive,
    liveStartedAt,
    isPanicMode,
    overlayConfig,
    alertConfig,
    soundboxPads,
    masterVolume,
    chatMessages,
    pinnedChatMessage,
    obsChatBoxEnabled,
    counterState,
    triviaState,
    spamFilterEnabled,
  })
  useEffect(() => {
    stateSnapshotRef.current = {
      isLive,
      liveStartedAt,
      isPanicMode,
      overlayConfig,
      alertConfig,
      soundboxPads,
      masterVolume,
      chatMessages,
      pinnedChatMessage,
      obsChatBoxEnabled,
      counterState,
      triviaState,
      spamFilterEnabled,
    }
  }, [
    alertConfig,
    chatMessages,
    counterState,
    isLive,
    isPanicMode,
    liveStartedAt,
    masterVolume,
    obsChatBoxEnabled,
    overlayConfig,
    pinnedChatMessage,
    soundboxPads,
    spamFilterEnabled,
    triviaState,
  ])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
    const timer = toastTimersRef.current[id]
    if (timer) {
      window.clearTimeout(timer)
      delete toastTimersRef.current[id]
    }
  }, [])

  const pushToast = useCallback(
    (title: string, description?: string, variant: ToastVariant = 'neutral') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((prev) => {
        const keepCount = MAX_VISIBLE_TOASTS - 1
        const evicted = prev.slice(0, Math.max(0, prev.length - keepCount))
        evicted.forEach((old) => {
          const timer = toastTimersRef.current[old.id]
          if (timer) {
            window.clearTimeout(timer)
            delete toastTimersRef.current[old.id]
          }
        })
        return [...prev.slice(-keepCount), { id, title, description, variant }]
      })
      const timer = window.setTimeout(() => {
        dismissToast(id)
      }, 4200)
      toastTimersRef.current[id] = timer
    },
    [dismissToast],
  )

  const clearActiveAlert = useCallback(() => {
    if (activeAlertTimerRef.current) {
      window.clearTimeout(activeAlertTimerRef.current)
      activeAlertTimerRef.current = null
    }
    setActiveAlert(null)
  }, [])

  const clearActiveSoundbox = useCallback(() => {
    if (activeSoundboxTimerRef.current) {
      window.clearTimeout(activeSoundboxTimerRef.current)
      activeSoundboxTimerRef.current = null
    }
    setActiveSoundboxEvent(null)
  }, [])

  const scheduleActiveAlertClear = useCallback((durationSeconds: number) => {
    if (activeAlertTimerRef.current) {
      window.clearTimeout(activeAlertTimerRef.current)
    }
    activeAlertTimerRef.current = window.setTimeout(() => {
      setActiveAlert(null)
      activeAlertTimerRef.current = null
    }, durationSeconds * 1000)
  }, [])

  const scheduleActiveSoundboxClear = useCallback((durationMs: number) => {
    if (activeSoundboxTimerRef.current) {
      window.clearTimeout(activeSoundboxTimerRef.current)
    }
    activeSoundboxTimerRef.current = window.setTimeout(() => {
      setActiveSoundboxEvent(null)
      activeSoundboxTimerRef.current = null
    }, durationMs)
  }, [])

  const postChannelEvent = useCallback((event: StudioBroadcastEvent) => {
    setLastChannelSyncAt(event.timestamp)
    try {
      channelRef.current?.postMessage(event)
    } catch {
      // Safe no-op if channel closed
    }
  }, [])

  // Live session timer ticker
  useEffect(() => {
    if (!isLive || !liveStartedAt) return
    const interval = window.setInterval(() => {
      setNowTick(Date.now())
    }, 1000)
    return () => window.clearInterval(interval)
  }, [isLive, liveStartedAt])

  // BroadcastChannel setup for real-time sync between /studio/* and /overlay tabs
  useEffect(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return

    const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME)
    channelRef.current = channel

    channel.onmessage = (event: MessageEvent<StudioBroadcastEvent>) => {
      const data = event.data
      if (!data) return
      setLastChannelSyncAt(data.timestamp)

      if (data.type === 'REQUEST_FULL_SYNC') {
        const isOverlayTab = window.location.pathname.startsWith('/overlay')
        if (!isOverlayTab) {
          const snap = stateSnapshotRef.current
          channel.postMessage({
            type: 'SYNC_STATE',
            timestamp: Date.now(),
            payload: {
              isLive: snap.isLive,
              liveStartedAt: snap.liveStartedAt,
              isPanicMode: snap.isPanicMode,
            },
          } satisfies StudioBroadcastEvent)
          channel.postMessage({
            type: 'SYNC_OVERLAY_STATE',
            timestamp: Date.now(),
            payload: {
              overlayConfig: snap.overlayConfig,
              alertConfig: snap.alertConfig,
            },
          } satisfies StudioBroadcastEvent)
          channel.postMessage({
            type: 'SYNC_CHAT_STATE',
            timestamp: Date.now(),
            payload: {
              obsChatBoxEnabled: snap.obsChatBoxEnabled,
              chatMessages: snap.chatMessages,
              pinnedChatMessage: snap.pinnedChatMessage,
            },
          } satisfies StudioBroadcastEvent)
          channel.postMessage({
            type: 'SYNC_COUNTER_STATE',
            timestamp: Date.now(),
            payload: {
              counterState: snap.counterState,
            },
          } satisfies StudioBroadcastEvent)
          channel.postMessage({
            type: 'SYNC_TRIVIA_STATE',
            timestamp: Date.now(),
            payload: {
              triviaState: snap.triviaState,
            },
          } satisfies StudioBroadcastEvent)
        }
        return
      }

      if (data.type === 'SYNC_STATE' && data.payload) {
        if (typeof data.payload.isLive === 'boolean') {
          setIsLive(data.payload.isLive)
          writeStoredJson(STORAGE_KEYS.IS_LIVE, data.payload.isLive)
        }
        if (data.payload.liveStartedAt !== undefined) {
          setLiveStartedAt(data.payload.liveStartedAt)
          writeStoredJson(STORAGE_KEYS.LIVE_STARTED_AT, data.payload.liveStartedAt)
        }
        if (typeof data.payload.isPanicMode === 'boolean') {
          setIsPanicMode(data.payload.isPanicMode)
          writeStoredJson(STORAGE_KEYS.PANIC_MODE, data.payload.isPanicMode)
          if (data.payload.isPanicMode) {
            clearActiveAlert()
            clearActiveSoundbox()
            stopAllSoundboxAudio()
          }
        }
      }

      if (data.type === 'SYNC_OVERLAY_STATE' && data.payload) {
        if (data.payload.overlayConfig) {
          setOverlayConfig(data.payload.overlayConfig)
        }
        if (data.payload.alertConfig) {
          setAlertConfig(data.payload.alertConfig)
        }
      }

      if (data.type === 'TRIGGER_TIP_ALERT' && data.payload?.alert) {
        if (data.payload.overlayConfig) {
          setOverlayConfig(data.payload.overlayConfig)
        }
        if (!stateSnapshotRef.current.isPanicMode) {
          const incoming = data.payload.alert
          setActiveAlert(incoming)
          setRecentAlerts((prev) => [incoming, ...prev].slice(0, 12))
          scheduleActiveAlertClear(incoming.durationSeconds)
        }
      }

      if (data.type === 'TRIGGER_SOUNDBOX_PAD' && data.payload?.soundboxEvent) {
        if (!stateSnapshotRef.current.isPanicMode) {
          const incomingEvent = data.payload.soundboxEvent
          setActiveSoundboxEvent(incomingEvent)
          scheduleActiveSoundboxClear(incomingEvent.durationMs)
        }
      }

      if (data.type === 'STOP_SOUNDBOX') {
        clearActiveSoundbox()
        stopAllSoundboxAudio()
      }

      if (data.type === 'PIN_CHAT_MESSAGE' && data.payload?.message) {
        setPinnedChatMessage(data.payload.message)
      }

      if (data.type === 'UNPIN_CHAT_MESSAGE') {
        setPinnedChatMessage(null)
      }

      if (data.type === 'SYNC_CHAT_STATE' && data.payload) {
        if (typeof data.payload.obsChatBoxEnabled === 'boolean') {
          setObsChatBoxEnabledState(data.payload.obsChatBoxEnabled)
        }
        if (Array.isArray(data.payload.chatMessages)) {
          setChatMessages(data.payload.chatMessages)
        }
        if (data.payload.pinnedChatMessage !== undefined) {
          setPinnedChatMessage(data.payload.pinnedChatMessage)
        }
      }

      if (data.type === 'SYNC_COUNTER_STATE' && data.payload?.counterState) {
        setCounterState(data.payload.counterState)
      }

      if (data.type === 'SYNC_TRIVIA_STATE' && data.payload) {
        if (data.payload.triviaState !== undefined) {
          setTriviaState(data.payload.triviaState)
        }
      }
    }

    if (window.location.pathname.startsWith('/overlay')) {
      channel.postMessage({
        type: 'REQUEST_FULL_SYNC',
        timestamp: Date.now(),
      } satisfies StudioBroadcastEvent)
    }

    return () => {
      channel.close()
      channelRef.current = null
    }
  }, [
    clearActiveAlert,
    clearActiveSoundbox,
    scheduleActiveAlertClear,
    scheduleActiveSoundboxClear,
  ])

  // Simulated Live Chat interval when chatSimulating is active
  useEffect(() => {
    if (!chatSimulating) return
    const delayMs = slowModeEnabled ? 4200 : 2500
    const interval = window.setInterval(() => {
      const idx = simChatCursorRef.current % SIMULATED_CHAT_POOL.length
      simChatCursorRef.current += 1
      const sample = SIMULATED_CHAT_POOL[idx]
      const msg: ChatMessageItem = {
        id: `chat-sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        platform: sample.platform,
        username: sample.username,
        message: sample.message,
        badges: sample.badges,
        timestampLabel: formatCurrentHHMM(),
        createdAt: Date.now(),
      }

      setChatMessages((prev) => {
        const next = [...prev, msg].slice(-45)
        postChannelEvent({
          type: 'SYNC_CHAT_STATE',
          timestamp: Date.now(),
          payload: {
            obsChatBoxEnabled: stateSnapshotRef.current.obsChatBoxEnabled,
            chatMessages: next,
            pinnedChatMessage: stateSnapshotRef.current.pinnedChatMessage,
          },
        })
        return next
      })
    }, delayMs)

    return () => window.clearInterval(interval)
  }, [chatSimulating, postChannelEvent, slowModeEnabled])

  // Cleanup timers & custom object URLs on unmount
  useEffect(() => {
    const timers = toastTimersRef.current
    const blobUrls = customBlobUrlsRef.current
    return () => {
      Object.values(timers).forEach((timerId) => window.clearTimeout(timerId))
      if (activeAlertTimerRef.current) {
        window.clearTimeout(activeAlertTimerRef.current)
      }
      if (activeSoundboxTimerRef.current) {
        window.clearTimeout(activeSoundboxTimerRef.current)
      }
      if (hypeResetTimerRef.current) {
        window.clearTimeout(hypeResetTimerRef.current)
      }
      blobUrls.forEach((url) => {
        try {
          URL.revokeObjectURL(url)
        } catch {
          // Ignore
        }
      })
      blobUrls.clear()
    }
  }, [])

  const toggleLive = useCallback(() => {
    setIsLive((prev) => {
      const nextLive = !prev
      const nextStart = nextLive ? Date.now() : null
      setLiveStartedAt(nextStart)
      setNowTick(Date.now())
      writeStoredJson(STORAGE_KEYS.IS_LIVE, nextLive)
      writeStoredJson(STORAGE_KEYS.LIVE_STARTED_AT, nextStart)

      postChannelEvent({
        type: 'SYNC_STATE',
        timestamp: Date.now(),
        payload: {
          isLive: nextLive,
          liveStartedAt: nextStart,
          isPanicMode,
        },
      })

      pushToast(
        nextLive ? 'Stream session is LIVE' : 'Stream session set to OFFLINE',
        nextLive
          ? 'Session timer started and synced to OBS Output.'
          : 'Session timer stopped.',
        nextLive ? 'lime' : 'neutral',
      )

      return nextLive
    })
  }, [isPanicMode, postChannelEvent, pushToast])

  const togglePanicMode = useCallback(() => {
    setIsPanicMode((prev) => {
      const next = !prev
      writeStoredJson(STORAGE_KEYS.PANIC_MODE, next)
      if (next) {
        clearActiveAlert()
        clearActiveSoundbox()
        stopAllSoundboxAudio()
      }

      postChannelEvent({
        type: 'SYNC_STATE',
        timestamp: Date.now(),
        payload: {
          isLive,
          liveStartedAt,
          isPanicMode: next,
        },
      })

      pushToast(
        next ? 'Privacy Panic Mode ENGAGED' : 'Safe Mode Deactivated',
        next
          ? 'Screen Hidden / Safe Mode Active across Studio & OBS Output.'
          : 'Normal overlay visibility restored.',
        next ? 'crimson' : 'lime',
      )

      return next
    })
  }, [
    clearActiveAlert,
    clearActiveSoundbox,
    isLive,
    liveStartedAt,
    postChannelEvent,
    pushToast,
  ])

  const setSidebarCollapsed = useCallback((collapsed: boolean) => {
    setSidebarCollapsedState(collapsed)
    writeStoredJson(STORAGE_KEYS.SIDEBAR_COLLAPSED, collapsed)
  }, [])

  const toggleReadinessItem = useCallback((id: string) => {
    setReadinessMap((prev) => {
      const next = { ...prev, [id]: !prev[id] }
      writeStoredJson(STORAGE_KEYS.READINESS, next)
      return next
    })
  }, [])

  const resetReadinessChecklist = useCallback(() => {
    setReadinessMap({})
    writeStoredJson(STORAGE_KEYS.READINESS, {})
    pushToast('Checklist reset', 'All stream readiness checks cleared.', 'neutral')
  }, [pushToast])

  const joinWaitlist = useCallback(
    (email: string, suiteId: ExpansionSuiteId | 'all', suiteName: string) => {
      const normalized = email.trim().toLowerCase()
      const newEntry: WaitlistEntry = {
        email: normalized,
        suiteId,
        suiteName,
        createdAt: new Date().toISOString(),
      }
      setWaitlistEntries((prev) => {
        const filtered = prev.filter(
          (item) => !(item.email === normalized && item.suiteId === suiteId),
        )
        const next = [newEntry, ...filtered]
        writeStoredJson(STORAGE_KEYS.WAITLIST, next)
        return next
      })
      pushToast(
        'Waitlist spot reserved',
        `${normalized} added for ${suiteName}.`,
        'violet',
      )
    },
    [pushToast],
  )

  const pingOverlayChannel = useCallback(() => {
    const snap = stateSnapshotRef.current
    postChannelEvent({
      type: 'SYNC_STATE',
      timestamp: Date.now(),
      payload: {
        isLive: snap.isLive,
        liveStartedAt: snap.liveStartedAt,
        isPanicMode: snap.isPanicMode,
      },
    })
    postChannelEvent({
      type: 'SYNC_OVERLAY_STATE',
      timestamp: Date.now(),
      payload: {
        overlayConfig: snap.overlayConfig,
        alertConfig: snap.alertConfig,
      },
    })
    postChannelEvent({
      type: 'SYNC_CHAT_STATE',
      timestamp: Date.now(),
      payload: {
        obsChatBoxEnabled: snap.obsChatBoxEnabled,
        chatMessages: snap.chatMessages,
        pinnedChatMessage: snap.pinnedChatMessage,
      },
    })
    postChannelEvent({
      type: 'SYNC_COUNTER_STATE',
      timestamp: Date.now(),
      payload: { counterState: snap.counterState },
    })
    postChannelEvent({
      type: 'SYNC_TRIVIA_STATE',
      timestamp: Date.now(),
      payload: { triviaState: snap.triviaState },
    })
    pushToast(
      'Broadcast ping sent',
      'Synced live Studio widgets, chat & counters to open /overlay tabs.',
      'lime',
    )
  }, [postChannelEvent, pushToast])

  // Step 2 In-Memory Overlay Studio Actions
  const updateOverlayConfig = useCallback(
    (updater: Partial<OverlayConfig> | ((prev: OverlayConfig) => OverlayConfig)) => {
      setOverlayConfig((prev) => {
        const next =
          typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }
        postChannelEvent({
          type: 'SYNC_OVERLAY_STATE',
          timestamp: Date.now(),
          payload: {
            overlayConfig: next,
            alertConfig: stateSnapshotRef.current.alertConfig,
          },
        })
        return next
      })
    },
    [postChannelEvent],
  )

  const startStartingCountdown = useCallback(
    (minutes?: number) => {
      updateOverlayConfig((prev) => {
        const mins = minutes ?? prev.startingSoonMinutes
        return {
          ...prev,
          startingSoonMinutes: mins,
          countdownTargetAt: Date.now() + mins * 60_000,
          countdownRunning: true,
        }
      })
    },
    [updateOverlayConfig],
  )

  const resetStartingCountdown = useCallback(
    (minutes?: number) => {
      updateOverlayConfig((prev) => {
        const mins = minutes ?? prev.startingSoonMinutes
        return {
          ...prev,
          startingSoonMinutes: mins,
          countdownTargetAt: null,
          countdownRunning: false,
        }
      })
    },
    [updateOverlayConfig],
  )

  const addGoalContribution = useCallback(
    (amountInr: number) => {
      updateOverlayConfig((prev) => ({
        ...prev,
        widgets: {
          ...prev.widgets,
          goalBar: {
            ...prev.widgets.goalBar,
            currentInr: Math.max(0, prev.widgets.goalBar.currentInr + amountInr),
          },
        },
      }))
    },
    [updateOverlayConfig],
  )

  const boostHypeMeter = useCallback(
    (delta: number) => {
      let didHitMax = false
      updateOverlayConfig((prev) => {
        const nextHype = computeNextHype(
          prev.widgets.hypeMeter.level,
          prev.widgets.hypeMeter.celebrations,
          delta,
        )
        didHitMax = nextHype.hitMax
        return {
          ...prev,
          widgets: {
            ...prev.widgets,
            hypeMeter: {
              ...prev.widgets.hypeMeter,
              level: nextHype.level,
              celebrations: nextHype.celebrations,
            },
          },
        }
      })

      if (didHitMax) {
        if (hypeResetTimerRef.current) {
          window.clearTimeout(hypeResetTimerRef.current)
        }
        hypeResetTimerRef.current = window.setTimeout(() => {
          updateOverlayConfig((prev) => ({
            ...prev,
            widgets: {
              ...prev.widgets,
              hypeMeter: {
                ...prev.widgets.hypeMeter,
                level: 20,
              },
            },
          }))
          hypeResetTimerRef.current = null
        }, 3200)
      }
    },
    [updateOverlayConfig],
  )

  const updateAlertConfig = useCallback(
    (updater: Partial<AlertConfig> | ((prev: AlertConfig) => AlertConfig)) => {
      setAlertConfig((prev) => {
        const next =
          typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }
        postChannelEvent({
          type: 'SYNC_OVERLAY_STATE',
          timestamp: Date.now(),
          payload: {
            overlayConfig: stateSnapshotRef.current.overlayConfig,
            alertConfig: next,
          },
        })
        return next
      })
    },
    [postChannelEvent],
  )

  const dispatchTipAlert = useCallback(
    (item: TipAlertItem) => {
      const snap = stateSnapshotRef.current
      if (snap.isPanicMode) {
        pushToast(
          'Alert paused (Panic Mode)',
          'Exit Safe Mode to send live alerts to OBS.',
          'crimson',
        )
        return
      }

      const hypeDelta = Math.min(45, Math.max(15, Math.round(item.amountInr / 10)))
      const nextHype = computeNextHype(
        snap.overlayConfig.widgets.hypeMeter.level,
        snap.overlayConfig.widgets.hypeMeter.celebrations,
        hypeDelta,
      )
      const nextOverlay: OverlayConfig = {
        ...snap.overlayConfig,
        widgets: {
          ...snap.overlayConfig.widgets,
          goalBar: {
            ...snap.overlayConfig.widgets.goalBar,
            currentInr: snap.overlayConfig.widgets.goalBar.currentInr + item.amountInr,
          },
          hypeMeter: {
            ...snap.overlayConfig.widgets.hypeMeter,
            level: nextHype.level,
            celebrations: nextHype.celebrations,
          },
        },
      }

      setOverlayConfig(nextOverlay)
      setActiveAlert(item)
      setRecentAlerts((prev) => [item, ...prev].slice(0, 12))
      scheduleActiveAlertClear(item.durationSeconds)

      if (nextHype.hitMax) {
        if (hypeResetTimerRef.current) {
          window.clearTimeout(hypeResetTimerRef.current)
        }
        hypeResetTimerRef.current = window.setTimeout(() => {
          updateOverlayConfig((prev) => ({
            ...prev,
            widgets: {
              ...prev.widgets,
              hypeMeter: { ...prev.widgets.hypeMeter, level: 20 },
            },
          }))
          hypeResetTimerRef.current = null
        }, 3200)
      }

      playUpiTipChime(false)
      if (item.chaosFx) {
        playChaosSound(item.chaosFx, false)
      }
      if (item.ttsSpoken && item.message.trim()) {
        speakTipMessage(
          `${item.viewerName} tipped ${item.amountInr} rupees. ${item.message}`,
          false,
          {
            pitch: snap.alertConfig.ttsPitch,
            rate: snap.alertConfig.ttsRate,
          },
        )
      }

      postChannelEvent({
        type: 'TRIGGER_TIP_ALERT',
        timestamp: Date.now(),
        payload: {
          alert: item,
          overlayConfig: nextOverlay,
        },
      })

      pushToast(
        `Sent ₹${item.amountInr} alert from ${item.viewerName}`,
        item.chaosFx
          ? `Triggered with ${item.chaosFx} FX on /overlay.`
          : 'Synced live to /overlay.',
        'lime',
      )
    },
    [postChannelEvent, pushToast, scheduleActiveAlertClear, updateOverlayConfig],
  )

  const submitTipAlert = useCallback(
    (input: SubmitTipInput) => {
      const cfg = stateSnapshotRef.current.alertConfig
      const cleanName = input.viewerName.trim() || 'Anonymous_GG'
      const cleanMessage = sanitizeBlockedWords(
        input.message.trim(),
        cfg.blockedWords,
      )
      const amount = Math.max(1, Math.round(input.amountInr))

      if (amount < cfg.minTipInr) {
        pushToast(
          `Minimum tip is ₹${cfg.minTipInr}`,
          `Increase amount to at least ₹${cfg.minTipInr} or lower the threshold.`,
          'crimson',
        )
        return
      }

      const allowedChaos =
        input.chaosFx && cfg.enabledChaosFx[input.chaosFx] ? input.chaosFx : null
      const shouldSpeak = cfg.ttsEnabled && amount >= cfg.ttsMinInr

      const alertItem: TipAlertItem = {
        id: `tip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        viewerName: cleanName,
        amountInr: amount,
        message: cleanMessage,
        chaosFx: allowedChaos,
        animationStyle: cfg.animationStyle,
        durationSeconds: cfg.durationSeconds,
        ttsSpoken: shouldSpeak,
        createdAt: Date.now(),
      }

      if (cfg.requireApproval && !input.forceBypassQueue) {
        setPendingQueue((prev) => [...prev, alertItem])
        pushToast(
          'Tip added to Moderation Queue',
          `${cleanName} (₹${amount}) awaiting approval.`,
          'violet',
        )
        return
      }

      dispatchTipAlert(alertItem)
    },
    [dispatchTipAlert, pushToast],
  )

  const approveQueuedTip = useCallback(
    (id: string) => {
      const target = pendingQueue.find((item) => item.id === id)
      if (!target) return
      setPendingQueue((prev) => prev.filter((item) => item.id !== id))
      dispatchTipAlert(target)
    },
    [dispatchTipAlert, pendingQueue],
  )

  const rejectQueuedTip = useCallback(
    (id: string) => {
      setPendingQueue((prev) => prev.filter((item) => item.id !== id))
      pushToast('Tip rejected', 'Removed from moderation queue.', 'neutral')
    },
    [pushToast],
  )

  const applyOverlayQueryOverrides = useCallback((params: URLSearchParams) => {
    const overrides = parseOverlayQueryOverrides(params)
    if (!overrides) return
    setOverlayConfig((prev) => ({
      ...prev,
      ...overrides,
      widgets: overrides.widgets
        ? {
            ...prev.widgets,
            ...overrides.widgets,
            goalBar: {
              ...prev.widgets.goalBar,
              ...overrides.widgets.goalBar,
            },
          }
        : prev.widgets,
    }))
  }, [])

  // Step 3 Soundbox Actions
  const setMasterVolume = useCallback((volume: number) => {
    setMasterVolumeState(Math.max(0, Math.min(1, volume)))
  }, [])

  const triggerSoundboxPad = useCallback(
    (padOrId: SoundboxPad | string) => {
      const snap = stateSnapshotRef.current
      if (snap.isPanicMode) {
        pushToast(
          'Soundbox muted (Panic Mode)',
          'Exit Safe Mode to trigger Soundbox pads on OBS.',
          'crimson',
        )
        return
      }

      const pad =
        typeof padOrId === 'string'
          ? snap.soundboxPads.find((item) => item.id === padOrId)
          : padOrId
      if (!pad) return

      const durationMs =
        pad.mediaType === 'video-file'
          ? 5200
          : pad.category === 'meme'
            ? 3600
            : 2800

      const soundboxEvent: ActiveSoundboxEvent = {
        eventId: `sbx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pad,
        masterVolume: snap.masterVolume,
        durationMs,
        triggeredAt: Date.now(),
      }

      setActiveSoundboxEvent(soundboxEvent)
      scheduleActiveSoundboxClear(durationMs)
      playSoundboxPadAudio(pad, snap.masterVolume, false)

      postChannelEvent({
        type: 'TRIGGER_SOUNDBOX_PAD',
        timestamp: Date.now(),
        payload: { soundboxEvent },
      })
    },
    [postChannelEvent, pushToast, scheduleActiveSoundboxClear],
  )

  const stopAllSoundbox = useCallback(() => {
    clearActiveSoundbox()
    stopAllSoundboxAudio()
    postChannelEvent({
      type: 'STOP_SOUNDBOX',
      timestamp: Date.now(),
    })
    pushToast(
      'Soundbox cleared',
      'Stopped active audio & cleared screen meme popups.',
      'crimson',
    )
  }, [clearActiveSoundbox, postChannelEvent, pushToast])

  const addCustomSoundboxPad = useCallback(
    (input: CreateCustomPadInput): SoundboxPad => {
      const cleanLabel = input.label.trim() || 'Custom Pad'
      const cleanHotkey = input.hotkey.trim().toUpperCase()
      if (input.mediaUrl && input.mediaUrl.startsWith('blob:')) {
        customBlobUrlsRef.current.add(input.mediaUrl)
      }

      const newPad: SoundboxPad = {
        id: `pad-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: cleanLabel,
        category: input.category,
        hotkey: cleanHotkey,
        volume: Math.max(0, Math.min(1, input.volume)),
        position: input.position,
        tipTriggerable: input.tipTriggerable,
        mediaType: input.mediaType,
        mediaUrl: input.mediaUrl,
        mimeType: input.mimeType,
        isCustom: true,
        popupHeadline: cleanLabel.toUpperCase(),
        popupSubtitle:
          input.mediaType === 'audio-file'
            ? 'Custom Audio FX'
            : input.mediaType === 'video-file'
              ? 'Custom Video Meme'
              : 'Custom Meme Popup',
        popupEmoji: input.category === 'audio' ? '🔊' : '🎬',
        accentRole: input.tipTriggerable ? 'lime' : 'violet',
      }

      setSoundboxPads((prev) => [newPad, ...prev])
      pushToast(
        `Added "${cleanLabel}" pad`,
        cleanHotkey
          ? `Hotkey [${cleanHotkey}] • Position: ${input.position}`
          : `Position: ${input.position}`,
        'lime',
      )
      return newPad
    },
    [pushToast],
  )

  const updateSoundboxPad = useCallback(
    (id: string, patch: Partial<SoundboxPad>) => {
      setSoundboxPads((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      )
    },
    [],
  )

  const removeCustomSoundboxPad = useCallback((id: string) => {
    setSoundboxPads((prev) => {
      const target = prev.find((item) => item.id === id)
      if (target?.mediaUrl && target.mediaUrl.startsWith('blob:')) {
        customBlobUrlsRef.current.delete(target.mediaUrl)
        try {
          URL.revokeObjectURL(target.mediaUrl)
        } catch {
          // Ignore
        }
      }
      return prev.filter((item) => item.id !== id)
    })
  }, [])

  // Step 3 "Clip That!" Timestamp Logger Actions
  const logClipTimestamp = useCallback(
    (tag: ClipTag = 'Clutch', note = ''): ClipLogItem => {
      const snap = stateSnapshotRef.current
      const liveElapsed =
        snap.isLive && snap.liveStartedAt
          ? Math.max(0, Math.floor((Date.now() - snap.liveStartedAt) / 1000))
          : 0
      const timestampLabel = formatDurationHMS(liveElapsed)

      const newClip: ClipLogItem = {
        id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestampLabel,
        elapsedSeconds: liveElapsed,
        tag,
        note: note.trim() || `${tag} highlight`,
        createdAt: Date.now(),
      }

      setClipLogs((prev) => [newClip, ...prev])
      pushToast(
        `Clip logged at ${timestampLabel}`,
        `${tag} marker saved in session Clip Log.`,
        'lime',
      )
      return newClip
    },
    [pushToast],
  )

  const updateClipLog = useCallback(
    (id: string, patch: Partial<Pick<ClipLogItem, 'tag' | 'note'>>) => {
      setClipLogs((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      )
    },
    [],
  )

  const deleteClipLog = useCallback((id: string) => {
    setClipLogs((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const clearClipLogs = useCallback(() => {
    setClipLogs([])
    pushToast('Clip Log cleared', 'All session markers removed.', 'neutral')
  }, [pushToast])

  // Step 3 Public Roadmap Upvote Actions
  const toggleRoadmapUpvote = useCallback((id: string) => {
    setUpvotedRoadmapIds((prev) => {
      const currentlyUpvoted = Boolean(prev[id])
      setRoadmapVotes((votes) => ({
        ...votes,
        [id]: Math.max(0, (votes[id] ?? 0) + (currentlyUpvoted ? -1 : 1)),
      }))
      return {
        ...prev,
        [id]: !currentlyUpvoted,
      }
    })
  }, [])

  // Step 4 Multi-Chat Actions
  const setObsChatBoxEnabled = useCallback(
    (enabled: boolean) => {
      setObsChatBoxEnabledState(enabled)
      postChannelEvent({
        type: 'SYNC_CHAT_STATE',
        timestamp: Date.now(),
        payload: {
          obsChatBoxEnabled: enabled,
          chatMessages: stateSnapshotRef.current.chatMessages,
          pinnedChatMessage: stateSnapshotRef.current.pinnedChatMessage,
        },
      })
      pushToast(
        enabled ? 'OBS Chat Box enabled' : 'OBS Chat Box hidden',
        enabled
          ? 'Floating multi-chat widget is live on /overlay.'
          : 'Floating chat overlay removed from /overlay.',
        enabled ? 'lime' : 'neutral',
      )
    },
    [postChannelEvent, pushToast],
  )

  const sendChatMessage = useCallback(
    (input: {
      platform: ChatPlatform
      username: string
      message: string
      badges?: ChatViewerBadge[]
    }): boolean => {
      const rawText = input.message.trim()
      if (!rawText) return false

      if (
        stateSnapshotRef.current.spamFilterEnabled &&
        /(https?:\/\/|www\.)/i.test(rawText)
      ) {
        pushToast(
          'Blocked by Spam Filter',
          'External links are blocked while Spam Filter is active.',
          'crimson',
        )
        return false
      }

      const item: ChatMessageItem = {
        id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        platform: input.platform,
        username: input.username.trim() || 'Streamer_OP',
        message: rawText,
        badges: input.badges ?? [],
        timestampLabel: formatCurrentHHMM(),
        createdAt: Date.now(),
      }

      setChatMessages((prev) => {
        const next = [...prev, item].slice(-45)
        postChannelEvent({
          type: 'SYNC_CHAT_STATE',
          timestamp: Date.now(),
          payload: {
            obsChatBoxEnabled: stateSnapshotRef.current.obsChatBoxEnabled,
            chatMessages: next,
            pinnedChatMessage: stateSnapshotRef.current.pinnedChatMessage,
          },
        })
        return next
      })
      return true
    },
    [postChannelEvent, pushToast],
  )

  const pinChatMessage = useCallback(
    (message: ChatMessageItem) => {
      setPinnedChatMessage(message)
      postChannelEvent({
        type: 'PIN_CHAT_MESSAGE',
        timestamp: Date.now(),
        payload: { message },
      })
      pushToast(
        `Pinned ${message.username} to OBS`,
        `[${message.platform}] Spotlight quote live on /overlay.`,
        'lime',
      )
    },
    [postChannelEvent, pushToast],
  )

  const unpinChatMessage = useCallback(() => {
    setPinnedChatMessage(null)
    postChannelEvent({
      type: 'UNPIN_CHAT_MESSAGE',
      timestamp: Date.now(),
    })
    pushToast('Chat spotlight unpinned', 'Removed quote card from /overlay.', 'neutral')
  }, [postChannelEvent, pushToast])

  const clearChatFeed = useCallback(() => {
    setChatMessages([])
    postChannelEvent({
      type: 'SYNC_CHAT_STATE',
      timestamp: Date.now(),
      payload: {
        obsChatBoxEnabled: stateSnapshotRef.current.obsChatBoxEnabled,
        chatMessages: [],
        pinnedChatMessage: stateSnapshotRef.current.pinnedChatMessage,
      },
    })
    pushToast('Chat feed cleared', 'Cleared local unified chat stream.', 'neutral')
  }, [postChannelEvent, pushToast])

  // Step 4 Multistream Actions
  const updateMultistreamConfig = useCallback(
    (
      updater:
        | Partial<MultistreamConfig>
        | ((prev: MultistreamConfig) => MultistreamConfig),
    ) => {
      setMultistreamConfig((prev) =>
        typeof updater === 'function' ? updater(prev) : { ...prev, ...updater },
      )
    },
    [],
  )

  const toggleMultistreamTarget = useCallback((id: MultistreamPlatformId) => {
    setMultistreamConfig((prev) => ({
      ...prev,
      targets: prev.targets.map((target) =>
        target.id === id ? { ...target, enabled: !target.enabled } : target,
      ),
    }))
  }, [])

  const updateMultistreamTargetKey = useCallback(
    (id: MultistreamPlatformId, streamKey: string) => {
      setMultistreamConfig((prev) => ({
        ...prev,
        targets: prev.targets.map((target) =>
          target.id === id ? { ...target, streamKey } : target,
        ),
      }))
    },
    [],
  )

  // Step 4 Creator Utilities (Counter, Trivia, Schedule)
  const updateCounterState = useCallback(
    (
      updater:
        | Partial<CounterWidgetState>
        | ((prev: CounterWidgetState) => CounterWidgetState),
    ) => {
      setCounterState((prev) => {
        const next =
          typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }
        postChannelEvent({
          type: 'SYNC_COUNTER_STATE',
          timestamp: Date.now(),
          payload: { counterState: next },
        })
        return next
      })
    },
    [postChannelEvent],
  )

  const launchTrivia = useCallback(
    (customQuestion?: TriviaQuestionItem) => {
      const idx = triviaCursorRef.current % TRIVIA_BANK.length
      triviaCursorRef.current += 1
      const question = customQuestion ?? TRIVIA_BANK[idx]
      const now = Date.now()
      const nextTrivia: ActiveTriviaState = {
        question,
        launchedAt: now,
        expiresAt: now + 15_000,
        revealed: false,
      }
      setTriviaState(nextTrivia)
      postChannelEvent({
        type: 'SYNC_TRIVIA_STATE',
        timestamp: now,
        payload: { triviaState: nextTrivia },
      })
      pushToast(
        'Chat Trivia launched (15s)',
        `Synced "${question.category}" question to /overlay.`,
        'violet',
      )
    },
    [postChannelEvent, pushToast],
  )

  const revealTriviaAnswer = useCallback(() => {
    setTriviaState((prev) => {
      if (!prev) return null
      const next: ActiveTriviaState = { ...prev, revealed: true }
      postChannelEvent({
        type: 'SYNC_TRIVIA_STATE',
        timestamp: Date.now(),
        payload: { triviaState: next },
      })
      return next
    })
  }, [postChannelEvent])

  const clearTrivia = useCallback(() => {
    setTriviaState(null)
    postChannelEvent({
      type: 'SYNC_TRIVIA_STATE',
      timestamp: Date.now(),
      payload: { triviaState: null },
    })
  }, [postChannelEvent])

  const addScheduleSlot = useCallback((slot: Omit<ScheduleSlotItem, 'id'>) => {
    const newSlot: ScheduleSlotItem = {
      ...slot,
      id: `sch-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    }
    setScheduleSlots((prev) => [...prev, newSlot])
  }, [])

  const removeScheduleSlot = useCallback((id: string) => {
    setScheduleSlots((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const elapsedSeconds = useMemo(() => {
    if (!isLive || !liveStartedAt) return 0
    return Math.max(0, Math.floor((nowTick - liveStartedAt) / 1000))
  }, [isLive, liveStartedAt, nowTick])

  const readinessCompletedCount = useMemo(
    () => READINESS_CHECKLIST.filter((item) => Boolean(readinessMap[item.id])).length,
    [readinessMap],
  )

  const overlayUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'http://localhost:5173/overlay'
    return `${window.location.origin}/overlay`
  }, [])

  const shareableOverlayUrl = useMemo(() => {
    const origin =
      typeof window === 'undefined'
        ? 'http://localhost:5173'
        : window.location.origin
    return buildShareableOverlayUrl(origin, overlayConfig)
  }, [overlayConfig])

  const value = useMemo<StudioContextValue>(
    () => ({
      isLive,
      liveStartedAt,
      elapsedSeconds,
      isPanicMode,
      isSidebarCollapsed,
      readinessMap,
      readinessCompletedCount,
      readinessTotalCount: READINESS_CHECKLIST.length,
      waitlistEntries,
      activeExpansionPreview,
      overlayUrl,
      shareableOverlayUrl,
      toasts,
      lastChannelSyncAt,
      toggleLive,
      togglePanicMode,
      setSidebarCollapsed,
      toggleReadinessItem,
      resetReadinessChecklist,
      joinWaitlist,
      setActiveExpansionPreview,
      pingOverlayChannel,
      pushToast,
      dismissToast,
      overlayConfig,
      alertConfig,
      activeAlert,
      pendingQueue,
      recentAlerts,
      updateOverlayConfig,
      startStartingCountdown,
      resetStartingCountdown,
      addGoalContribution,
      boostHypeMeter,
      updateAlertConfig,
      submitTipAlert,
      approveQueuedTip,
      rejectQueuedTip,
      clearActiveAlert,
      applyOverlayQueryOverrides,
      soundboxPads,
      masterVolume,
      activeSoundboxEvent,
      setMasterVolume,
      triggerSoundboxPad,
      stopAllSoundbox,
      addCustomSoundboxPad,
      updateSoundboxPad,
      removeCustomSoundboxPad,
      clipLogs,
      logClipTimestamp,
      updateClipLog,
      deleteClipLog,
      clearClipLogs,
      isRoadmapOpen,
      setRoadmapOpen,
      roadmapVotes,
      upvotedRoadmapIds,
      toggleRoadmapUpvote,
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
      multistreamConfig,
      updateMultistreamConfig,
      toggleMultistreamTarget,
      updateMultistreamTargetKey,
      counterState,
      updateCounterState,
      triviaState,
      launchTrivia,
      revealTriviaAnswer,
      clearTrivia,
      scheduleSlots,
      addScheduleSlot,
      removeScheduleSlot,
    }),
    [
      activeAlert,
      activeExpansionPreview,
      activeSoundboxEvent,
      addCustomSoundboxPad,
      addGoalContribution,
      addScheduleSlot,
      alertConfig,
      applyOverlayQueryOverrides,
      approveQueuedTip,
      boostHypeMeter,
      chatMessages,
      chatSimulating,
      clearActiveAlert,
      clearChatFeed,
      clearClipLogs,
      clearTrivia,
      clipLogs,
      counterState,
      deleteClipLog,
      dismissToast,
      elapsedSeconds,
      isLive,
      isPanicMode,
      isRoadmapOpen,
      isSidebarCollapsed,
      joinWaitlist,
      lastChannelSyncAt,
      launchTrivia,
      liveStartedAt,
      logClipTimestamp,
      masterVolume,
      multistreamConfig,
      obsChatBoxEnabled,
      overlayConfig,
      overlayUrl,
      pendingQueue,
      pinChatMessage,
      pingOverlayChannel,
      pinnedChatMessage,
      pushToast,
      readinessCompletedCount,
      readinessMap,
      recentAlerts,
      rejectQueuedTip,
      removeCustomSoundboxPad,
      removeScheduleSlot,
      resetReadinessChecklist,
      resetStartingCountdown,
      revealTriviaAnswer,
      roadmapVotes,
      scheduleSlots,
      sendChatMessage,
      setMasterVolume,
      setObsChatBoxEnabled,
      setSidebarCollapsed,
      shareableOverlayUrl,
      slowModeEnabled,
      soundboxPads,
      spamFilterEnabled,
      startStartingCountdown,
      stopAllSoundbox,
      submitTipAlert,
      toasts,
      toggleLive,
      toggleMultistreamTarget,
      togglePanicMode,
      toggleReadinessItem,
      toggleRoadmapUpvote,
      triggerSoundboxPad,
      triviaState,
      unpinChatMessage,
      updateAlertConfig,
      updateClipLog,
      updateCounterState,
      updateMultistreamConfig,
      updateMultistreamTargetKey,
      updateOverlayConfig,
      updateSoundboxPad,
      upvotedRoadmapIds,
      waitlistEntries,
    ],
  )

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>
}
