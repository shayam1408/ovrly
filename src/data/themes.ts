import type {
  AlertConfig,
  ChaosFxId,
  OverlayConfig,
  OverlaySceneId,
  OverlayThemeId,
} from '../types/studio'

export interface OverlayThemePreset {
  id: OverlayThemeId
  name: string
  tagline: string
  accent: string
  accentContrast: string
  secondary: string
  surfaceBg: string
  surfaceBorder: string
  backdropTint: string
  glowRgba: string
  badgeBg: string
  textPrimary: string
  textMuted: string
}

export const OVERLAY_THEMES: Record<OverlayThemeId, OverlayThemePreset> = {
  'obsidian-lime': {
    id: 'obsidian-lime',
    name: 'Obsidian Lime',
    tagline: 'Signature pitch-dark minimalism with Electric Lime pulse',
    accent: '#CCFF00',
    accentContrast: '#050507',
    secondary: '#8B5CF6',
    surfaceBg: 'rgba(12, 12, 16, 0.88)',
    surfaceBorder: 'rgba(204, 255, 0, 0.28)',
    backdropTint: 'rgba(204, 255, 0, 0.08)',
    glowRgba: 'rgba(204, 255, 0, 0.35)',
    badgeBg: 'rgba(204, 255, 0, 0.14)',
    textPrimary: '#F4F4F5',
    textMuted: '#8E8E98',
  },
  'cyberpunk-neon': {
    id: 'cyberpunk-neon',
    name: 'Cyberpunk Neon',
    tagline: 'High-voltage cyan & synth magenta night city HUD',
    accent: '#00F0FF',
    accentContrast: '#050814',
    secondary: '#FF2A85',
    surfaceBg: 'rgba(12, 9, 28, 0.88)',
    surfaceBorder: 'rgba(0, 240, 255, 0.36)',
    backdropTint: 'rgba(255, 42, 133, 0.1)',
    glowRgba: 'rgba(0, 240, 255, 0.42)',
    badgeBg: 'rgba(0, 240, 255, 0.14)',
    textPrimary: '#F8FAFC',
    textMuted: '#A5B4FC',
  },
  'esports-crimson': {
    id: 'esports-crimson',
    name: 'Esports Crimson',
    tagline: 'Tournament broadcast red with championship gold edge',
    accent: '#FF3B30',
    accentContrast: '#FFFFFF',
    secondary: '#FFB800',
    surfaceBg: 'rgba(18, 9, 11, 0.9)',
    surfaceBorder: 'rgba(255, 59, 48, 0.42)',
    backdropTint: 'rgba(255, 59, 48, 0.12)',
    glowRgba: 'rgba(255, 59, 48, 0.42)',
    badgeBg: 'rgba(255, 59, 48, 0.16)',
    textPrimary: '#F4F4F5',
    textMuted: '#B8A3A7',
  },
  'cozy-lofi': {
    id: 'cozy-lofi',
    name: 'Cozy Lo-Fi Glass',
    tagline: 'Soft frosted glass with warm peach & lavender dusk tones',
    accent: '#F5B895',
    accentContrast: '#16111B',
    secondary: '#C4B5FD',
    surfaceBg: 'rgba(24, 20, 34, 0.78)',
    surfaceBorder: 'rgba(245, 184, 149, 0.34)',
    backdropTint: 'rgba(196, 181, 253, 0.12)',
    glowRgba: 'rgba(245, 184, 149, 0.34)',
    badgeBg: 'rgba(245, 184, 149, 0.14)',
    textPrimary: '#FAF5FF',
    textMuted: '#C4B5FD',
  },
}

export const OVERLAY_THEME_LIST: OverlayThemePreset[] = Object.values(OVERLAY_THEMES)

export const SCENE_PRESETS: Array<{
  id: OverlaySceneId
  label: string
  shortLabel: string
  description: string
}> = [
  {
    id: 'gameplay',
    label: 'Gameplay HUD',
    shortLabel: 'Gameplay',
    description: 'Transparent HUD widgets docked cleanly around your live game capture.',
  },
  {
    id: 'starting',
    label: 'Starting Soon',
    shortLabel: 'Starting',
    description: 'Full-screen pre-show slate with live countdown timer & track ticker.',
  },
  {
    id: 'brb',
    label: 'Be Right Back (BRB)',
    shortLabel: 'BRB',
    description: 'Intermission screen with bouncing retro emblem & scrolling ticker.',
  },
  {
    id: 'ending',
    label: 'Stream Ending',
    shortLabel: 'Ending',
    description: 'Outro wrap-up screen with thank-you slate & social handle rotator.',
  },
]

export const CHAOS_FX_META: Array<{
  id: ChaosFxId
  label: string
  shortLabel: string
  description: string
}> = [
  {
    id: 'confetti',
    label: 'Confetti Cannon',
    shortLabel: 'Confetti',
    description: 'Bursts multi-particle theme confetti across the stream canvas.',
  },
  {
    id: 'shake',
    label: 'Screen Shake',
    shortLabel: 'Shake',
    description: 'Triggers kinetic camera impact shake on the OBS viewport.',
  },
  {
    id: 'flashbang',
    label: 'Flashbang',
    shortLabel: 'Flashbang',
    description: 'Brief high-intensity flash pulse that fades cleanly back to canvas.',
  },
  {
    id: 'glitch',
    label: 'Glitch Overlay',
    shortLabel: 'Glitch',
    description: 'RGB scanline chromatic aberration burst across the overlay layer.',
  },
]

export const DEFAULT_OVERLAY_CONFIG: OverlayConfig = {
  activeScene: 'gameplay',
  themeId: 'obsidian-lime',
  startingSoonMinutes: 5,
  countdownTargetAt: null,
  countdownRunning: false,
  brbTickerText: 'Grabbing chai & stretching — back in just a couple of minutes!',
  endingMessage: 'GGs everyone! Catch the VOD & join the squad on Discord.',
  widgets: {
    goalBar: {
      enabled: true,
      title: 'Mic Goal Fund',
      currentInr: 14200,
      targetInr: 20000,
    },
    nowPlaying: {
      enabled: true,
      songTitle: 'Obsidian Drift',
      artist: 'Kaito Synthwave',
      isPlaying: true,
    },
    socialRotator: {
      enabled: true,
      handles: [
        { id: 'soc-1', platform: 'YouTube', handle: '@ovrlygaming' },
        { id: 'soc-2', platform: 'Instagram', handle: '@ovrly.live' },
        { id: 'soc-3', platform: 'Discord', handle: 'discord.gg/ovrly' },
      ],
    },
    hypeMeter: {
      enabled: true,
      label: 'Hype Meter',
      level: 42,
      celebrations: 0,
    },
  },
}

export const DEFAULT_ALERT_CONFIG: AlertConfig = {
  creatorHandle: 'ovrly.creator',
  upiId: 'creator@okaxis',
  minTipInr: 20,
  ttsMinInr: 50,
  animationStyle: 'slide-pop',
  durationSeconds: 6,
  ttsEnabled: true,
  ttsPitch: 1.0,
  ttsRate: 1.05,
  blockedWords: ['spam', 'scam', 'http'],
  enabledChaosFx: {
    confetti: true,
    shake: true,
    flashbang: true,
    glitch: true,
  },
  requireApproval: false,
}

export function buildShareableOverlayUrl(
  origin: string,
  overlayConfig: OverlayConfig,
): string {
  const params = new URLSearchParams({
    obs: '1',
    scene: overlayConfig.activeScene,
    theme: overlayConfig.themeId,
    goalTitle: overlayConfig.widgets.goalBar.title,
    goalCur: String(overlayConfig.widgets.goalBar.currentInr),
    goalMax: String(overlayConfig.widgets.goalBar.targetInr),
  })
  return `${origin}/overlay?${params.toString()}`
}

export function parseOverlayQueryOverrides(
  params: URLSearchParams,
): Partial<OverlayConfig> | null {
  const scene = params.get('scene') as OverlaySceneId | null
  const theme = params.get('theme') as OverlayThemeId | null
  const goalTitle = params.get('goalTitle')
  const goalCur = params.get('goalCur')
  const goalMax = params.get('goalMax')

  const hasScene =
    scene === 'gameplay' ||
    scene === 'starting' ||
    scene === 'brb' ||
    scene === 'ending'
  const hasTheme =
    theme === 'obsidian-lime' ||
    theme === 'cyberpunk-neon' ||
    theme === 'esports-crimson' ||
    theme === 'cozy-lofi'

  if (!hasScene && !hasTheme && !goalTitle && !goalCur && !goalMax) {
    return null
  }

  const parsedCur = goalCur ? Number(goalCur) : Number.NaN
  const parsedMax = goalMax ? Number(goalMax) : Number.NaN

  return {
    ...(hasScene ? { activeScene: scene } : {}),
    ...(hasTheme ? { themeId: theme } : {}),
    ...(goalTitle || !Number.isNaN(parsedCur) || !Number.isNaN(parsedMax)
      ? {
          widgets: {
            ...DEFAULT_OVERLAY_CONFIG.widgets,
            goalBar: {
              ...DEFAULT_OVERLAY_CONFIG.widgets.goalBar,
              ...(goalTitle ? { title: goalTitle } : {}),
              ...(!Number.isNaN(parsedCur) ? { currentInr: parsedCur } : {}),
              ...(!Number.isNaN(parsedMax) && parsedMax > 0
                ? { targetInr: parsedMax }
                : {}),
            },
          },
        }
      : {}),
  }
}
