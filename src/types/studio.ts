export type OverlaySceneId = 'gameplay' | 'starting' | 'brb' | 'ending'

export type OverlayThemeId =
  | 'obsidian-lime'
  | 'cyberpunk-neon'
  | 'esports-crimson'
  | 'cozy-lofi'

export type SocialPlatform = 'YouTube' | 'Instagram' | 'Discord' | 'X'

export interface SocialHandleItem {
  id: string
  platform: SocialPlatform
  handle: string
}

export interface OverlayConfig {
  activeScene: OverlaySceneId
  themeId: OverlayThemeId
  startingSoonMinutes: number
  countdownTargetAt: number | null
  countdownRunning: boolean
  brbTickerText: string
  endingMessage: string
  widgets: {
    goalBar: {
      enabled: boolean
      title: string
      currentInr: number
      targetInr: number
    }
    nowPlaying: {
      enabled: boolean
      songTitle: string
      artist: string
      isPlaying: boolean
    }
    socialRotator: {
      enabled: boolean
      handles: SocialHandleItem[]
    }
    hypeMeter: {
      enabled: boolean
      label: string
      level: number
      celebrations: number
    }
  }
}

export type AlertAnimationStyle = 'slide-pop' | 'cyber-glitch' | 'glass-drop'

export type ChaosFxId = 'confetti' | 'shake' | 'flashbang' | 'glitch'

export interface AlertConfig {
  creatorHandle: string
  upiId: string
  minTipInr: number
  ttsMinInr: number
  animationStyle: AlertAnimationStyle
  durationSeconds: number
  ttsEnabled: boolean
  ttsPitch: number
  ttsRate: number
  blockedWords: string[]
  enabledChaosFx: Record<ChaosFxId, boolean>
  requireApproval: boolean
}

export interface TipAlertItem {
  id: string
  viewerName: string
  amountInr: number
  message: string
  chaosFx: ChaosFxId | null
  animationStyle: AlertAnimationStyle
  durationSeconds: number
  ttsSpoken: boolean
  createdAt: number
}

export interface SubmitTipInput {
  viewerName: string
  amountInr: number
  message: string
  chaosFx: ChaosFxId | null
  forceBypassQueue?: boolean
}

// Step 3: Soundbox, Clip That! & Roadmap Types
export type SoundboxCategory = 'audio' | 'meme'

export type SoundboxPosition =
  | 'top-left'
  | 'top-right'
  | 'center'
  | 'bottom-left'
  | 'bottom-right'

export type SoundboxMediaType =
  | 'synth'
  | 'audio-file'
  | 'video-file'
  | 'image-file'

export type SoundboxSynthId =
  | 'vine-boom'
  | 'airhorn'
  | 'sad-violin'
  | 'bruh'
  | 'cash-register'
  | 'dramatic-reveal'
  | 'emotional-damage'
  | 'gg-ez'
  | 'clutch-god'
  | 'skill-issue'

export interface SoundboxPad {
  id: string
  label: string
  category: SoundboxCategory
  hotkey: string
  volume: number
  position: SoundboxPosition
  tipTriggerable: boolean
  mediaType: SoundboxMediaType
  synthId?: SoundboxSynthId
  mediaUrl?: string
  mimeType?: string
  isCustom: boolean
  popupHeadline: string
  popupSubtitle: string
  popupEmoji: string
  accentRole: 'lime' | 'crimson' | 'violet' | 'amber'
}

export interface ActiveSoundboxEvent {
  eventId: string
  pad: SoundboxPad
  masterVolume: number
  durationMs: number
  triggeredAt: number
}

export interface CreateCustomPadInput {
  label: string
  category: SoundboxCategory
  hotkey: string
  volume: number
  position: SoundboxPosition
  tipTriggerable: boolean
  mediaType: SoundboxMediaType
  mediaUrl?: string
  mimeType?: string
}

export type ClipTag = 'Clutch' | 'Funny' | 'Fail' | 'Meme'

export interface ClipLogItem {
  id: string
  timestampLabel: string
  elapsedSeconds: number
  tag: ClipTag
  note: string
  createdAt: number
}

export type RoadmapStatus =
  | 'SHIPPED IN V1'
  | 'IN PROGRESS'
  | 'DROPPING SOON'
  | 'PLANNED'

export interface RoadmapItem {
  id: string
  title: string
  description: string
  status: RoadmapStatus
  eta: string
  initialVotes: number
}

// Step 4: Unified Multi-Chat, Multistream & Creator Utilities Types
export type ChatPlatform = 'YouTube' | 'Twitch' | 'Kick'

export type ChatViewerBadge = 'MOD' | 'VIP' | 'TIPPER'

export interface ChatMessageItem {
  id: string
  platform: ChatPlatform
  username: string
  message: string
  badges: ChatViewerBadge[]
  timestampLabel: string
  createdAt: number
}

export type MultistreamPlatformId = 'youtube' | 'twitch' | 'kick' | 'instagram'

export interface MultistreamTarget {
  id: MultistreamPlatformId
  name: string
  enabled: boolean
  streamKey: string
  ingestUrl: string
  rtmpLabel: string
}

export interface MultistreamConfig {
  title: string
  category: string
  uploadSpeedMbps: number
  discordWebhookUrl: string
  targets: MultistreamTarget[]
}

export type HardwareEncoderId = 'nvenc' | 'amf' | 'x264'
export type ContentMotionId = 'fps' | 'irl' | 'chatting'

export interface CounterWidgetState {
  label: string
  count: number
  visibleOnObs: boolean
}

export interface TriviaQuestionItem {
  id: string
  category: string
  question: string
  options: [string, string, string, string]
  answerIndex: 0 | 1 | 2 | 3
}

export interface ActiveTriviaState {
  question: TriviaQuestionItem
  launchedAt: number
  expiresAt: number
  revealed: boolean
}

export interface ScheduleSlotItem {
  id: string
  day: string
  timeIst: string
  game: string
}
