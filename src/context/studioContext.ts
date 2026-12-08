import { createContext } from 'react'
import type { ExpansionSuiteId } from '../data/modules'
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

export type ToastVariant = 'lime' | 'crimson' | 'violet' | 'neutral'

export interface ToastMessage {
  id: string
  title: string
  description?: string
  variant: ToastVariant
}

export interface WaitlistEntry {
  email: string
  suiteId: ExpansionSuiteId | 'all'
  suiteName: string
  createdAt: string
}

export interface StudioBroadcastEvent {
  type:
    | 'SYNC_STATE'
    | 'SYNC_OVERLAY_STATE'
    | 'TRIGGER_TIP_ALERT'
    | 'TRIGGER_SOUNDBOX_PAD'
    | 'STOP_SOUNDBOX'
    | 'PIN_CHAT_MESSAGE'
    | 'UNPIN_CHAT_MESSAGE'
    | 'SYNC_CHAT_STATE'
    | 'SYNC_COUNTER_STATE'
    | 'SYNC_TRIVIA_STATE'
    | 'REQUEST_FULL_SYNC'
    | 'PING_OVERLAY'
  timestamp: number
  payload?: {
    isLive?: boolean
    liveStartedAt?: number | null
    isPanicMode?: boolean
    overlayConfig?: OverlayConfig
    alertConfig?: AlertConfig
    alert?: TipAlertItem
    soundboxEvent?: ActiveSoundboxEvent
    message?: ChatMessageItem
    obsChatBoxEnabled?: boolean
    chatMessages?: ChatMessageItem[]
    pinnedChatMessage?: ChatMessageItem | null
    counterState?: CounterWidgetState
    triviaState?: ActiveTriviaState | null
  }
}

export interface StudioContextValue {
  // Step 1 Shell & Persisted State
  isLive: boolean
  liveStartedAt: number | null
  elapsedSeconds: number
  isPanicMode: boolean
  isSidebarCollapsed: boolean
  readinessMap: Record<string, boolean>
  readinessCompletedCount: number
  readinessTotalCount: number
  waitlistEntries: WaitlistEntry[]
  activeExpansionPreview: ExpansionSuiteId | null
  overlayUrl: string
  shareableOverlayUrl: string
  toasts: ToastMessage[]
  lastChannelSyncAt: number | null
  toggleLive: () => void
  togglePanicMode: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  toggleReadinessItem: (id: string) => void
  resetReadinessChecklist: () => void
  joinWaitlist: (
    email: string,
    suiteId: ExpansionSuiteId | 'all',
    suiteName: string,
  ) => void
  setActiveExpansionPreview: (suiteId: ExpansionSuiteId | null) => void
  pingOverlayChannel: () => void
  pushToast: (title: string, description?: string, variant?: ToastVariant) => void
  dismissToast: (id: string) => void

  // Step 2 In-Memory Live Overlay & Alert Engine State
  overlayConfig: OverlayConfig
  alertConfig: AlertConfig
  activeAlert: TipAlertItem | null
  pendingQueue: TipAlertItem[]
  recentAlerts: TipAlertItem[]
  updateOverlayConfig: (
    updater: Partial<OverlayConfig> | ((prev: OverlayConfig) => OverlayConfig),
  ) => void
  startStartingCountdown: (minutes?: number) => void
  resetStartingCountdown: (minutes?: number) => void
  addGoalContribution: (amountInr: number) => void
  boostHypeMeter: (delta: number) => void
  updateAlertConfig: (
    updater: Partial<AlertConfig> | ((prev: AlertConfig) => AlertConfig),
  ) => void
  submitTipAlert: (input: SubmitTipInput) => void
  approveQueuedTip: (id: string) => void
  rejectQueuedTip: (id: string) => void
  clearActiveAlert: () => void
  applyOverlayQueryOverrides: (params: URLSearchParams) => void

  // Step 3 In-Memory Soundbox, Clip That! & Public Roadmap State
  soundboxPads: SoundboxPad[]
  masterVolume: number
  activeSoundboxEvent: ActiveSoundboxEvent | null
  setMasterVolume: (volume: number) => void
  triggerSoundboxPad: (padOrId: SoundboxPad | string) => void
  stopAllSoundbox: () => void
  addCustomSoundboxPad: (input: CreateCustomPadInput) => SoundboxPad
  updateSoundboxPad: (id: string, patch: Partial<SoundboxPad>) => void
  removeCustomSoundboxPad: (id: string) => void

  clipLogs: ClipLogItem[]
  logClipTimestamp: (tag?: ClipTag, note?: string) => ClipLogItem
  updateClipLog: (id: string, patch: Partial<Pick<ClipLogItem, 'tag' | 'note'>>) => void
  deleteClipLog: (id: string) => void
  clearClipLogs: () => void

  isRoadmapOpen: boolean
  setRoadmapOpen: (open: boolean) => void
  roadmapVotes: Record<string, number>
  upvotedRoadmapIds: Record<string, boolean>
  toggleRoadmapUpvote: (id: string) => void

  // Step 4 In-Memory Multi-Chat, Multistream & Creator Utilities State
  chatMessages: ChatMessageItem[]
  pinnedChatMessage: ChatMessageItem | null
  obsChatBoxEnabled: boolean
  chatSimulating: boolean
  slowModeEnabled: boolean
  spamFilterEnabled: boolean
  setObsChatBoxEnabled: (enabled: boolean) => void
  setChatSimulating: (active: boolean) => void
  setSlowModeEnabled: (enabled: boolean) => void
  setSpamFilterEnabled: (enabled: boolean) => void
  sendChatMessage: (input: {
    platform: ChatPlatform
    username: string
    message: string
    badges?: ChatViewerBadge[]
  }) => boolean
  pinChatMessage: (message: ChatMessageItem) => void
  unpinChatMessage: () => void
  clearChatFeed: () => void

  multistreamConfig: MultistreamConfig
  updateMultistreamConfig: (
    updater:
      | Partial<MultistreamConfig>
      | ((prev: MultistreamConfig) => MultistreamConfig),
  ) => void
  toggleMultistreamTarget: (id: MultistreamPlatformId) => void
  updateMultistreamTargetKey: (id: MultistreamPlatformId, streamKey: string) => void

  counterState: CounterWidgetState
  updateCounterState: (
    updater:
      | Partial<CounterWidgetState>
      | ((prev: CounterWidgetState) => CounterWidgetState),
  ) => void

  triviaState: ActiveTriviaState | null
  launchTrivia: (customQuestion?: TriviaQuestionItem) => void
  revealTriviaAnswer: () => void
  clearTrivia: () => void

  scheduleSlots: ScheduleSlotItem[]
  addScheduleSlot: (slot: Omit<ScheduleSlotItem, 'id'>) => void
  removeScheduleSlot: (id: string) => void
}

export const StudioContext = createContext<StudioContextValue | null>(null)
