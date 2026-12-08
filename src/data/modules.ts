export type CoreModuleId =
  | 'overlays'
  | 'alerts'
  | 'soundbox'
  | 'chat'
  | 'multistream'
  | 'tools'

export type ExpansionSuiteId = 'youtube' | 'reels' | 'brand-hub'

export interface StudioModuleMeta {
  id: CoreModuleId
  path: string
  title: string
  navLabel: string
  tagline: string
  description: string
  statusLabel: string
  statusTone: 'lime' | 'violet' | 'neutral'
  stepPhase: string
  capabilities: string[]
  obsBinding: string
}

export interface ExpansionSuiteMeta {
  id: ExpansionSuiteId
  title: string
  navLabel: string
  badge: string
  summary: string
  features: string[]
  eta: string
}

export interface ReadinessItem {
  id: string
  title: string
  hint: string
  actionLabel?: string
  route?: string
}

export const CORE_MODULES: StudioModuleMeta[] = [
  {
    id: 'overlays',
    path: '/studio/overlays',
    title: 'OBS Overlay Studio',
    navLabel: 'Overlay Studio',
    tagline: 'Starting Soon, BRB, Goal Bars, Hype Meter',
    description:
      'Design and toggle modular browser-source scenes, animated UPI goal bars, now-playing pills, and live hype meters without leaving your tab.',
    statusLabel: 'Live • Ready',
    statusTone: 'lime',
    stepPhase: 'Live • V1 Engine',
    capabilities: [
      'Modular 1920x1080 scene composer with snap grid',
      'Live Goal Bars & Hype Meter synced via BroadcastChannel',
      'Starting Soon, Be Right Back & Stream Ending presets',
      'Zero-flicker transparent CSS transitions for OBS Studio',
    ],
    obsBinding: 'BroadcastChannel -> /overlay#scenes',
  },
  {
    id: 'alerts',
    path: '/studio/alerts',
    title: 'UPI Tip & TTS Alert Engine',
    navLabel: 'UPI Tips & Alerts',
    tagline: '0%-cut UPI alerts, AI TTS & Screen Chaos FX',
    description:
      'Skip the 30% platform cut. Accept instant UPI tips with custom voice TTS readouts, alert queue throttling, and interactive screen chaos triggers.',
    statusLabel: 'Live • 0% Cut',
    statusTone: 'lime',
    stepPhase: 'Live • V1 Engine',
    capabilities: [
      'Direct UPI VPA & QR checkout with instant webhook polling',
      'Multi-language Indian & global TTS voices (Hinglish ready)',
      'Minimum tip thresholds & profanity/spam moderation queue',
      'Screen Chaos FX: glitch, flashbang & confetti triggers',
    ],
    obsBinding: 'BroadcastChannel -> /overlay#alerts',
  },
  {
    id: 'soundbox',
    path: '/studio/soundbox',
    title: 'Meme & Soundbox Deck',
    navLabel: 'Meme Soundbox',
    tagline: 'Live audio/video memes with hotkeys & uploads',
    description:
      'Trigger viral audio clips, meme popups, and custom uploads instantaneously with keyboard shortcuts and clip timestamp logging.',
    statusLabel: 'Live • Deck',
    statusTone: 'lime',
    stepPhase: 'Live • V1 Engine',
    capabilities: [
      'Low-latency Web Audio deck with instant keybinding (1-9, F1-F4)',
      'Custom MP3, WAV & transparent WebM/MP4/GIF meme uploads',
      'Per-pad volume normalization & Screen Position pinning',
      'Integrated "Clip That!" VOD timestamp logger',
    ],
    obsBinding: 'BroadcastChannel -> /overlay#soundbox',
  },
  {
    id: 'chat',
    path: '/studio/chat',
    title: 'Unified Multi-Chat',
    navLabel: 'Multi-Chat',
    tagline: 'YouTube, Twitch & Kick chat + Pin to Screen',
    description:
      'Merge YouTube Live, Twitch, and Kick conversations into one razor-sharp feed. Click any message to pin it live on your OBS overlay.',
    statusLabel: 'Live • 3 Feeds',
    statusTone: 'lime',
    stepPhase: 'Live • V1 Engine',
    capabilities: [
      'Unified real-time feed with YT, TW & KICK platform & role badges',
      '1-click "Pin to Screen" broadcast quote spotlight onto /overlay',
      'Live Chat Simulator, spam filter, slow-mode & search bar',
      'Toggleable floating OBS Chat Box directly on /overlay',
    ],
    obsBinding: 'BroadcastChannel -> /overlay#pinned-chat',
  },
  {
    id: 'multistream',
    path: '/studio/multistream',
    title: 'Multistream & Community Blast',
    navLabel: 'Multistream Hub',
    tagline: 'Multi-RTMP splitter + Discord/WhatsApp/IG live blast',
    description:
      'Stream simultaneously to YouTube, Twitch, Kick & IG with a ₹0 OBS bitrate splitter, 1-click Discord webhook blast, and auto LIVE NOW story PNGs.',
    statusLabel: 'Live • Hub',
    statusTone: 'lime',
    stepPhase: 'Live • V1 Engine',
    capabilities: [
      'Free OBS Multi-RTMP bitrate & resolution splitter calculator',
      '1-click Discord Webhook @everyone embed blast + copy guide',
      '1-tap WhatsApp / Telegram broadcast message & share links',
      'Auto-generated 9:16 "LIVE NOW" PNG card & Discord Server Blueprint',
    ],
    obsBinding: 'Multi-RTMP Guide + Community Blast',
  },
  {
    id: 'tools',
    path: '/studio/tools',
    title: 'Creator Utilities & Tools',
    navLabel: 'Utilities & Tools',
    tagline: 'OBS Bitrate Wizard, Live Counter, Schedule & Trivia',
    description:
      'Dial in lag-free OBS encoder presets, control a live OBS Counter widget, export weekly schedule PNGs, and fire 15s dead-chat Trivia on stream.',
    statusLabel: 'Live • Suite',
    statusTone: 'lime',
    stepPhase: 'Live • V1 Engine',
    capabilities: [
      'OBS Bitrate & Lag Fixer Wizard for NVENC, AMF & CPU x264',
      'Live Death / Win Streak Counter synced directly to /overlay',
      'Weekly Stream Schedule card maker with 1-click PNG download',
      '15-second Dead-Chat Trivia mini-game synced to /overlay',
    ],
    obsBinding: 'BroadcastChannel -> /overlay#counter-trivia',
  },
]

export const EXPANSION_SUITES: ExpansionSuiteMeta[] = [
  {
    id: 'youtube',
    title: 'YouTube Creator Suite',
    navLabel: 'YouTube Suite',
    badge: 'COMING SOON',
    summary:
      'Pre-publish packaging lab built to maximize CTR, retention, and brand deal pricing without juggling five tabs.',
    features: [
      'Thumbnail A/B Simulator on real dark/light YouTube feeds',
      'AI Hook & Title Analyzer tuned for gaming & tech niches',
      'Dynamic Sponsor Rate Calculator based on CPM & avg views',
    ],
    eta: 'Q1 Expansion Drop',
  },
  {
    id: 'reels',
    title: 'Instagram & Shorts Suite',
    navLabel: 'Reels & Shorts',
    badge: 'COMING SOON',
    summary:
      'Vertical short-form studio for clipping live stream highlights into algorithm-ready Reels and YouTube Shorts.',
    features: [
      'Pixel-accurate Reels & Shorts Safe-Zone UI overlay checker',
      'Floating browser Teleprompter with voice-scroll pacing',
      'Curated Viral Hook Library categorized by retention pattern',
    ],
    eta: 'Q1 Expansion Drop',
  },
  {
    id: 'brand-hub',
    title: 'Influencer Brand Hub',
    navLabel: 'Brand Hub',
    badge: 'COMING SOON',
    summary:
      'Your live creator storefront and verified sponsorship deck updated automatically from your streaming metrics.',
    features: [
      '1-click Auto Media Kit PDF export with Obsidian styling',
      'Live Creator Bio Link with tip jar, socials & schedule',
      'Campaign deliverable tracker & UPI/invoice generator',
    ],
    eta: 'Q2 Expansion Drop',
  },
]

export const READINESS_CHECKLIST: ReadinessItem[] = [
  {
    id: 'upi-connect',
    title: 'Configure 0%-cut UPI VPA & alert threshold',
    hint: 'Receive direct bank payouts without the 30% SuperChat platform cut.',
    actionLabel: 'Open Alerts',
    route: '/studio/alerts',
  },
  {
    id: 'obs-url',
    title: 'Add /overlay as a 1920x1080 Browser Source in OBS',
    hint: 'One unified URL renders overlays, UPI alerts, memes, chat & counters.',
    actionLabel: 'Copy OBS URL',
  },
  {
    id: 'overlay-scene',
    title: 'Pick Starting Soon & Goal Bar overlay preset',
    hint: 'Customize your canvas layout and brand accent in Overlay Studio.',
    actionLabel: 'Open Overlays',
    route: '/studio/overlays',
  },
  {
    id: 'soundbox-keys',
    title: 'Map Meme Soundbox hotkeys & test TTS volume',
    hint: 'Verify audio levels and keyboard triggers before going live.',
    actionLabel: 'Open Soundbox',
    route: '/studio/soundbox',
  },
  {
    id: 'panic-test',
    title: 'Test Privacy Panic toggle from the Studio header',
    hint: 'Confirm your OBS output switches instantaneously to Safe Mode.',
  },
]

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Customize in Browser',
    description:
      'Pick your Obsidian overlay scenes, set your UPI tip goal bar, upload meme triggers, and tune TTS voices in one tab.',
  },
  {
    step: '02',
    title: 'Copy 1 OBS URL',
    description:
      'Paste a single clean /overlay Browser Source into OBS Studio or Streamlabs. Zero plugins, zero local installs.',
  },
  {
    step: '03',
    title: 'Go Live & Earn via UPI',
    description:
      'Accept instant 0%-cut UPI tips with live TTS, fire meme sound FX, moderate unified chat, and clip highlights live.',
  },
]

export interface PricingTier {
  name: string
  price: string
  period: string
  badge?: string
  description: string
  highlighted: boolean
  ctaLabel: string
  ctaRoute: string
  features: string[]
}

export const PRICING_TIERS: PricingTier[] = [
  {
    name: 'Free Forever',
    price: '₹0',
    period: '/mo',
    description: 'Everything you need to launch a pro-grade stream with zero upfront cost.',
    highlighted: false,
    ctaLabel: 'Launch Studio Free',
    ctaRoute: '/studio',
    features: [
      'Core OBS Overlay Studio presets',
      'Instant UPI tip alerts & browser TTS',
      'Starter meme soundbox deck (10+ pads)',
      'Unified YouTube, Twitch & Kick multi-chat',
      'OBS bitrate wizard & Privacy Panic button',
    ],
  },
  {
    name: 'ovrly Pro',
    price: '₹249',
    period: '/mo',
    badge: 'CREATOR PRO',
    description: 'Unlock watermark-free packs, neural TTS voices, custom video memes, and remote control.',
    highlighted: true,
    ctaLabel: 'Start with Pro Tools',
    ctaRoute: '/studio',
    features: [
      '0% platform fee on all UPI tips',
      'Watermark-free animated overlay packs',
      'Custom MP4/WebM video memes & Screen Chaos FX',
      'Studio-grade AI TTS voices (English + Hinglish)',
      'Mobile QR Remote Control deck & cloud sync',
    ],
  },
]
