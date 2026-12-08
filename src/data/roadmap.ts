import type { RoadmapItem } from '../types/studio'

export const ROADMAP_ITEMS: RoadmapItem[] = [
  {
    id: 'multi-chat-pin',
    title: 'Unified Multi-Chat & Pin-to-Screen',
    description:
      'Merge YouTube Live, Twitch, and Kick chat in one dock and pin any viewer comment straight onto your OBS overlay.',
    status: 'SHIPPED IN V1',
    eta: 'Live in /studio/chat',
    initialVotes: 312,
  },
  {
    id: 'multistream-blast',
    title: 'Multistream & Go-Live Community Blast (Discord/WhatsApp/IG)',
    description:
      'Simultaneous RTMP bitrate splitter, 1-click Discord webhook blast, WhatsApp broadcast copy, and auto LIVE NOW story PNGs.',
    status: 'SHIPPED IN V1',
    eta: 'Live in /studio/multistream',
    initialVotes: 274,
  },
  {
    id: 'youtube-creator-suite',
    title: 'YouTube Creator Suite (Thumbnail A/B & AI Hooks)',
    description:
      'Test thumbnails inside simulated dark/light YouTube home feeds, score opening hooks, and calculate sponsorship rates.',
    status: 'IN PROGRESS',
    eta: 'Expansion Wave 1',
    initialVotes: 249,
  },
  {
    id: 'instagram-shorts-suite',
    title: 'Instagram & Shorts Suite (Safe-Zone & Teleprompter)',
    description:
      'Pixel-accurate Reels/Shorts safe-zone HUD checker, floating browser teleprompter, and high-retention hook templates.',
    status: 'DROPPING SOON',
    eta: 'Expansion Wave 1',
    initialVotes: 198,
  },
  {
    id: 'influencer-brand-hub',
    title: 'Influencer Brand Hub & Mobile Remote App',
    description:
      'Auto-generated sponsor Media Kit PDF, live creator bio link, and QR-paired phone remote control for soundbox & scenes.',
    status: 'PLANNED',
    eta: 'Expansion Wave 2',
    initialVotes: 365,
  },
]
