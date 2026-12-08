import type {
  ChatMessageItem,
  ChatPlatform,
  ChatViewerBadge,
  ContentMotionId,
  CounterWidgetState,
  HardwareEncoderId,
  MultistreamConfig,
  ScheduleSlotItem,
  TriviaQuestionItem,
} from '../types/studio'

export const INITIAL_CHAT_MESSAGES: ChatMessageItem[] = [
  {
    id: 'chat-seed-1',
    platform: 'YouTube',
    username: 'Rohan_FPS',
    message: 'Bhai that 1v4 spray transfer was unreal!! Drop crosshair code pls',
    badges: ['TIPPER'],
    timestampLabel: '21:41',
    createdAt: 1,
  },
  {
    id: 'chat-seed-2',
    platform: 'Twitch',
    username: 'KairaGG',
    message: 'W audio mix today, zero frame drops on 1080p60 🔥',
    badges: ['MOD'],
    timestampLabel: '21:42',
    createdAt: 2,
  },
  {
    id: 'chat-seed-3',
    platform: 'Kick',
    username: 'VikramPlays',
    message: 'First time catching the stream from Pune! Big W',
    badges: ['VIP'],
    timestampLabel: '21:43',
    createdAt: 3,
  },
  {
    id: 'chat-seed-4',
    platform: 'YouTube',
    username: 'Neha_Valorant',
    message: 'Use Vine Boom if you whiff the next OP shot lmao',
    badges: [],
    timestampLabel: '21:44',
    createdAt: 4,
  },
]

export const SIMULATED_CHAT_POOL: Array<{
  platform: ChatPlatform
  username: string
  message: string
  badges: ChatViewerBadge[]
}> = [
  {
    platform: 'YouTube',
    username: 'Aarav_OP',
    message: 'Clutch or kick bro, whole hostel watching on the projector 😂',
    badges: ['TIPPER'],
  },
  {
    platform: 'Twitch',
    username: 'MiraStreams',
    message: 'Obsidian Lime overlay looks so clean! Where did you build it?',
    badges: ['VIP'],
  },
  {
    platform: 'Kick',
    username: 'Kabir_99',
    message: 'LETS GOOO!! Back to back headshots 🎯',
    badges: [],
  },
  {
    platform: 'YouTube',
    username: 'DevanshMod',
    message: 'Reminder: drop a like & join Discord for custom lobbies after this match!',
    badges: ['MOD'],
  },
  {
    platform: 'Twitch',
    username: 'ZoyaGG',
    message: 'Sending ₹100 via UPI in a bit, trigger Confetti FX pls!',
    badges: ['TIPPER'],
  },
  {
    platform: 'Kick',
    username: 'Samarth_IRL',
    message: 'Chat spamming W in 3... 2... 1... WWW',
    badges: [],
  },
  {
    platform: 'YouTube',
    username: 'Ananya_VFX',
    message: 'Pin this message if you think controller aim assist is busted 😅',
    badges: ['VIP'],
  },
  {
    platform: 'Twitch',
    username: 'Rishi_Tech',
    message: 'NVENC bitrate looks razor sharp even during smoke spam!',
    badges: [],
  },
]

export const DEFAULT_MULTISTREAM_CONFIG: MultistreamConfig = {
  title: 'Ranked Grind to Radiant + 0%-Cut UPI Meme Chaos!',
  category: 'VALORANT',
  uploadSpeedMbps: 25,
  discordWebhookUrl: '',
  targets: [
    {
      id: 'youtube',
      name: 'YouTube Live',
      enabled: true,
      streamKey: 'yt-live-xxxx-xxxx-9102',
      ingestUrl: 'rtmp://a.rtmp.youtube.com/live2',
      rtmpLabel: '1440p/1080p60 Primary',
    },
    {
      id: 'twitch',
      name: 'Twitch',
      enabled: true,
      streamKey: 'live_9821034_ovrly_demo_key',
      ingestUrl: 'rtmp://bom01.contribute.live-video.net/app',
      rtmpLabel: 'Mumbai / Singapore Ingest',
    },
    {
      id: 'kick',
      name: 'Kick',
      enabled: true,
      streamKey: 'sk_kick_demo_4481_ovrly',
      ingestUrl: 'rtmps://fa723fc1b171.global-contribute.live-video.net/app',
      rtmpLabel: 'Global RTMPS Relay',
    },
    {
      id: 'instagram',
      name: 'Instagram Live',
      enabled: false,
      streamKey: '180249918273_ig_live_demo',
      ingestUrl: 'rtmps://live-upload.instagram.com:443/rtmp/',
      rtmpLabel: '9:16 Vertical Stream',
    },
  ],
}

export const DISCORD_SERVER_BLUEPRINT = [
  {
    channel: '#live-alerts',
    purpose: 'Read-only @everyone Go-Live webhook notifications & stream links.',
    permissions: 'Only Bots / Webhooks can post',
  },
  {
    channel: '#general',
    purpose: 'Main hangout lounge for viewers between streams & daily banter.',
    permissions: 'All verified members',
  },
  {
    channel: '#memes',
    purpose: 'Community memes, stream edits & Soundbox idea submissions.',
    permissions: 'Images & embeds enabled',
  },
  {
    channel: '#clips',
    purpose: 'Best Twitch/YT clips & "Clip That!" VOD highlights.',
    permissions: 'Links + clips enabled',
  },
  {
    channel: '#suggestions',
    purpose: 'Game votes, challenge ideas & UPI alert SFX requests.',
    permissions: 'Slow-mode 30s recommended',
  },
]

export const DEFAULT_COUNTER_STATE: CounterWidgetState = {
  label: 'Elden Ring Deaths',
  count: 0,
  visibleOnObs: false,
}

export const DEFAULT_SCHEDULE_SLOTS: ScheduleSlotItem[] = [
  { id: 'sch-1', day: 'Mon', timeIst: '8:30 PM IST', game: 'VALORANT Ranked' },
  { id: 'sch-2', day: 'Wed', timeIst: '9:00 PM IST', game: 'Elden Ring Boss Rush' },
  { id: 'sch-3', day: 'Fri', timeIst: '8:00 PM IST', game: 'Custom Viewers Lobby' },
  { id: 'sch-4', day: 'Sun', timeIst: '6:00 PM IST', game: 'IRL & Reddit Recap' },
]

export const TRIVIA_BANK: TriviaQuestionItem[] = [
  {
    id: 'trv-1',
    category: 'FPS Lore',
    question: 'Which VALORANT agent famously says "Watch this!" before activating Blade Storm?',
    options: ['Reyna', 'Jett', 'Neon', 'Raze'],
    answerIndex: 1,
  },
  {
    id: 'trv-2',
    category: 'Indian Gaming',
    question: 'In BGMI / PUBG Mobile, how many players start in a standard Classic Erangel match?',
    options: ['60 Players', '80 Players', '100 Players', '120 Players'],
    answerIndex: 2,
  },
  {
    id: 'trv-3',
    category: 'Soulsborne',
    question: 'In Elden Ring, what is the name of the spectral steed gifted by Melina?',
    options: ['Torrent', 'Shadowmere', 'Roach', 'Agro'],
    answerIndex: 0,
  },
  {
    id: 'trv-4',
    category: 'Stream Tech',
    question: 'What Keyframe Interval (in seconds) do YouTube, Twitch & Kick require in OBS?',
    options: ['1s', '2s', '5s', '10s'],
    answerIndex: 1,
  },
  {
    id: 'trv-5',
    category: 'Pop Culture',
    question: 'Which anime character famously yells "Domain Expansion: Infinite Void"?',
    options: ['Sukuna', 'Satoru Gojo', 'Megumi', 'Itadori'],
    answerIndex: 1,
  },
]

export interface ObsRecommendation {
  encoder: string
  bitrateKbps: number
  audioKbps: number
  keyframeInterval: string
  resolution: string
  fps: number
  preset: string
  rateControl: string
  note: string
}

export function calculateObsSettings(
  uploadSpeedMbps: number,
  hardware: HardwareEncoderId,
  content: ContentMotionId,
): ObsRecommendation {
  const safeMbps = Math.max(1, uploadSpeedMbps)
  // Reserve ~35% headroom for multiplayer ping stability
  const usableKbps = Math.floor(safeMbps * 1000 * 0.65)

  const encoder =
    hardware === 'nvenc'
      ? 'NVIDIA NVENC H.264'
      : hardware === 'amf'
        ? 'AMD HW H.264 (AMF)'
        : 'x264 (CPU Software)'

  const preset =
    hardware === 'nvenc'
      ? 'P5: Slow (Good Quality)'
      : hardware === 'amf'
        ? 'Quality (B-Frames 2)'
        : 'veryfast'

  if (usableKbps >= 6000) {
    return {
      encoder,
      bitrateKbps: content === 'chatting' ? 4500 : 6000,
      audioKbps: 160,
      keyframeInterval: '2 s',
      resolution: '1920x1080',
      fps: content === 'chatting' ? 30 : 60,
      preset,
      rateControl: 'CBR',
      note: 'Plenty of upload headroom for crystal-clear 1080p with zero game ping spikes.',
    }
  }

  if (usableKbps >= 3800) {
    return {
      encoder,
      bitrateKbps: Math.min(4500, usableKbps),
      audioKbps: 128,
      keyframeInterval: '2 s',
      resolution: content === 'fps' ? '1280x720' : '1600x900',
      fps: 60,
      preset,
      rateControl: 'CBR',
      note: '720p60/900p60 prevents pixelation blockiness in fast FPS movement on mid-tier fiber.',
    }
  }

  return {
    encoder,
    bitrateKbps: Math.max(1800, Math.min(3200, usableKbps)),
    audioKbps: 128,
    keyframeInterval: '2 s',
    resolution: '1280x720',
    fps: 30,
    preset: hardware === 'x264' ? 'superfast' : preset,
    rateControl: 'CBR',
    note: 'Optimized for mobile hotspots / constrained upload — prioritizes zero dropped frames.',
  }
}

export function calculateMultiRtmpSplit(
  uploadSpeedMbps: number,
  activePlatformCount: number,
): {
  safeBudgetKbps: number
  perPlatformKbps: number
  recommendedRes: string
  recommendedFps: number
  headroomStatus: 'Optimal' | 'Balanced' | 'Tight'
} {
  const count = Math.max(1, activePlatformCount)
  const safeBudgetKbps = Math.floor(Math.max(1, uploadSpeedMbps) * 1000 * 0.72)
  const rawPerPlatform = Math.floor(safeBudgetKbps / count)
  const perPlatformKbps = Math.max(1500, Math.min(6000, rawPerPlatform))

  if (rawPerPlatform >= 5000) {
    return {
      safeBudgetKbps,
      perPlatformKbps,
      recommendedRes: '1080p',
      recommendedFps: 60,
      headroomStatus: 'Optimal',
    }
  }

  if (rawPerPlatform >= 3200) {
    return {
      safeBudgetKbps,
      perPlatformKbps,
      recommendedRes: '720p / 900p',
      recommendedFps: 60,
      headroomStatus: 'Balanced',
    }
  }

  return {
    safeBudgetKbps,
    perPlatformKbps,
    recommendedRes: '720p',
    recommendedFps: 30,
    headroomStatus: 'Tight',
  }
}
