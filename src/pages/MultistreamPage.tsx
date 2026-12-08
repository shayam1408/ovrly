import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Gauge,
  Hash,
  HelpCircle,
  KeyRound,
  ListChecks,
  MessageSquare,
  MonitorPlay,
  Radio,
  Send,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tv,
  Wifi,
  Zap,
} from 'lucide-react'
import { useStudio } from '../context/useStudio'
import {
  DISCORD_SERVER_BLUEPRINT,
  calculateMultiRtmpSplit,
} from '../data/step4Seeds'
import type { MultistreamPlatformId, MultistreamTarget } from '../types/studio'

const DISCORD_WEBHOOK_REGEX = /^https:\/\/(discord|discordapp)\.com\/api\/webhooks\//

const QUICK_CATEGORIES = [
  'VALORANT',
  'BGMI',
  'GTA V RP',
  'Elden Ring',
  'Just Chatting',
] as const

const UPLOAD_PRESETS_MBPS = [10, 25, 50, 100] as const

const PLATFORM_STYLE: Record<
  MultistreamPlatformId,
  {
    Icon: typeof MonitorPlay
    shortCode: string
    accentHex: string
    badgeClass: string
    activeBorderClass: string
    glowClass: string
  }
> = {
  youtube: {
    Icon: MonitorPlay,
    shortCode: 'YT',
    accentHex: '#FF3B30',
    badgeClass: 'border-[#FF3B30]/40 bg-[#FF3B30]/12 text-[#FF3B30]',
    activeBorderClass: 'border-[#FF3B30]/35',
    glowClass: 'shadow-[0_0_28px_-14px_rgba(255,59,48,0.55)]',
  },
  twitch: {
    Icon: Tv,
    shortCode: 'TW',
    accentHex: '#8B5CF6',
    badgeClass: 'border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#8B5CF6]',
    activeBorderClass: 'border-[#8B5CF6]/40',
    glowClass: 'shadow-[0_0_28px_-14px_rgba(139,92,246,0.55)]',
  },
  kick: {
    Icon: Zap,
    shortCode: 'KICK',
    accentHex: '#CCFF00',
    badgeClass: 'border-[#CCFF00]/40 bg-[#CCFF00]/12 text-[#CCFF00]',
    activeBorderClass: 'border-[#CCFF00]/35',
    glowClass: 'shadow-[0_0_28px_-14px_rgba(204,255,0,0.45)]',
  },
  instagram: {
    Icon: Camera,
    shortCode: 'IG',
    accentHex: '#F472B6',
    badgeClass: 'border-pink-400/40 bg-pink-400/12 text-pink-300',
    activeBorderClass: 'border-pink-400/35',
    glowClass: 'shadow-[0_0_28px_-14px_rgba(244,114,182,0.45)]',
  },
}

const HEADROOM_BADGE: Record<
  'Optimal' | 'Balanced' | 'Tight',
  {
    pillClass: string
    barClass: string
    barWidthPct: number
    hint: string
  }
> = {
  Optimal: {
    pillClass: 'border-[#CCFF00]/45 bg-[#CCFF00]/12 text-[#CCFF00]',
    barClass: 'bg-[#CCFF00]',
    barWidthPct: 92,
    hint: 'Zero ping spikes — crisp 1080p60 multi-platform headroom.',
  },
  Balanced: {
    pillClass: 'border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#8B5CF6]',
    barClass: 'bg-[#8B5CF6]',
    barWidthPct: 68,
    hint: 'Smooth 720p/900p60 output with safe multiplayer ping buffer.',
  },
  Tight: {
    pillClass: 'border-[#FF3B30]/50 bg-[#FF3B30]/15 text-[#FF3B30]',
    barClass: 'bg-[#FF3B30]',
    barWidthPct: 38,
    hint: 'Tight upload budget — use 720p30 or disable 1 secondary target.',
  },
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + width - r, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + r)
  ctx.lineTo(x + width, y + height - r)
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
  ctx.lineTo(x + r, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return ['Live Stream Starting Now!']

  const words = clean.split(' ')
  const lines: string[] = []
  let current = ''
  let truncated = false

  const pushLine = (line: string): boolean => {
    if (lines.length < maxLines) {
      lines.push(line)
      return true
    }
    truncated = true
    return false
  }

  const pushWrappedToken = (token: string) => {
    let chunk = ''
    for (const ch of token) {
      const test = chunk + ch
      if (ctx.measureText(test).width > maxWidth && chunk.length > 0) {
        if (!pushLine(chunk)) return
        chunk = ch
      } else {
        chunk = test
      }
    }
    current = chunk
  }

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i]
    const candidate = current ? `${current} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
    } else if (!current) {
      pushWrappedToken(word)
    } else {
      if (!pushLine(current)) {
        current = ''
        break
      }
      if (ctx.measureText(word).width > maxWidth) {
        current = ''
        pushWrappedToken(word)
      } else {
        current = word
      }
    }
    if (lines.length >= maxLines && current) {
      // Wait — check if more content remains beyond maxLines
      if (i < words.length - 1) {
        truncated = true
      }
      break
    }
  }

  if (current) {
    if (lines.length < maxLines) {
      lines.push(current)
    } else {
      truncated = true
    }
  }

  if (truncated && lines.length === maxLines) {
    let last = lines[maxLines - 1]
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd()
    }
    lines[maxLines - 1] = `${last}…`
  }

  return lines
}

function drawLiveStoryCanvas(
  canvas: HTMLCanvasElement,
  params: {
    creatorHandle: string
    title: string
    category: string
    enabledTargets: MultistreamTarget[]
  },
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const W = canvas.width
  const H = canvas.height

  ctx.clearRect(0, 0, W, H)

  // 1. Base Obsidian Backdrop
  ctx.fillStyle = '#050507'
  ctx.fillRect(0, 0, W, H)

  // Atmospheric studio glows (Lime top-right, Violet bottom-left, Crimson top-left)
  const limeGlow = ctx.createRadialGradient(W * 0.88, H * 0.14, 10, W * 0.88, H * 0.14, 340)
  limeGlow.addColorStop(0, 'rgba(204, 255, 0, 0.22)')
  limeGlow.addColorStop(1, 'rgba(204, 255, 0, 0)')
  ctx.fillStyle = limeGlow
  ctx.fillRect(0, 0, W, H)

  const violetGlow = ctx.createRadialGradient(W * 0.14, H * 0.84, 10, W * 0.14, H * 0.84, 360)
  violetGlow.addColorStop(0, 'rgba(139, 92, 246, 0.24)')
  violetGlow.addColorStop(1, 'rgba(139, 92, 246, 0)')
  ctx.fillStyle = violetGlow
  ctx.fillRect(0, 0, W, H)

  const crimsonGlow = ctx.createRadialGradient(W * 0.18, H * 0.12, 8, W * 0.18, H * 0.12, 230)
  crimsonGlow.addColorStop(0, 'rgba(255, 59, 48, 0.16)')
  crimsonGlow.addColorStop(1, 'rgba(255, 59, 48, 0)')
  ctx.fillStyle = crimsonGlow
  ctx.fillRect(0, 0, W, H)

  // 2. Dot-matrix texture
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)'
  for (let gx = 20; gx < W; gx += 24) {
    for (let gy = 20; gy < H; gy += 24) {
      ctx.beginPath()
      ctx.arc(gx, gy, 1.1, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Outer sleek frame border
  drawRoundedRectPath(ctx, 18, 18, W - 36, H - 36, 28)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
  ctx.lineWidth = 2
  ctx.stroke()

  // 3. Top Header Bar: LIVE NOW badge (left) + ovrly brand mark (right)
  drawRoundedRectPath(ctx, 42, 46, 152, 44, 22)
  ctx.fillStyle = 'rgba(255, 59, 48, 0.2)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 59, 48, 0.78)'
  ctx.lineWidth = 2
  ctx.stroke()

  // Pulsing live dot
  ctx.beginPath()
  ctx.arc(68, 68, 7, 0, Math.PI * 2)
  ctx.fillStyle = '#FF3B30'
  ctx.fill()

  ctx.fillStyle = '#FFFFFF'
  ctx.font = '700 17px "JetBrains Mono", monospace'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillText('LIVE NOW', 86, 69)

  // ovrly brand mark top-right
  drawRoundedRectPath(ctx, W - 154, 46, 112, 44, 14)
  ctx.fillStyle = '#0C0C10'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  drawRoundedRectPath(ctx, W - 142, 56, 24, 24, 7)
  ctx.fillStyle = '#CCFF00'
  ctx.fill()

  ctx.beginPath()
  ctx.arc(W - 130, 68, 4.5, 0, Math.PI * 2)
  ctx.fillStyle = '#050507'
  ctx.fill()

  ctx.fillStyle = '#F4F4F5'
  ctx.font = '700 20px "Space Grotesk", sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('ovrly', W - 110, 69)

  // 4. Centerpiece Obsidian Story Card
  const cardX = 38
  const cardY = 148
  const cardW = W - 76
  const cardH = 612

  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 28)
  ctx.fillStyle = 'rgba(12, 12, 16, 0.94)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)'
  ctx.lineWidth = 2
  ctx.stroke()

  // Top Lime Accent Glow Strip inside card
  const barGrad = ctx.createLinearGradient(cardX + 32, 0, cardX + cardW - 32, 0)
  barGrad.addColorStop(0, '#CCFF00')
  barGrad.addColorStop(0.55, '#8B5CF6')
  barGrad.addColorStop(1, '#FF3B30')
  drawRoundedRectPath(ctx, cardX + 28, cardY, cardW - 56, 5, 3)
  ctx.fillStyle = barGrad
  ctx.fill()

  // Creator Handle Badge Row
  const safeHandle = (params.creatorHandle.trim() || 'ovrly.creator').replace(/^@+/, '')
  const handleLabel = `@${safeHandle}`

  // Monogram Circle
  ctx.beginPath()
  ctx.arc(cardX + 58, cardY + 62, 26, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(204, 255, 0, 0.14)'
  ctx.fill()
  ctx.strokeStyle = '#CCFF00'
  ctx.lineWidth = 2.5
  ctx.stroke()

  ctx.fillStyle = '#CCFF00'
  ctx.font = '700 22px "Space Grotesk", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(safeHandle.slice(0, 1).toUpperCase(), cardX + 58, cardY + 63)

  ctx.textAlign = 'left'
  ctx.fillStyle = '#8E8E98'
  ctx.font = '600 13px "JetBrains Mono", monospace'
  ctx.fillText('CREATOR ON AIR', cardX + 98, cardY + 49)

  ctx.fillStyle = '#CCFF00'
  ctx.font = '700 22px "JetBrains Mono", monospace'
  const clippedHandle =
    ctx.measureText(handleLabel).width > cardW - 130
      ? `${handleLabel.slice(0, 18)}…`
      : handleLabel
  ctx.fillText(clippedHandle, cardX + 98, cardY + 75)

  // Category Pill
  const safeCategory = (params.category.trim() || 'GAMING').toUpperCase()
  ctx.font = '700 15px "JetBrains Mono", monospace'
  const catTextW = Math.min(cardW - 88, ctx.measureText(safeCategory).width + 36)
  drawRoundedRectPath(ctx, cardX + 32, cardY + 116, catTextW, 38, 19)
  ctx.fillStyle = 'rgba(139, 92, 246, 0.2)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(139, 92, 246, 0.65)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.fillStyle = '#DDD6FE'
  ctx.textAlign = 'left'
  ctx.fillText(
    ctx.measureText(safeCategory).width > cardW - 120
      ? `${safeCategory.slice(0, 22)}…`
      : safeCategory,
    cardX + 50,
    cardY + 136,
  )

  // Stream Title
  const safeTitle = params.title.trim() || 'Live Stream Starting Now!'
  ctx.fillStyle = '#F4F4F5'
  ctx.font = '700 34px "Space Grotesk", sans-serif'
  ctx.textBaseline = 'top'
  const titleLines = wrapCanvasLines(ctx, safeTitle, cardW - 64, 4)
  let titleY = cardY + 178
  for (const line of titleLines) {
    ctx.fillText(line, cardX + 32, titleY)
    titleY += 46
  }

  // Divider above Active Platforms
  const divY = cardY + 404
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(cardX + 32, divY)
  ctx.lineTo(cardX + cardW - 32, divY)
  ctx.stroke()

  ctx.fillStyle = '#8E8E98'
  ctx.font = '600 13px "JetBrains Mono", monospace'
  ctx.textBaseline = 'middle'
  ctx.fillText('STREAMING LIVE ON', cardX + 32, divY + 28)

  // Active Platform Pills (wrapped cleanly into rows)
  const badges =
    params.enabledTargets.length > 0
      ? params.enabledTargets.map((t) => ({
          label: t.name,
          color: PLATFORM_STYLE[t.id].accentHex,
        }))
      : [{ label: 'ovrly Studio Preview', color: '#8E8E98' }]

  let pillX = cardX + 32
  let pillY = divY + 52
  const maxRightX = cardX + cardW - 32

  ctx.font = '700 15px "JetBrains Mono", monospace'
  for (const badge of badges) {
    const labelW = ctx.measureText(badge.label).width
    const pillW = Math.min(maxRightX - cardX - 32, labelW + 46)
    if (pillX + pillW > maxRightX) {
      pillX = cardX + 32
      pillY += 48
    }

    drawRoundedRectPath(ctx, pillX, pillY, pillW, 38, 12)
    ctx.fillStyle = '#050507'
    ctx.fill()
    ctx.strokeStyle = badge.color
    ctx.lineWidth = 1.75
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(pillX + 18, pillY + 19, 4.5, 0, Math.PI * 2)
    ctx.fillStyle = badge.color
    ctx.fill()

    ctx.fillStyle = '#F4F4F5'
    ctx.textAlign = 'left'
    ctx.fillText(badge.label, pillX + 30, pillY + 20)

    pillX += pillW + 12
  }

  // 5. Bottom CTA Banner
  drawRoundedRectPath(ctx, 42, H - 154, W - 84, 68, 20)
  ctx.fillStyle = '#CCFF00'
  ctx.fill()

  ctx.fillStyle = '#050507'
  ctx.font = '700 20px "Space Grotesk", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('JOIN THE STREAM • LINK IN BIO →', W / 2, H - 119)

  // Bottom Watermark
  ctx.fillStyle = '#8E8E98'
  ctx.font = '500 13px "JetBrains Mono", monospace'
  ctx.fillText('BUILT WITH OVRLY • ZERO-COST CREATOR STACK', W / 2, H - 48)
}

export function MultistreamPage() {
  const {
    isLive,
    alertConfig,
    multistreamConfig,
    updateMultistreamConfig,
    toggleMultistreamTarget,
    updateMultistreamTargetKey,
    pushToast,
  } = useStudio()

  // Local UI helper states (strictly transient UI controls)
  const [revealedKeys, setRevealedKeys] = useState<
    Record<MultistreamPlatformId, boolean>
  >({
    youtube: false,
    twitch: false,
    kick: false,
    instagram: false,
  })
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [uploadDraft, setUploadDraft] = useState<string | null>(null)

  // Go-Live Blast states
  const [webhookGuideOpen, setWebhookGuideOpen] = useState(false)
  const [blueprintOpen, setBlueprintOpen] = useState(true)
  const [isSendingBlast, setIsSendingBlast] = useState(false)
  const [lastBlastMode, setLastBlastMode] = useState<
    'discord-live' | 'simulated' | null
  >(null)
  const [customWatchUrl, setCustomWatchUrl] = useState('')

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const enabledTargets = useMemo(
    () => multistreamConfig.targets.filter((target) => target.enabled),
    [multistreamConfig.targets],
  )
  const enabledCount = enabledTargets.length

  const split = useMemo(
    () =>
      calculateMultiRtmpSplit(multistreamConfig.uploadSpeedMbps, enabledCount),
    [enabledCount, multistreamConfig.uploadSpeedMbps],
  )

  const headroomMeta = HEADROOM_BADGE[split.headroomStatus]

  const cleanHandle = useMemo(() => {
    const raw = alertConfig.creatorHandle.trim().replace(/^@+/, '')
    return raw || 'ovrly.creator'
  }, [alertConfig.creatorHandle])

  const safeTitle = multistreamConfig.title.trim() || 'Live Stream Starting Now!'
  const safeCategory = multistreamConfig.category.trim() || 'Gaming'
  const activePlatformsLabel = useMemo(
    () =>
      enabledTargets.length > 0
        ? enabledTargets.map((target) => target.name).join(' • ')
        : 'ovrly Studio',
    [enabledTargets],
  )

  const watchUrl = useMemo(() => {
    const trimmed = customWatchUrl.trim()
    if (trimmed) return trimmed
    return `https://youtube.com/@${encodeURIComponent(cleanHandle)}/live`
  }, [cleanHandle, customWatchUrl])

  const hypeMessage = useMemo(
    () =>
      `🔴 LIVE NOW! ${safeTitle}\n\n🎮 Playing: ${safeCategory}\n📡 Streaming on: ${activePlatformsLabel}\n👉 Watch & drop hype: ${watchUrl}\n\nPull up to chat! 🔥`,
    [activePlatformsLabel, safeCategory, safeTitle, watchUrl],
  )

  const telegramText = useMemo(
    () =>
      `🔴 LIVE NOW! ${safeTitle} | Playing ${safeCategory} on ${activePlatformsLabel}`,
    [activePlatformsLabel, safeCategory, safeTitle],
  )

  const trimmedWebhook = multistreamConfig.discordWebhookUrl.trim()
  const isValidDiscordWebhook = DISCORD_WEBHOOK_REGEX.test(trimmedWebhook)

  // Pure canvas rendering inside useEffect (zero setState inside useEffect)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const params = {
      creatorHandle: cleanHandle,
      title: safeTitle,
      category: safeCategory,
      enabledTargets,
    }

    drawLiveStoryCanvas(canvas, params)

    let cancelled = false
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled && canvasRef.current) {
          drawLiveStoryCanvas(canvasRef.current, params)
        }
      })
    }

    return () => {
      cancelled = true
    }
  }, [cleanHandle, enabledTargets, safeCategory, safeTitle])

  const triggerCopy = useCallback(
    async (text: string, markerId: string, toastTitle: string, toastDesc?: string) => {
      try {
        await navigator.clipboard.writeText(text)
        setCopiedId(markerId)
        pushToast(toastTitle, toastDesc, 'lime')
        if (copyTimerRef.current) {
          window.clearTimeout(copyTimerRef.current)
        }
        copyTimerRef.current = window.setTimeout(() => {
          setCopiedId(null)
          copyTimerRef.current = null
        }, 2000)
      } catch {
        pushToast('Clipboard blocked', 'Select and copy the text manually.', 'neutral')
      }
    },
    [pushToast],
  )

  const toggleRevealKey = (id: MultistreamPlatformId) => {
    setRevealedKeys((prev) => ({
      ...prev,
      [id]: !prev[id],
    }))
  }

  const commitUploadSpeed = (rawValue: number) => {
    const clamped = Math.max(2, Math.min(100, Math.round(rawValue)))
    updateMultistreamConfig({ uploadSpeedMbps: clamped })
  }

  const handleSendTestBlast = async (e?: FormEvent) => {
    e?.preventDefault()
    if (isSendingBlast) return

    const payload = {
      content: `@everyone 🔴 **LIVE NOW!** @${cleanHandle} just went live playing **${safeCategory}**!`,
      embeds: [
        {
          title: safeTitle,
          description: `Streaming live on **${activePlatformsLabel}**. Pull up and drop a hype message!`,
          color: 13434624, // 0xCCFF00
          fields: [
            { name: 'Creator', value: `@${cleanHandle}`, inline: true },
            { name: 'Category', value: safeCategory, inline: true },
            { name: 'Platforms', value: activePlatformsLabel, inline: false },
          ],
          footer: {
            text: 'ovrly Go-Live Community Blast',
          },
        },
      ],
    }

    if (!isValidDiscordWebhook) {
      setLastBlastMode('simulated')
      pushToast(
        'Simulated Discord Blast confirmed!',
        '@everyone "LIVE NOW!" embed verified. Paste a Discord webhook URL to post live.',
        'lime',
      )
      return
    }

    setIsSendingBlast(true)
    try {
      const response = await fetch(trimmedWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        setLastBlastMode('discord-live')
        pushToast(
          'Discord Webhook Blast sent!',
          'Your @everyone LIVE embed posted to your Discord server.',
          'lime',
        )
      } else {
        setLastBlastMode('simulated')
        pushToast(
          `Discord returned HTTP ${response.status}`,
          'Simulated blast preview verified — check webhook URL/permissions and try again.',
          'violet',
        )
      }
    } catch {
      setLastBlastMode('simulated')
      pushToast(
        'Webhook fetch fallback triggered',
        'Browser/CORS blocked direct POST — simulated @everyone blast preview confirmed.',
        'violet',
      )
    } finally {
      setIsSendingBlast(false)
    }
  }

  const handleDownloadStoryPng = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    try {
      const dataUrl = canvas.toDataURL('image/png')
      const link = document.createElement('a')
      link.download = 'ovrly-live-story.png'
      link.href = dataUrl
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      pushToast(
        'Story PNG downloaded!',
        'Saved ovrly-live-story.png (540×960) — ready for IG & WhatsApp Status.',
        'lime',
      )
    } catch {
      pushToast(
        'Export unavailable',
        'Unable to export canvas PNG in this browser context.',
        'crimson',
      )
    }
  }

  const handleCopyBlueprintChecklist = () => {
    const checklistText = [
      `ovrly Starter Discord Server Blueprint (@${cleanHandle})`,
      '==================================================',
      ...DISCORD_SERVER_BLUEPRINT.map(
        (item, index) =>
          `[ ] ${index + 1}. ${item.channel} — ${item.purpose} (Perms: ${item.permissions})`,
      ),
    ].join('\n')

    void triggerCopy(
      checklistText,
      'discord-blueprint',
      'Server checklist copied',
      '5 starter channels & permissions copied to clipboard.',
    )
  }

  const primaryEnabledName = enabledTargets[0]?.name ?? 'YouTube Live'

  return (
    <div className="space-y-6">
      {/* Top Command Center Telemetry Header */}
      <section className="obsidian-card relative overflow-hidden rounded-2xl p-4 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[#CCFF00]/[0.08] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-12 h-48 w-48 rounded-full bg-[#8B5CF6]/[0.08] blur-3xl"
        />

        <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CCFF00]/40 bg-[#CCFF00]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#CCFF00]">
                <Radio className="h-3 w-3" />
                <span>₹0 Multistream Hub</span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                  isLive
                    ? 'border-[#FF3B30]/60 bg-[#FF3B30]/15 text-[#FF3B30]'
                    : 'border-white/10 bg-[#050507] text-[#8E8E98]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isLive ? 'animate-pulse bg-[#FF3B30]' : 'bg-white/30'
                  }`}
                />
                <span>{isLive ? 'LIVE ON AIR' : 'PRE-STREAM PREP'}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#DDD6FE]">
                <Sparkles className="h-3 w-3 text-[#8B5CF6]" />
                <span>Save ₹1,500+/mo vs Cloud Relays</span>
              </span>
            </div>

            <h2 className="mt-2.5 font-display text-xl font-bold tracking-tight text-[#F4F4F5] sm:text-2xl">
              Multistream Command Center &amp; Community Blast
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#8E8E98] sm:text-sm">
              Set one unified stream title, split your OBS Multi-RTMP upload
              bitrate across YouTube, Twitch, Kick &amp; IG for ₹0, and fire
              1-click Discord, WhatsApp &amp; 9:16 Story blasts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span className="rounded-lg border border-white/10 bg-[#050507] px-2.5 py-1.5 text-[#F4F4F5]">
              Targets{' '}
              <span className="text-[#CCFF00]">
                {enabledCount}/{multistreamConfig.targets.length}
              </span>
            </span>
            <span className="rounded-lg border border-white/10 bg-[#050507] px-2.5 py-1.5 text-[#F4F4F5]">
              Per Stream{' '}
              <span className="text-[#CCFF00]">
                {split.perPlatformKbps.toLocaleString()} kbps
              </span>
            </span>
            <span className="rounded-lg border border-white/10 bg-[#050507] px-2.5 py-1.5 text-[#F4F4F5]">
              Preset{' '}
              <span className="text-[#8B5CF6]">
                {split.recommendedRes} • {split.recommendedFps}fps
              </span>
            </span>
          </div>
        </div>
      </section>

      {/* SECTION 1: Unified Stream Metadata + Platform Target Cards */}
      <section className="obsidian-card min-w-0 rounded-2xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#CCFF00]/35 bg-[#CCFF00]/10 font-mono text-xs font-bold text-[#CCFF00]">
              01
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-[#F4F4F5] sm:text-lg">
                Multistream Command Center
              </h3>
              <p className="text-xs text-[#8E8E98]">
                Unified metadata + RTMP ingest endpoints &amp; masked stream keys
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#050507] px-2.5 py-1 font-mono text-[10px] text-[#8E8E98]">
            <KeyRound className="h-3 w-3 text-[#CCFF00]" />
            <span>In-Memory Only • Never Saved to LocalStorage</span>
          </span>
        </div>

        {/* Unified Title & Game/Category Inputs */}
        <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-white/[0.08] bg-[#050507] p-4 md:grid-cols-12">
          <div className="min-w-0 md:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="multistream-title"
                className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
              >
                Unified Stream Title
              </label>
              <span className="font-mono text-[10px] tabular-nums text-[#8E8E98]">
                {multistreamConfig.title.length}/100
              </span>
            </div>
            <input
              id="multistream-title"
              type="text"
              maxLength={100}
              value={multistreamConfig.title}
              onChange={(e) => updateMultistreamConfig({ title: e.target.value })}
              placeholder="e.g. Ranked Grind to Radiant + 0%-Cut UPI Meme Chaos!"
              className="mt-1.5 w-full min-w-0 rounded-xl border border-white/10 bg-[#0C0C10] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder-[#8E8E98]/60 transition-colors focus:border-[#CCFF00]/60 focus:outline-none"
            />
          </div>

          <div className="min-w-0 md:col-span-5">
            <label
              htmlFor="multistream-category"
              className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
            >
              Game / Category
            </label>
            <input
              id="multistream-category"
              type="text"
              maxLength={50}
              value={multistreamConfig.category}
              onChange={(e) =>
                updateMultistreamConfig({ category: e.target.value })
              }
              placeholder="e.g. VALORANT, BGMI, Just Chatting"
              className="mt-1.5 w-full min-w-0 rounded-xl border border-white/10 bg-[#0C0C10] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder-[#8E8E98]/60 transition-colors focus:border-[#CCFF00]/60 focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_CATEGORIES.map((cat) => {
                const active =
                  multistreamConfig.category.trim().toLowerCase() ===
                  cat.toLowerCase()
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => updateMultistreamConfig({ category: cat })}
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors ${
                      active
                        ? 'border-[#CCFF00]/55 bg-[#CCFF00]/15 text-[#CCFF00]'
                        : 'border-white/10 bg-[#0C0C10] text-[#8E8E98] hover:border-white/25 hover:text-[#F4F4F5]'
                    }`}
                  >
                    {cat}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* 4 Platform Target Cards */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {multistreamConfig.targets.map((target) => {
            const style = PLATFORM_STYLE[target.id]
            const Icon = style.Icon
            const isRevealed = Boolean(revealedKeys[target.id])
            const rtmpCopyKey = `rtmp-${target.id}`
            const keyCopyKey = `key-${target.id}`

            return (
              <div
                key={target.id}
                className={`min-w-0 rounded-2xl border bg-[#050507] p-4 transition-all ${
                  target.enabled
                    ? `${style.activeBorderClass} ${style.glowClass}`
                    : 'border-white/[0.06] opacity-75'
                }`}
              >
                {/* Card Top Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${style.badgeClass}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="truncate font-display text-sm font-bold text-[#F4F4F5] sm:text-base">
                          {target.name}
                        </h4>
                        <span
                          className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                            target.enabled
                              ? 'border-[#CCFF00]/35 bg-[#CCFF00]/10 text-[#CCFF00]'
                              : 'border-white/10 bg-[#0C0C10] text-[#8E8E98]'
                          }`}
                        >
                          {target.enabled
                            ? `${split.perPlatformKbps.toLocaleString()} kbps`
                            : 'STANDBY'}
                        </span>
                      </div>
                      <p className="truncate font-mono text-[11px] text-[#8E8E98]">
                        {target.rtmpLabel}
                      </p>
                    </div>
                  </div>

                  {/* Enable / Disable Switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={target.enabled}
                    aria-label={`Toggle ${target.name} multistream target`}
                    onClick={() => toggleMultistreamTarget(target.id)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] ${
                      target.enabled
                        ? 'border-[#CCFF00]/70 bg-[#CCFF00]'
                        : 'border-white/15 bg-[#0C0C10]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full transition-transform ${
                        target.enabled
                          ? 'translate-x-5.5 bg-[#050507]'
                          : 'translate-x-1 bg-[#8E8E98]'
                      }`}
                    />
                  </button>
                </div>

                {/* RTMP Ingest URL */}
                <div className="mt-4 rounded-xl border border-white/[0.07] bg-[#0C0C10] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                      RTMP Ingest URL
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void triggerCopy(
                          target.ingestUrl,
                          rtmpCopyKey,
                          `${target.name} RTMP URL copied`,
                          target.ingestUrl,
                        )
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/10 bg-[#050507] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/50 hover:text-[#CCFF00]"
                    >
                      {copiedId === rtmpCopyKey ? (
                        <>
                          <Check className="h-3 w-3 text-[#CCFF00]" />
                          <span className="text-[#CCFF00]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p
                    title={target.ingestUrl}
                    className="mt-1.5 break-all font-mono text-[11px] leading-relaxed text-[#F4F4F5]"
                  >
                    {target.ingestUrl}
                  </p>
                </div>

                {/* Editable Masked Stream Key */}
                <div className="mt-3 rounded-xl border border-white/[0.07] bg-[#0C0C10] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`stream-key-${target.id}`}
                      className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                    >
                      Stream Key
                    </label>
                    <span className="font-mono text-[10px] text-[#8E8E98]">
                      {isRevealed ? 'Visible' : 'Masked'}
                    </span>
                  </div>

                  <div className="mt-1.5 flex min-w-0 items-center gap-1.5">
                    <input
                      id={`stream-key-${target.id}`}
                      type={isRevealed ? 'text' : 'password'}
                      value={target.streamKey}
                      onChange={(e) =>
                        updateMultistreamTargetKey(target.id, e.target.value)
                      }
                      placeholder="Paste platform stream key..."
                      autoComplete="off"
                      spellCheck={false}
                      className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#050507] px-2.5 py-1.5 font-mono text-xs text-[#F4F4F5] placeholder-[#8E8E98]/60 transition-colors focus:border-[#CCFF00]/60 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => toggleRevealKey(target.id)}
                      aria-label={
                        isRevealed
                          ? `Hide ${target.name} stream key`
                          : `Show ${target.name} stream key`
                      }
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#050507] text-[#8E8E98] transition-colors hover:border-white/25 hover:text-[#F4F4F5]"
                    >
                      {isRevealed ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void triggerCopy(
                          target.streamKey,
                          keyCopyKey,
                          `${target.name} Stream Key copied`,
                          'Keep your stream key private before showing OBS.',
                        )
                      }
                      aria-label={`Copy ${target.name} stream key`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#050507] text-[#8E8E98] transition-colors hover:border-[#CCFF00]/50 hover:text-[#CCFF00]"
                    >
                      {copiedId === keyCopyKey ? (
                        <Check className="h-3.5 w-3.5 text-[#CCFF00]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* SECTION 2: Free OBS Multi-RTMP Bitrate Splitter + 3-Step ₹0 Guide */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Bitrate Splitter Calculator */}
        <div className="obsidian-card min-w-0 rounded-2xl p-4 sm:p-6 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#CCFF00]/35 bg-[#CCFF00]/10 font-mono text-xs font-bold text-[#CCFF00]">
                02
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold text-[#F4F4F5] sm:text-lg">
                  Free OBS Multi-RTMP Bitrate Splitter
                </h3>
                <p className="text-xs text-[#8E8E98]">
                  Auto-computes safe per-platform CBR bitrate for {Math.max(1, enabledCount)}{' '}
                  active stream{enabledCount === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${headroomMeta.pillClass}`}
            >
              <Gauge className="h-3 w-3" />
              <span>Headroom: {split.headroomStatus}</span>
            </span>
          </div>

          {enabledCount === 0 && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 py-2 font-mono text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
              <span>
                No platforms toggled ON above — calculating baseline 1-platform
                bitrate split.
              </span>
            </div>
          )}

          {/* Upload Speed Slider + Input */}
          <div className="mt-5 rounded-xl border border-white/[0.08] bg-[#050507] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label
                htmlFor="multistream-upload-slider"
                className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
              >
                <Wifi className="h-3.5 w-3.5 text-[#CCFF00]" />
                <span>Internet Upload Speed (Mbps)</span>
              </label>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={2}
                  max={100}
                  aria-label="Upload speed in Mbps"
                  value={uploadDraft ?? String(multistreamConfig.uploadSpeedMbps)}
                  onChange={(e) => {
                    const raw = e.target.value
                    setUploadDraft(raw)
                    if (raw.trim() === '') return
                    const parsed = Number(raw)
                    if (!Number.isNaN(parsed)) {
                      commitUploadSpeed(parsed)
                    }
                  }}
                  onBlur={() => {
                    if (uploadDraft !== null) {
                      const parsed = Number(uploadDraft)
                      if (!Number.isNaN(parsed) && uploadDraft.trim() !== '') {
                        commitUploadSpeed(parsed)
                      }
                      setUploadDraft(null)
                    }
                  }}
                  className="w-20 rounded-lg border border-white/15 bg-[#0C0C10] px-2.5 py-1 text-right font-mono text-xs font-bold tabular-nums text-[#CCFF00] focus:border-[#CCFF00]/60 focus:outline-none"
                />
                <span className="font-mono text-xs text-[#8E8E98]">Mbps</span>
              </div>
            </div>

            <input
              id="multistream-upload-slider"
              type="range"
              min={2}
              max={100}
              step={1}
              value={multistreamConfig.uploadSpeedMbps}
              onChange={(e) => commitUploadSpeed(Number(e.target.value))}
              className="mt-3 h-2 w-full cursor-pointer accent-[#CCFF00]"
            />

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {UPLOAD_PRESETS_MBPS.map((mbps) => (
                  <button
                    key={mbps}
                    type="button"
                    onClick={() => {
                      setUploadDraft(null)
                      commitUploadSpeed(mbps)
                    }}
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                      multistreamConfig.uploadSpeedMbps === mbps
                        ? 'border-[#CCFF00]/60 bg-[#CCFF00]/15 text-[#CCFF00]'
                        : 'border-white/10 bg-[#0C0C10] text-[#8E8E98] hover:border-white/25 hover:text-[#F4F4F5]'
                    }`}
                  >
                    {mbps} Mbps
                  </button>
                ))}
              </div>
              <span className="font-mono text-[10px] text-[#8E8E98]">
                Range: 2–100 Mbps
              </span>
            </div>
          </div>

          {/* 4 Exact Output Metrics */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#CCFF00]/25 bg-[#050507] p-3.5">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                Per-Platform Bitrate
              </span>
              <span className="mt-1 block font-mono text-xl font-bold tabular-nums text-[#CCFF00]">
                {split.perPlatformKbps.toLocaleString()} kbps
              </span>
              <span className="mt-0.5 block text-[11px] text-[#8E8E98]">
                Set CBR in OBS for each target
              </span>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#050507] p-3.5">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                Recommended Resolution &amp; FPS
              </span>
              <span className="mt-1 block font-mono text-xl font-bold tabular-nums text-[#F4F4F5]">
                {split.recommendedRes} • {split.recommendedFps} FPS
              </span>
              <span className="mt-0.5 block text-[11px] text-[#8E8E98]">
                2s Keyframe Interval • High Profile
              </span>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#050507] p-3.5">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                Total Safe Budget (72%)
              </span>
              <span className="mt-1 block font-mono text-xl font-bold tabular-nums text-[#8B5CF6]">
                {split.safeBudgetKbps.toLocaleString()} kbps
              </span>
              <span className="mt-0.5 block text-[11px] text-[#8E8E98]">
                28% upload reserved for low game ping
              </span>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#050507] p-3.5">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                Headroom Status
              </span>
              <div className="mt-1 flex items-center gap-2">
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono text-sm font-bold ${headroomMeta.pillClass}`}
                >
                  {split.headroomStatus}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${headroomMeta.barClass}`}
                  style={{ width: `${headroomMeta.barWidthPct}%` }}
                />
              </div>
              <span className="mt-1.5 block text-[11px] text-[#8E8E98]">
                {headroomMeta.hint}
              </span>
            </div>
          </div>
        </div>

        {/* 3-Step Zero-Cost OBS Multi-RTMP Guide */}
        <div className="obsidian-card flex min-w-0 flex-col justify-between rounded-2xl p-4 sm:p-6 xl:col-span-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#CCFF00]" />
                <h3 className="font-display text-base font-bold text-[#F4F4F5]">
                  ₹0 OBS Multi-RTMP Setup
                </h3>
              </div>

              <div className="flex items-center gap-1.5 font-mono text-[10px]">
                <span className="rounded-md border border-[#CCFF00]/40 bg-[#CCFF00]/12 px-2 py-0.5 font-bold text-[#CCFF00]">
                  ₹0 Forever
                </span>
                <span className="rounded-md border border-white/10 bg-[#050507] px-2 py-0.5 text-[#8E8E98] line-through">
                  ₹1,500+/mo
                </span>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#8E8E98]">
              Skip paid cloud restreaming relays. Broadcast from your PC to all{' '}
              <span className="font-semibold text-[#F4F4F5]">
                {Math.max(1, enabledCount)} active platforms
              </span>{' '}
              directly using the free open-source OBS Multiple RTMP plugin.
            </p>

            <ol className="mt-4 space-y-3">
              <li className="rounded-xl border border-white/[0.07] bg-[#050507] p-3.5">
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#CCFF00]/35 bg-[#CCFF00]/10 font-mono text-[11px] font-bold text-[#CCFF00]">
                    1
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F4F4F5]">
                      Install the Free OBS Multiple RTMP Plugin
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#8E8E98]">
                      Download <span className="font-mono text-[#F4F4F5]">obs-multi-rtmp</span>{' '}
                      (open-source, ₹0) and restart OBS Studio to reveal the{' '}
                      <span className="text-[#CCFF00]">Multiple Output</span> dock.
                    </p>
                  </div>
                </div>
              </li>

              <li className="rounded-xl border border-white/[0.07] bg-[#050507] p-3.5">
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#CCFF00]/35 bg-[#CCFF00]/10 font-mono text-[11px] font-bold text-[#CCFF00]">
                    2
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F4F4F5]">
                      Configure Main OBS Output for {primaryEnabledName}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#8E8E98]">
                      Set Output to{' '}
                      <span className="font-mono text-[#CCFF00]">
                        {split.perPlatformKbps.toLocaleString()} kbps CBR
                      </span>
                      ,{' '}
                      <span className="font-mono text-[#F4F4F5]">
                        {split.recommendedRes} @ {split.recommendedFps} FPS
                      </span>
                      , and Keyframe Interval{' '}
                      <span className="font-mono text-[#F4F4F5]">2s</span>.
                    </p>
                  </div>
                </div>
              </li>

              <li className="rounded-xl border border-white/[0.07] bg-[#050507] p-3.5">
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#CCFF00]/35 bg-[#CCFF00]/10 font-mono text-[11px] font-bold text-[#CCFF00]">
                    3
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F4F4F5]">
                      Add Secondary Targets &amp; Share 1 GPU Encode
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#8E8E98]">
                      Click <span className="text-[#F4F4F5]">Add New Target</span> for
                      each remaining platform, paste its RTMP URL + Stream Key
                      above, and pick{' '}
                      <span className="font-mono text-[#8B5CF6]">
                        &ldquo;Get from OBS&rdquo;
                      </span>{' '}
                      so your GPU encodes once!
                    </p>
                  </div>
                </div>
              </li>
            </ol>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[#CCFF00]/25 bg-[#CCFF00]/[0.06] px-3.5 py-2.5 font-mono text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-[#CCFF00]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Zero cloud relay delay • ₹18,000+/yr saved</span>
            </span>
          </div>
        </div>
      </section>

      {/* SECTION 3: Go-Live Community Blast (Zero-Tech Creator Growth) */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 font-mono text-xs font-bold text-[#8B5CF6]">
              03
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-bold text-[#F4F4F5] sm:text-xl">
                Go-Live Community Blast
              </h3>
              <p className="text-xs text-[#8E8E98]">
                Zero-tech growth kit: 1-click Discord webhook ping, WhatsApp/Telegram
                hype text, 9:16 IG Story PNG &amp; server blueprint
              </p>
            </div>
          </div>

          <span className="rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#DDD6FE]">
            Zero-Bot Growth Kit
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left Column: A (Discord Blast), B (WhatsApp/Telegram), D (Blueprint) */}
          <div className="min-w-0 space-y-6 xl:col-span-7">
            {/* A. 1-Click Discord Webhook Blast */}
            <div className="obsidian-card min-w-0 rounded-2xl p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#DDD6FE]">
                      A
                    </span>
                    <h4 className="font-display text-base font-bold text-[#F4F4F5]">
                      1-Click Discord Webhook Blast
                    </h4>
                  </div>
                  <p className="mt-1 text-xs text-[#8E8E98]">
                    Fire an instant <code className="text-[#DDD6FE]">@everyone</code>{' '}
                    &ldquo;I&apos;m LIVE!&rdquo; rich embed to your{' '}
                    <code className="text-[#CCFF00]">#live-alerts</code> channel.
                  </p>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                    isValidDiscordWebhook
                      ? 'border-[#CCFF00]/40 bg-[#CCFF00]/12 text-[#CCFF00]'
                      : trimmedWebhook.length > 0
                        ? 'border-[#FF3B30]/45 bg-[#FF3B30]/12 text-[#FF3B30]'
                        : 'border-white/10 bg-[#050507] text-[#8E8E98]'
                  }`}
                >
                  {isValidDiscordWebhook ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Webhook Ready</span>
                    </>
                  ) : trimmedWebhook.length > 0 ? (
                    <>
                      <AlertTriangle className="h-3 w-3" />
                      <span>Use discord.com/api/webhooks/...</span>
                    </>
                  ) : (
                    <span>Simulation Mode</span>
                  )}
                </span>
              </div>

              <form onSubmit={handleSendTestBlast} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="discord-webhook-url"
                    className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                  >
                    Discord Webhook URL
                  </label>
                  <input
                    id="discord-webhook-url"
                    type="url"
                    value={multistreamConfig.discordWebhookUrl}
                    onChange={(e) =>
                      updateMultistreamConfig({ discordWebhookUrl: e.target.value })
                    }
                    placeholder="https://discord.com/api/webhooks/123456789/abcdef..."
                    className="mt-1.5 w-full min-w-0 rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 font-mono text-xs text-[#F4F4F5] placeholder-[#8E8E98]/60 transition-colors focus:border-[#8B5CF6]/65 focus:outline-none"
                  />
                </div>

                {/* Collapsible 20-second Webhook Helper Drawer */}
                <div className="rounded-xl border border-white/[0.08] bg-[#050507]">
                  <button
                    type="button"
                    aria-expanded={webhookGuideOpen}
                    onClick={() => setWebhookGuideOpen((prev) => !prev)}
                    className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-[#F4F4F5] transition-colors hover:text-[#CCFF00]"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <HelpCircle className="h-4 w-4 shrink-0 text-[#8B5CF6]" />
                      <span className="truncate">
                        How to copy a Webhook in 20 seconds
                      </span>
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#8E8E98] transition-transform duration-200 ${
                        webhookGuideOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {webhookGuideOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden border-t border-white/[0.07]"
                      >
                        <ol className="space-y-2 px-3.5 py-3 text-xs text-[#8E8E98]">
                          <li className="flex items-start gap-2">
                            <span className="font-mono font-bold text-[#CCFF00]">
                              1.
                            </span>
                            <span>
                              In Discord, click the gear icon next to your{' '}
                              <code className="text-[#F4F4F5]">#live-alerts</code>{' '}
                              channel (<strong className="text-[#F4F4F5]">Edit Channel</strong>).
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="font-mono font-bold text-[#CCFF00]">
                              2.
                            </span>
                            <span>
                              Open <strong className="text-[#F4F4F5]">Integrations</strong>{' '}
                              &rarr; <strong className="text-[#F4F4F5]">Webhooks</strong>{' '}
                              &rarr; click <strong className="text-[#F4F4F5]">New Webhook</strong>.
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="font-mono font-bold text-[#CCFF00]">
                              3.
                            </span>
                            <span>
                              Tap <strong className="text-[#F4F4F5]">Copy Webhook URL</strong>{' '}
                              and paste it above. Zero coding or bots required!
                            </span>
                          </li>
                        </ol>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Live Obsidian Discord @everyone Embed Preview */}
                <div className="rounded-xl border border-white/[0.08] bg-[#050507] p-3.5 sm:p-4">
                  <div className="flex items-center justify-between gap-2 pb-2.5">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                      Live Discord Embed Preview
                    </span>
                    {lastBlastMode && (
                      <span
                        className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          lastBlastMode === 'discord-live'
                            ? 'border-[#CCFF00]/45 bg-[#CCFF00]/12 text-[#CCFF00]'
                            : 'border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#DDD6FE]'
                        }`}
                      >
                        {lastBlastMode === 'discord-live'
                          ? 'Posted to Discord'
                          : 'Simulated Blast Verified'}
                      </span>
                    )}
                  </div>

                  <div className="rounded-xl border border-white/[0.07] bg-[#121318] p-3.5">
                    {/* Bot Message Author Line */}
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#CCFF00]/50 bg-[#050507] font-display text-xs font-bold text-[#CCFF00]">
                        ov
                      </div>
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-[#F4F4F5]">
                          ovrly Live Bot
                        </span>
                        <span className="rounded bg-[#5865F2] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                          APP
                        </span>
                        <span className="font-mono text-[10px] text-[#8E8E98]">
                          Today
                        </span>
                      </div>
                    </div>

                    {/* @everyone ping text */}
                    <p className="mt-2.5 break-words text-xs leading-relaxed text-[#E4E4E7]">
                      <span className="mr-1.5 inline-block rounded bg-[#5865F2]/25 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#A5B4FC]">
                        @everyone
                      </span>
                      <span className="mr-1 font-bold text-[#FF3B30]">
                        🔴 LIVE NOW!
                      </span>
                      <span className="font-semibold text-[#CCFF00]">
                        @{cleanHandle}
                      </span>{' '}
                      just went live playing{' '}
                      <span className="font-semibold text-[#F4F4F5]">
                        {safeCategory}
                      </span>
                      !
                    </p>

                    {/* Rich Embed Card */}
                    <div className="mt-3 rounded-r-lg border border-white/[0.08] border-l-4 border-l-[#CCFF00] bg-[#0C0C10] p-3">
                      <p className="font-mono text-[10px] font-semibold text-[#CCFF00]">
                        @{cleanHandle}
                      </p>
                      <p className="mt-1 break-words font-display text-sm font-bold text-[#F4F4F5]">
                        {safeTitle}
                      </p>
                      <p className="mt-1 text-[11px] text-[#8E8E98]">
                        Streaming live on{' '}
                        <span className="text-[#F4F4F5]">
                          {activePlatformsLabel}
                        </span>
                        . Pull up and drop a hype message!
                      </p>

                      <div className="mt-3 grid grid-cols-1 gap-2 border-t border-white/[0.06] pt-2.5 sm:grid-cols-2">
                        <div>
                          <span className="block font-mono text-[9px] uppercase text-[#8E8E98]">
                            Category
                          </span>
                          <span className="text-xs font-semibold text-[#F4F4F5]">
                            {safeCategory}
                          </span>
                        </div>
                        <div>
                          <span className="block font-mono text-[9px] uppercase text-[#8E8E98]">
                            Platforms
                          </span>
                          <span className="text-xs font-semibold text-[#CCFF00]">
                            {activePlatformsLabel}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    disabled={isSendingBlast}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#CCFF00] px-4 py-2.5 text-xs font-bold text-[#050507] shadow-[0_0_24px_-8px_rgba(204,255,0,0.65)] transition-all hover:bg-[#d8ff33] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                  >
                    <Send className="h-3.5 w-3.5 stroke-[2.5]" />
                    <span>
                      {isSendingBlast
                        ? 'Sending Blast…'
                        : isValidDiscordWebhook
                          ? 'Send Test Blast to Discord'
                          : 'Send Test Blast (Simulated)'}
                    </span>
                  </button>

                  <span className="font-mono text-[10px] text-[#8E8E98]">
                    {isValidDiscordWebhook
                      ? 'Posts real JSON payload to Discord'
                      : 'Safe preview mode until webhook URL is pasted'}
                  </span>
                </div>
              </form>
            </div>

            {/* B. 1-Tap WhatsApp / Telegram Broadcast */}
            <div className="obsidian-card min-w-0 rounded-2xl p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-[#CCFF00]/40 bg-[#CCFF00]/12 px-2 py-0.5 font-mono text-[10px] font-bold text-[#CCFF00]">
                    B
                  </span>
                  <div>
                    <h4 className="font-display text-base font-bold text-[#F4F4F5]">
                      1-Tap WhatsApp &amp; Telegram Broadcast
                    </h4>
                    <p className="text-xs text-[#8E8E98]">
                      Auto-generated hype blast with title, category &amp; watch link
                    </p>
                  </div>
                </div>

                <Share2 className="h-4 w-4 text-[#CCFF00]" />
              </div>

              <div className="mt-4 space-y-3.5">
                <div>
                  <label
                    htmlFor="watch-link-input"
                    className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                  >
                    Creator Watch Link (Optional Override)
                  </label>
                  <input
                    id="watch-link-input"
                    type="url"
                    value={customWatchUrl}
                    onChange={(e) => setCustomWatchUrl(e.target.value)}
                    placeholder={`https://youtube.com/@${cleanHandle}/live`}
                    className="mt-1.5 w-full min-w-0 rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2 font-mono text-xs text-[#F4F4F5] placeholder-[#8E8E98]/60 transition-colors focus:border-[#CCFF00]/60 focus:outline-none"
                  />
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-[#050507] p-3.5">
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                    Generated Hype Message
                  </span>
                  <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-[#F4F4F5]">
                    {hypeMessage}
                  </pre>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      void triggerCopy(
                        hypeMessage,
                        'broadcast-msg',
                        'Broadcast message copied',
                        'Ready to paste into WhatsApp groups, IG Broadcast, or X.',
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#CCFF00]/45 bg-[#CCFF00]/12 px-3.5 py-2 text-xs font-bold text-[#CCFF00] transition-colors hover:bg-[#CCFF00] hover:text-[#050507]"
                  >
                    {copiedId === 'broadcast-msg' ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Message</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(hypeMessage)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-400/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:border-emerald-400/70 hover:bg-emerald-400/20"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>WhatsApp</span>
                    <ExternalLink className="h-3 w-3 opacity-80" />
                  </a>

                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(
                      watchUrl,
                    )}&text=${encodeURIComponent(telegramText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-400/10 px-3.5 py-2 text-xs font-semibold text-sky-300 transition-colors hover:border-sky-400/70 hover:bg-sky-400/20"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Telegram</span>
                    <ExternalLink className="h-3 w-3 opacity-80" />
                  </a>
                </div>
              </div>
            </div>

            {/* D. Starter Discord Server Blueprint */}
            <div className="obsidian-card min-w-0 rounded-2xl p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  aria-expanded={blueprintOpen}
                  onClick={() => setBlueprintOpen((prev) => !prev)}
                  className="flex w-full min-w-0 items-center gap-2.5 text-left sm:w-auto sm:flex-1"
                >
                  <span className="rounded-md border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#DDD6FE]">
                    D
                  </span>
                  <div className="min-w-0">
                    <h4 className="truncate font-display text-base font-bold text-[#F4F4F5]">
                      Starter Discord Server Blueprint
                    </h4>
                    <p className="truncate text-xs text-[#8E8E98]">
                      {DISCORD_SERVER_BLUEPRINT.length} essential channels for
                      zero-clutter creator communities
                    </p>
                  </div>
                  <ChevronDown
                    className={`ml-1 h-4 w-4 shrink-0 text-[#8E8E98] transition-transform duration-200 ${
                      blueprintOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={handleCopyBlueprintChecklist}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-[#050507] px-3 py-2 font-mono text-xs font-semibold text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/50 hover:text-[#CCFF00]"
                >
                  {copiedId === 'discord-blueprint' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#CCFF00]" />
                      <span className="text-[#CCFF00]">Copied Checklist</span>
                    </>
                  ) : (
                    <>
                      <ListChecks className="h-3.5 w-3.5 text-[#CCFF00]" />
                      <span>Copy Setup Checklist</span>
                    </>
                  )}
                </button>
              </div>

              <AnimatePresence initial={false}>
                {blueprintOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 space-y-2.5 border-t border-white/[0.08] pt-4">
                      {DISCORD_SERVER_BLUEPRINT.map((item) => (
                        <div
                          key={item.channel}
                          className="flex flex-col justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#050507] p-3 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0">
                            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#CCFF00]">
                              <Hash className="h-3.5 w-3.5 shrink-0" />
                              <span>{item.channel.replace(/^#/, '')}</span>
                            </span>
                            <p className="mt-0.5 text-xs leading-relaxed text-[#8E8E98]">
                              {item.purpose}
                            </p>
                          </div>

                          <span className="shrink-0 self-start rounded-md border border-white/10 bg-[#0C0C10] px-2 py-1 font-mono text-[10px] text-[#DDD6FE] sm:self-center">
                            {item.permissions}
                          </span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Right Column: C. Auto "LIVE NOW" Vertical Story Card (HTML5 Canvas) */}
          <div className="min-w-0 xl:col-span-5">
            <div className="obsidian-card min-w-0 rounded-2xl p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-[#FF3B30]/45 bg-[#FF3B30]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#FF3B30]">
                    C
                  </span>
                  <div>
                    <h4 className="font-display text-base font-bold text-[#F4F4F5]">
                      Auto &ldquo;LIVE NOW&rdquo; Story Card
                    </h4>
                    <p className="text-xs text-[#8E8E98]">
                      9:16 Obsidian graphic synced live to your stream info
                    </p>
                  </div>
                </div>

                <span className="rounded-full border border-white/10 bg-[#050507] px-2.5 py-0.5 font-mono text-[10px] text-[#8E8E98]">
                  540×960 PNG
                </span>
              </div>

              {/* Visible Responsive 9:16 HTML5 Canvas Preview */}
              <div className="mt-5 flex justify-center rounded-2xl border border-white/[0.07] bg-[#050507] p-4">
                <canvas
                  ref={canvasRef}
                  width={540}
                  height={960}
                  aria-label={`9:16 Live Now Story preview for @${cleanHandle}`}
                  className="aspect-[9/16] max-h-[420px] w-auto max-w-full rounded-2xl border border-white/15 shadow-[0_24px_54px_-18px_rgba(0,0,0,0.95)]"
                />
              </div>

              {/* Live Sync Telemetry Strip */}
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-white/[0.07] bg-[#050507] p-3 font-mono text-[10px]">
                <div className="min-w-0">
                  <span className="block text-[#8E8E98]">Creator Handle</span>
                  <span className="mt-0.5 block truncate font-semibold text-[#CCFF00]">
                    @{cleanHandle}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block text-[#8E8E98]">Active Badges</span>
                  <span className="mt-0.5 block truncate font-semibold text-[#F4F4F5]">
                    {enabledCount > 0 ? `${enabledCount} Platforms` : 'Studio Preview'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownloadStoryPng}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#CCFF00] px-4 py-3 text-xs font-bold text-[#050507] shadow-[0_0_24px_-8px_rgba(204,255,0,0.65)] transition-all hover:bg-[#d8ff33]"
              >
                <Download className="h-4 w-4 stroke-[2.5]" />
                <span>Download PNG for IG / WhatsApp Status</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
