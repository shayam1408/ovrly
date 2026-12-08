import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import { motion } from 'framer-motion'
import {
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Gamepad2,
  Gauge,
  Hash,
  HelpCircle,
  Layers,
  Minus,
  Plus,
  Radio,
  RotateCcw,
  Shuffle,
  Sliders,
  Sparkles,
  Timer,
  Trash2,
  Trophy,
  Wifi,
  Wrench,
  X,
} from 'lucide-react'
import { OverlayCanvasStage } from '../components/overlay/OverlayCanvasStage'
import { useStudio } from '../context/useStudio'
import { calculateObsSettings, TRIVIA_BANK } from '../data/step4Seeds'
import type {
  ContentMotionId,
  HardwareEncoderId,
  ScheduleSlotItem,
  TriviaQuestionItem,
} from '../types/studio'

type ToolsTabId = 'all' | 'bitrate' | 'counter' | 'schedule' | 'trivia'
type ScheduleAspectRatio = '16:9' | '4:5'

const TOOL_TABS: Array<{
  id: ToolsTabId
  label: string
  Icon: typeof Wrench
}> = [
  { id: 'all', label: 'All Tools', Icon: Layers },
  { id: 'bitrate', label: 'Bitrate Wizard', Icon: Gauge },
  { id: 'counter', label: 'OBS Counter', Icon: Hash },
  { id: 'schedule', label: 'Schedule Maker', Icon: Calendar },
  { id: 'trivia', label: 'Chat Trivia', Icon: HelpCircle },
]

const HARDWARE_OPTIONS: Array<{
  id: HardwareEncoderId
  label: string
  hint: string
}> = [
  { id: 'nvenc', label: 'NVIDIA NVENC', hint: 'GTX / RTX Hardware' },
  { id: 'amf', label: 'AMD AMF', hint: 'Radeon Hardware' },
  { id: 'x264', label: 'CPU x264', hint: 'Software Encode' },
]

const CONTENT_OPTIONS: Array<{
  id: ContentMotionId
  label: string
  hint: string
}> = [
  { id: 'fps', label: 'Fast FPS', hint: 'VALORANT / BGMI / Apex' },
  { id: 'irl', label: 'Chill / IRL', hint: 'Story / Variety / IRL' },
  { id: 'chatting', label: 'Just Chatting', hint: 'Desk / React / Podcast' },
]

const UPLOAD_QUICK_PRESETS = [5, 10, 25, 50, 100] as const

const COUNTER_PRESET_LABELS = [
  'Elden Ring Deaths',
  'Ranked Win Streak',
  'Victory Royales',
] as const

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
const TRIVIA_OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const

const CANVAS_DIMENSIONS: Record<
  ScheduleAspectRatio,
  { width: number; height: number; label: string }
> = {
  '16:9': { width: 1280, height: 720, label: '1280×720' },
  '4:5': { width: 1080, height: 1350, label: '1080×1350' },
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall through to legacy fallback
  }

  if (typeof document === 'undefined') return false
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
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

function truncateCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  const ellipsis = '…'
  let trimmed = text
  while (trimmed.length > 1 && ctx.measureText(trimmed + ellipsis).width > maxWidth) {
    trimmed = trimmed.slice(0, -1)
  }
  return `${trimmed.trimEnd()}${ellipsis}`
}

function drawSchedulePosterCanvas(
  canvas: HTMLCanvasElement,
  options: {
    aspectRatio: ScheduleAspectRatio
    slots: ScheduleSlotItem[]
    creatorHandle: string
  },
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const { aspectRatio, slots, creatorHandle } = options
  const { width, height } = CANVAS_DIMENSIONS[aspectRatio]
  const isPortrait = aspectRatio === '4:5'

  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height

  // 1. Pitch Obsidian Base
  ctx.fillStyle = '#050507'
  ctx.fillRect(0, 0, width, height)

  // 2. Ambient Radial Studio Glows
  const limeGlow = ctx.createRadialGradient(
    width * 0.16,
    height * 0.14,
    0,
    width * 0.16,
    height * 0.14,
    width * 0.6,
  )
  limeGlow.addColorStop(0, 'rgba(204, 255, 0, 0.15)')
  limeGlow.addColorStop(0.55, 'rgba(204, 255, 0, 0.04)')
  limeGlow.addColorStop(1, 'rgba(5, 5, 7, 0)')
  ctx.fillStyle = limeGlow
  ctx.fillRect(0, 0, width, height)

  const violetGlow = ctx.createRadialGradient(
    width * 0.86,
    height * 0.88,
    0,
    width * 0.86,
    height * 0.88,
    width * 0.56,
  )
  violetGlow.addColorStop(0, 'rgba(139, 92, 246, 0.18)')
  violetGlow.addColorStop(0.55, 'rgba(139, 92, 246, 0.05)')
  violetGlow.addColorStop(1, 'rgba(5, 5, 7, 0)')
  ctx.fillStyle = violetGlow
  ctx.fillRect(0, 0, width, height)

  // 3. Subtle Dot-Matrix Grid
  ctx.fillStyle = 'rgba(255, 255, 255, 0.065)'
  const dotStep = 32
  for (let gx = 24; gx < width - 20; gx += dotStep) {
    for (let gy = 24; gy < height - 20; gy += dotStep) {
      ctx.fillRect(gx, gy, 2, 2)
    }
  }

  // 4. Outer Studio Frame
  const pad = isPortrait ? 48 : 38
  const frameX = pad
  const frameY = pad
  const frameW = width - pad * 2
  const frameH = height - pad * 2

  drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 28)
  ctx.fillStyle = 'rgba(12, 12, 16, 0.78)'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
  ctx.stroke()

  // Top Electric Lime -> Violet Gradient Bar
  const topAccentGrad = ctx.createLinearGradient(
    frameX + 36,
    0,
    frameX + frameW - 36,
    0,
  )
  topAccentGrad.addColorStop(0, '#CCFF00')
  topAccentGrad.addColorStop(0.65, '#8B5CF6')
  topAccentGrad.addColorStop(1, 'rgba(139, 92, 246, 0.25)')
  drawRoundedRectPath(ctx, frameX + 32, frameY, frameW - 64, 4, 2)
  ctx.fillStyle = topAccentGrad
  ctx.fill()

  const innerX = frameX + (isPortrait ? 46 : 44)
  const innerW = frameW - (isPortrait ? 92 : 88)

  // 5. Header Brand + Creator Handle
  const topBarY = frameY + (isPortrait ? 56 : 46)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.font = `700 ${isPortrait ? 38 : 32}px "Space Grotesk", ui-sans-serif, system-ui, sans-serif`
  ctx.fillStyle = '#F4F4F5'
  ctx.fillText('ovrly', innerX, topBarY)

  const brandWidth = ctx.measureText('ovrly').width
  ctx.beginPath()
  ctx.arc(innerX + brandWidth + 11, topBarY + 2, 5, 0, Math.PI * 2)
  ctx.fillStyle = '#CCFF00'
  ctx.fill()

  // Creator Handle Badge on top-right
  const normalizedHandle = `@${creatorHandle.replace(/^@+/, '') || 'ovrly.creator'}`
  ctx.font = `700 ${isPortrait ? 20 : 18}px "JetBrains Mono", monospace`
  const handleTextW = ctx.measureText(normalizedHandle).width
  const handlePillW = handleTextW + 34
  const handlePillH = isPortrait ? 44 : 38
  const handlePillX = innerX + innerW - handlePillW
  const handlePillY = topBarY - handlePillH / 2

  drawRoundedRectPath(ctx, handlePillX, handlePillY, handlePillW, handlePillH, 999)
  ctx.fillStyle = 'rgba(204, 255, 0, 0.12)'
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = 'rgba(204, 255, 0, 0.42)'
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.fillStyle = '#CCFF00'
  ctx.fillText(normalizedHandle, handlePillX + handlePillW / 2, topBarY + 1)

  // 6. Poster Headline
  const eyebrowY = topBarY + (isPortrait ? 58 : 44)
  ctx.textAlign = 'left'
  ctx.font = `600 ${isPortrait ? 16 : 14}px "JetBrains Mono", monospace`
  ctx.fillStyle = '#8E8E98'
  ctx.fillText('LIVE BROADCAST LINEUP • ALL TIMES IST', innerX, eyebrowY)

  const titleY = eyebrowY + (isPortrait ? 46 : 38)
  ctx.font = `700 ${isPortrait ? 52 : 42}px "Space Grotesk", ui-sans-serif, system-ui, sans-serif`
  ctx.fillStyle = '#F4F4F5'
  ctx.fillText('WEEKLY STREAM SCHEDULE', innerX, titleY)

  const dividerY = titleY + (isPortrait ? 38 : 30)
  drawRoundedRectPath(ctx, innerX, dividerY, 150, 4, 2)
  ctx.fillStyle = '#CCFF00'
  ctx.fill()
  drawRoundedRectPath(ctx, innerX + 162, dividerY + 1, innerW - 162, 2, 1)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.fill()

  // 7. Schedule Rows Arena
  const footerHeight = isPortrait ? 64 : 52
  const rowsTopY = dividerY + (isPortrait ? 34 : 24)
  const rowsBottomY = frameY + frameH - footerHeight - (isPortrait ? 26 : 18)
  const availH = Math.max(120, rowsBottomY - rowsTopY)

  const visibleSlots = slots.slice(0, 8)
  const hiddenCount = Math.max(0, slots.length - visibleSlots.length)

  if (visibleSlots.length === 0) {
    drawRoundedRectPath(ctx, innerX, rowsTopY, innerW, availH, 20)
    ctx.fillStyle = 'rgba(5, 5, 7, 0.72)'
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)'
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.font = `700 ${isPortrait ? 28 : 24}px "Space Grotesk", ui-sans-serif, system-ui, sans-serif`
    ctx.fillStyle = '#F4F4F5'
    ctx.fillText(
      'NO STREAM SLOTS SCHEDULED YET',
      innerX + innerW / 2,
      rowsTopY + availH / 2 - 14,
    )
    ctx.font = `500 ${isPortrait ? 18 : 15}px "JetBrains Mono", monospace`
    ctx.fillStyle = '#8E8E98'
    ctx.fillText(
      'Add days & IST times in ovrly Schedule Maker',
      innerX + innerW / 2,
      rowsTopY + availH / 2 + 20,
    )
  } else if (!isPortrait && visibleSlots.length > 4) {
    // 16:9 2-Column Grid for 5-8 slots
    const colGap = 18
    const rowGap = 14
    const colW = (innerW - colGap) / 2
    const rowCount = Math.ceil(visibleSlots.length / 2)
    const rowH = Math.min(92, (availH - rowGap * (rowCount - 1)) / rowCount)

    visibleSlots.forEach((slot, index) => {
      const col = index % 2
      const row = Math.floor(index / 2)
      const cardX = innerX + col * (colW + colGap)
      const cardY = rowsTopY + row * (rowH + rowGap)

      drawRoundedRectPath(ctx, cardX, cardY, colW, rowH, 16)
      ctx.fillStyle = '#050507'
      ctx.fill()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)'
      ctx.stroke()

      // Left lime bar
      drawRoundedRectPath(ctx, cardX, cardY + 12, 4, rowH - 24, 2)
      ctx.fillStyle = '#CCFF00'
      ctx.fill()

      // Top line: Day badge + Time
      const topLineY = cardY + rowH * 0.34
      drawRoundedRectPath(ctx, cardX + 18, topLineY - 13, 68, 26, 8)
      ctx.fillStyle = 'rgba(204, 255, 0, 0.14)'
      ctx.fill()

      ctx.textAlign = 'center'
      ctx.font = '700 14px "JetBrains Mono", monospace'
      ctx.fillStyle = '#CCFF00'
      ctx.fillText(slot.day.toUpperCase().slice(0, 4), cardX + 52, topLineY + 1)

      ctx.textAlign = 'right'
      ctx.font = '600 15px "JetBrains Mono", monospace'
      ctx.fillStyle = '#A1A1AA'
      ctx.fillText(
        truncateCanvasText(ctx, slot.timeIst, colW - 114),
        cardX + colW - 18,
        topLineY + 1,
      )

      // Bottom line: Game / Topic
      ctx.textAlign = 'left'
      ctx.font = '700 20px "Space Grotesk", ui-sans-serif, system-ui, sans-serif'
      ctx.fillStyle = '#F4F4F5'
      ctx.fillText(
        truncateCanvasText(ctx, slot.game, colW - 38),
        cardX + 18,
        cardY + rowH * 0.72,
      )
    })
  } else {
    // Single Vertical Stack (16:9 up to 4 slots OR 4:5 up to 8 slots)
    const count = visibleSlots.length
    const gap = isPortrait ? (count > 5 ? 14 : 18) : 14
    const maxRowH = isPortrait ? 118 : 88
    const rowH = Math.min(maxRowH, (availH - gap * (count - 1)) / count)
    const totalStackH = count * rowH + (count - 1) * gap
    const startY = isPortrait
      ? rowsTopY + Math.max(0, (availH - totalStackH) / 2)
      : rowsTopY

    visibleSlots.forEach((slot, index) => {
      const cardX = innerX
      const cardY = startY + index * (rowH + gap)

      drawRoundedRectPath(ctx, cardX, cardY, innerW, rowH, 18)
      ctx.fillStyle = '#050507'
      ctx.fill()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)'
      ctx.stroke()

      // Left Electric Lime accent stripe
      drawRoundedRectPath(ctx, cardX, cardY + 14, 5, rowH - 28, 3)
      ctx.fillStyle = index % 2 === 0 ? '#CCFF00' : '#8B5CF6'
      ctx.fill()

      const centerY = cardY + rowH / 2

      // Day Pill
      const dayPillW = isPortrait ? 112 : 98
      const dayPillH = Math.min(48, rowH - 22)
      const dayPillX = cardX + 24
      drawRoundedRectPath(
        ctx,
        dayPillX,
        centerY - dayPillH / 2,
        dayPillW,
        dayPillH,
        12,
      )
      ctx.fillStyle = 'rgba(204, 255, 0, 0.14)'
      ctx.fill()
      ctx.lineWidth = 1
      ctx.strokeStyle = 'rgba(204, 255, 0, 0.35)'
      ctx.stroke()

      ctx.textAlign = 'center'
      ctx.font = `700 ${isPortrait ? 22 : 19}px "JetBrains Mono", monospace`
      ctx.fillStyle = '#CCFF00'
      ctx.fillText(
        slot.day.toUpperCase().slice(0, 4),
        dayPillX + dayPillW / 2,
        centerY + 1,
      )

      // Time Pill on right
      ctx.font = `700 ${isPortrait ? 21 : 18}px "JetBrains Mono", monospace`
      const timeText = truncateCanvasText(ctx, slot.timeIst, isPortrait ? 240 : 210)
      const timePillW = Math.max(isPortrait ? 190 : 170, ctx.measureText(timeText).width + 32)
      const timePillH = Math.min(46, rowH - 24)
      const timePillX = cardX + innerW - timePillW - 20

      drawRoundedRectPath(
        ctx,
        timePillX,
        centerY - timePillH / 2,
        timePillW,
        timePillH,
        12,
      )
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
      ctx.stroke()

      ctx.textAlign = 'center'
      ctx.fillStyle = '#F4F4F5'
      ctx.fillText(timeText, timePillX + timePillW / 2, centerY + 1)

      // Game / Stream Topic
      const gameX = dayPillX + dayPillW + 24
      const gameMaxW = Math.max(120, timePillX - gameX - 20)
      ctx.textAlign = 'left'
      ctx.font = `700 ${isPortrait ? (rowH < 95 ? 24 : 28) : 24}px "Space Grotesk", ui-sans-serif, system-ui, sans-serif`
      ctx.fillStyle = '#F4F4F5'
      ctx.fillText(truncateCanvasText(ctx, slot.game, gameMaxW), gameX, centerY + 1)
    })
  }

  // 8. Footer Strip
  const footerLineY = frameY + frameH - footerHeight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.fillRect(innerX, footerLineY, innerW, 1)

  const footerTextY = footerLineY + footerHeight / 2
  ctx.beginPath()
  ctx.arc(innerX + 5, footerTextY, 5, 0, Math.PI * 2)
  ctx.fillStyle = '#CCFF00'
  ctx.fill()

  ctx.textAlign = 'left'
  ctx.font = `600 ${isPortrait ? 17 : 15}px "JetBrains Mono", monospace`
  ctx.fillStyle = '#8E8E98'
  const leftFooterText =
    hiddenCount > 0
      ? `YOUTUBE • TWITCH • KICK (+${hiddenCount} MORE)`
      : 'YOUTUBE • TWITCH • KICK'
  ctx.fillText(leftFooterText, innerX + 20, footerTextY + 1)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#CCFF00'
  ctx.fillText('MADE WITH OVRLY STUDIO', innerX + innerW, footerTextY + 1)
}

export function ToolsPage() {
  const {
    isPanicMode,
    alertConfig,
    counterState,
    updateCounterState,
    triviaState,
    launchTrivia,
    revealTriviaAnswer,
    clearTrivia,
    scheduleSlots,
    addScheduleSlot,
    removeScheduleSlot,
    pushToast,
  } = useStudio()

  const [activeTab, setActiveTab] = useState<ToolsTabId>('all')

  // 1. OBS Bitrate & Lag Fixer Wizard State
  const [uploadSpeedMbps, setUploadSpeedMbps] = useState<number>(25)
  const [uploadDraft, setUploadDraft] = useState<string | null>(null)
  const [hardware, setHardware] = useState<HardwareEncoderId>('nvenc')
  const [contentType, setContentType] = useState<ContentMotionId>('fps')
  const [copiedSettings, setCopiedSettings] = useState<boolean>(false)
  const copyTimerRef = useRef<number | null>(null)

  // 3. Weekly Stream Schedule Card Maker State
  const [slotDay, setSlotDay] = useState<string>('Tue')
  const [slotTimeIst, setSlotTimeIst] = useState<string>('8:30 PM IST')
  const [slotGame, setSlotGame] = useState<string>('')
  const [aspectRatio, setAspectRatio] = useState<ScheduleAspectRatio>('16:9')
  const scheduleCanvasRef = useRef<HTMLCanvasElement | null>(null)

  // 4. Dead-Chat Mini-Game ("Chat Trivia") State
  const [selectedTriviaId, setSelectedTriviaId] = useState<string>(TRIVIA_BANK[0].id)
  const [nowMs, setNowMs] = useState<number>(() => Date.now())

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  // 500ms ticker for Trivia remaining countdown (no synchronous setState inside effect)
  useEffect(() => {
    if (!triviaState) return
    const timer = window.setInterval(() => {
      setNowMs(Date.now())
    }, 500)
    return () => window.clearInterval(timer)
  }, [triviaState])

  // Render Schedule Card directly onto HTML5 <canvas> (no setState inside effect)
  useEffect(() => {
    const canvas = scheduleCanvasRef.current
    if (!canvas) return

    let cancelled = false
    const renderOptions = {
      aspectRatio,
      slots: scheduleSlots,
      creatorHandle: alertConfig.creatorHandle,
    }

    drawSchedulePosterCanvas(canvas, renderOptions)

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready
        .then(() => {
          if (!cancelled && scheduleCanvasRef.current) {
            drawSchedulePosterCanvas(scheduleCanvasRef.current, renderOptions)
          }
        })
        .catch(() => undefined)
    }

    return () => {
      cancelled = true
    }
  }, [alertConfig.creatorHandle, aspectRatio, scheduleSlots])

  const obsSettings = useMemo(
    () => calculateObsSettings(uploadSpeedMbps, hardware, contentType),
    [contentType, hardware, uploadSpeedMbps],
  )

  const safeHeadroomKbps = Math.floor(Math.max(1, uploadSpeedMbps) * 1000 * 0.65)
  const canvasDimensions = CANVAS_DIMENSIONS[aspectRatio]

  const triviaRemainingSeconds = triviaState
    ? Math.min(15, Math.max(0, Math.ceil((triviaState.expiresAt - nowMs) / 1000)))
    : 0
  const triviaProgressPct = triviaState
    ? Math.round((triviaRemainingSeconds / 15) * 100)
    : 0

  const selectedBankQuestion =
    TRIVIA_BANK.find((item) => item.id === selectedTriviaId) ?? TRIVIA_BANK[0]

  const handleCopyObsSettings = useCallback(async () => {
    const checklist = [
      'ovrly OBS Studio Recommended Settings',
      `Input: ${uploadSpeedMbps} Mbps Upload | ${HARDWARE_OPTIONS.find((h) => h.id === hardware)?.label ?? hardware} | ${CONTENT_OPTIONS.find((c) => c.id === contentType)?.label ?? contentType}`,
      '----------------------------------------',
      `Encoder:           ${obsSettings.encoder}`,
      `Rate Control:      ${obsSettings.rateControl}`,
      `Bitrate (kbps):    ${obsSettings.bitrateKbps} kbps`,
      `Keyframe Interval: ${obsSettings.keyframeInterval}`,
      `Preset:            ${obsSettings.preset}`,
      `Resolution:        ${obsSettings.resolution}`,
      `FPS:               ${obsSettings.fps}`,
      `Audio Bitrate:     ${obsSettings.audioKbps} kbps`,
      '----------------------------------------',
      `Note: ${obsSettings.note}`,
    ].join('\n')

    const ok = await copyTextToClipboard(checklist)
    if (ok) {
      setCopiedSettings(true)
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedSettings(false)
        copyTimerRef.current = null
      }, 2200)
      pushToast(
        'OBS settings copied',
        `${obsSettings.resolution} @ ${obsSettings.fps}fps • ${obsSettings.bitrateKbps} kbps CBR ready to paste.`,
        'lime',
      )
    } else {
      pushToast(
        'Clipboard unavailable',
        'Please copy the OBS settings manually from the card.',
        'crimson',
      )
    }
  }, [contentType, hardware, obsSettings, pushToast, uploadSpeedMbps])

  const handleToggleCounterObs = useCallback(() => {
    const nextVisible = !counterState.visibleOnObs
    updateCounterState({ visibleOnObs: nextVisible })
    pushToast(
      nextVisible ? 'Counter visible on /overlay' : 'Counter hidden from /overlay',
      `${counterState.label || 'Stream Counter'}: ${counterState.count}`,
      nextVisible ? 'lime' : 'neutral',
    )
  }, [counterState.count, counterState.label, counterState.visibleOnObs, pushToast, updateCounterState])

  const handleResetCounter = useCallback(() => {
    updateCounterState({ count: 0 })
    pushToast('Counter reset to 0', counterState.label || 'Stream Counter', 'neutral')
  }, [counterState.label, pushToast, updateCounterState])

  const handleAddScheduleSlot = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      const cleanDay = slotDay.trim() || 'Mon'
      const cleanTime = slotTimeIst.trim() || '8:30 PM IST'
      const cleanGame = slotGame.trim()

      if (!cleanGame) {
        pushToast(
          'Enter a game or stream topic',
          'Add what you are playing or streaming for this slot.',
          'crimson',
        )
        return
      }

      addScheduleSlot({
        day: cleanDay,
        timeIst: cleanTime,
        game: cleanGame,
      })
      setSlotGame('')
      pushToast(
        'Schedule slot added',
        `${cleanDay} • ${cleanTime} — ${cleanGame}`,
        'lime',
      )
    },
    [addScheduleSlot, pushToast, slotDay, slotGame, slotTimeIst],
  )

  const handleDownloadSchedulePng = useCallback(() => {
    const canvas = scheduleCanvasRef.current
    if (!canvas) return
    drawSchedulePosterCanvas(canvas, {
      aspectRatio,
      slots: scheduleSlots,
      creatorHandle: alertConfig.creatorHandle,
    })

    const dataUrl = canvas.toDataURL('image/png')
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = `ovrly-schedule-${aspectRatio === '16:9' ? '1280x720' : '1080x1350'}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    pushToast(
      'Schedule PNG downloaded',
      `Exported ${canvasDimensions.label} (${aspectRatio}) Obsidian poster.`,
      'lime',
    )
  }, [
    alertConfig.creatorHandle,
    aspectRatio,
    canvasDimensions.label,
    pushToast,
    scheduleSlots,
  ])

  const handleLaunchTrivia = useCallback(
    (question?: TriviaQuestionItem) => {
      setNowMs(Date.now())
      launchTrivia(question)
    },
    [launchTrivia],
  )

  const showBitrate = activeTab === 'all' || activeTab === 'bitrate'
  const showCounter = activeTab === 'all' || activeTab === 'counter'
  const showSchedule = activeTab === 'all' || activeTab === 'schedule'
  const showTrivia = activeTab === 'all' || activeTab === 'trivia'

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="min-w-0 space-y-6"
    >
      {/* Top Hero Strip: Quick-Tab Switcher + Live Compact OBS Mirror */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left: Utility Deck Header, Quick-Tab Switcher & Live Status */}
        <div className="obsidian-card flex min-w-0 flex-col justify-between gap-4 rounded-2xl p-4 sm:p-6 xl:col-span-7">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CCFF00]/35 bg-[#CCFF00]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#CCFF00]">
                <Wrench className="h-3 w-3" />
                Creator Utilities Suite
              </span>
              <span className="rounded-full border border-white/10 bg-[#050507] px-2.5 py-0.5 font-mono text-[10px] text-[#8E8E98]">
                Zero-Install Browser Tools
              </span>
            </div>

            <h2 className="mt-2.5 font-display text-xl font-bold tracking-tight text-[#F4F4F5] sm:text-2xl">
              Stream Engineering &amp; Engagement Lab
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#8E8E98] sm:text-sm">
              Eliminate dropped frames in OBS, update live score &amp; death counters,
              export schedule graphics, and spark dead chat with 15s live trivia.
            </p>
          </div>

          {/* Quick-Tab Switcher */}
          <div
            role="tablist"
            aria-label="Creator tools switcher"
            className="flex flex-wrap gap-1.5 rounded-xl border border-white/[0.08] bg-[#050507] p-1.5"
          >
            {TOOL_TABS.map(({ id, label, Icon }) => {
              const selected = activeTab === id
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-semibold whitespace-nowrap transition-all sm:flex-initial sm:px-3 sm:text-xs ${
                    selected
                      ? 'bg-[#CCFF00] text-[#050507] shadow-[0_0_20px_-6px_rgba(204,255,0,0.6)]'
                      : 'text-[#8E8E98] hover:bg-white/[0.04] hover:text-[#F4F4F5]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              )
            })}
          </div>

          {/* Telemetry Summary Strip */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#050507] px-3 py-2">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                OBS Bitrate
              </span>
              <span className="mt-0.5 block truncate font-mono text-xs font-bold tabular-nums text-[#CCFF00]">
                {obsSettings.bitrateKbps} kbps
              </span>
            </div>

            <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#050507] px-3 py-2">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                OBS Counter
              </span>
              <span
                className={`mt-0.5 block truncate font-mono text-xs font-bold tabular-nums ${
                  counterState.visibleOnObs ? 'text-[#CCFF00]' : 'text-[#F4F4F5]'
                }`}
              >
                {counterState.count} • {counterState.visibleOnObs ? 'LIVE' : 'HIDDEN'}
              </span>
            </div>

            <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#050507] px-3 py-2">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                Schedule
              </span>
              <span className="mt-0.5 block truncate font-mono text-xs font-bold tabular-nums text-[#F4F4F5]">
                {scheduleSlots.length} {scheduleSlots.length === 1 ? 'Slot' : 'Slots'}
              </span>
            </div>

            <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#050507] px-3 py-2">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                Chat Trivia
              </span>
              <span
                className={`mt-0.5 block truncate font-mono text-xs font-bold tabular-nums ${
                  triviaState ? 'text-[#8B5CF6]' : 'text-[#8E8E98]'
                }`}
              >
                {triviaState
                  ? triviaState.revealed
                    ? 'REVEALED'
                    : `LIVE ${triviaRemainingSeconds}s`
                  : 'STANDBY'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Live Compact Overlay Mirror Panel */}
        <div className="obsidian-card flex min-w-0 flex-col justify-between rounded-2xl p-4 sm:p-5 xl:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                  isPanicMode
                    ? 'animate-pulse bg-[#FF3B30]'
                    : counterState.visibleOnObs || Boolean(triviaState)
                      ? 'animate-pulse bg-[#CCFF00]'
                      : 'bg-white/30'
                }`}
              />
              <div className="min-w-0">
                <h3 className="truncate font-display text-sm font-bold text-[#F4F4F5] sm:text-base">
                  Live OBS Stage Mirror
                </h3>
                <p className="truncate text-[11px] text-[#8E8E98]">
                  Instant Counter &amp; Trivia preview via BroadcastChannel
                </p>
              </div>
            </div>

            <a
              href="/overlay"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-[#050507] px-2.5 py-1 font-mono text-[11px] text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/50 hover:text-[#CCFF00]"
            >
              <span>/overlay</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="mt-3 flex aspect-video min-h-[165px] w-full flex-col overflow-hidden rounded-xl border border-white/[0.1] bg-[#050507]">
            <OverlayCanvasStage
              compact
              transparentMode={false}
              enableAudioOnAlert={false}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#050507] px-3 py-2 font-mono text-[11px]">
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-[#8E8E98]">
              <Radio className="h-3 w-3 shrink-0 text-[#CCFF00]" />
              <span className="truncate">
                {isPanicMode
                  ? 'Privacy Safe Mode active — widgets paused'
                  : triviaState
                    ? `Trivia live (${triviaRemainingSeconds}s)`
                    : counterState.visibleOnObs
                      ? `Counter live: ${counterState.label} (${counterState.count})`
                      : 'Toggle Counter or launch Trivia to test'}
              </span>
            </span>
            <span className="shrink-0 text-[#F4F4F5]">1080p60</span>
          </div>
        </div>
      </section>

      {/* Main Tools Workspace */}
      <div
        className={`grid grid-cols-1 gap-6 ${
          activeTab === 'all' ? 'xl:grid-cols-12' : ''
        }`}
      >
        {/* 1. OBS Bitrate & Lag Fixer Wizard */}
        {showBitrate && (
          <section
            className={`obsidian-card min-w-0 rounded-2xl p-4 sm:p-6 ${
              activeTab === 'all' ? 'xl:col-span-7' : ''
            }`}
          >
            <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#CCFF00]/35 bg-[#CCFF00]/10 font-mono text-xs font-bold text-[#CCFF00]">
                    01
                  </span>
                  <h3 className="font-display text-base font-bold text-[#F4F4F5] sm:text-lg">
                    OBS Bitrate &amp; Lag Fixer Wizard
                  </h3>
                </div>
                <p className="mt-1 text-xs text-[#8E8E98]">
                  Reserves 35% upload headroom so multiplayer ping never spikes on stream.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyObsSettings}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#CCFF00]/55 bg-[#CCFF00] px-3.5 py-2 font-mono text-xs font-bold text-[#050507] transition-all hover:bg-[#d9ff3b]"
              >
                {copiedSettings ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy OBS Settings</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* Upload Speed Slider + Number */}
              <div className="rounded-xl border border-white/[0.07] bg-[#050507] p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="obs-upload-number"
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#F4F4F5] sm:text-sm"
                  >
                    <Wifi className="h-4 w-4 text-[#CCFF00]" />
                    <span>Upload Speed (Mbps)</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <input
                      id="obs-upload-number"
                      type="number"
                      min={1}
                      max={100}
                      value={uploadDraft ?? String(uploadSpeedMbps)}
                      onChange={(e) => {
                        const raw = e.target.value
                        setUploadDraft(raw)
                        if (raw.trim() === '') return
                        const parsed = Number(raw)
                        if (!Number.isNaN(parsed)) {
                          setUploadSpeedMbps(Math.min(100, Math.max(1, Math.round(parsed))))
                        }
                      }}
                      onBlur={() => {
                        if (uploadDraft !== null) {
                          const parsed = Number(uploadDraft)
                          if (!Number.isNaN(parsed) && uploadDraft.trim() !== '') {
                            setUploadSpeedMbps(
                              Math.min(100, Math.max(1, Math.round(parsed))),
                            )
                          }
                          setUploadDraft(null)
                        }
                      }}
                      className="w-20 rounded-lg border border-white/15 bg-[#0C0C10] px-2.5 py-1.5 text-right font-mono text-sm font-bold tabular-nums text-[#CCFF00] focus:border-[#CCFF00] focus:outline-none"
                    />
                    <span className="font-mono text-xs text-[#8E8E98]">Mbps</span>
                  </div>
                </div>

                <input
                  type="range"
                  min={1}
                  max={100}
                  step={1}
                  aria-label="Upload speed slider in Mbps"
                  value={uploadSpeedMbps}
                  onChange={(e) => {
                    setUploadDraft(null)
                    setUploadSpeedMbps(Number(e.target.value))
                  }}
                  className="mt-3 h-2 w-full cursor-pointer accent-[#CCFF00]"
                />

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {UPLOAD_QUICK_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setUploadDraft(null)
                          setUploadSpeedMbps(preset)
                        }}
                        className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                          uploadSpeedMbps === preset
                            ? 'border-[#CCFF00]/60 bg-[#CCFF00]/15 text-[#CCFF00]'
                            : 'border-white/10 bg-[#0C0C10] text-[#8E8E98] hover:border-white/20 hover:text-[#F4F4F5]'
                        }`}
                      >
                        {preset} Mbps
                      </button>
                    ))}
                  </div>
                  <span className="font-mono text-[10px] text-[#8E8E98]">
                    Safe cap: ~{safeHeadroomKbps.toLocaleString('en-IN')} kbps
                  </span>
                </div>
              </div>

              {/* Hardware & Content Type Selectors */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <span className="mb-2 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                    <Cpu className="h-3.5 w-3.5 text-[#8B5CF6]" />
                    <span>Encoder Hardware</span>
                  </span>
                  <div className="grid grid-cols-1 gap-2">
                    {HARDWARE_OPTIONS.map((item) => {
                      const active = hardware === item.id
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setHardware(item.id)}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-all ${
                            active
                              ? 'border-[#CCFF00]/60 bg-[#CCFF00]/10 text-[#F4F4F5]'
                              : 'border-white/[0.08] bg-[#050507] text-[#8E8E98] hover:border-white/20 hover:text-[#F4F4F5]'
                          }`}
                        >
                          <span className="text-xs font-semibold">{item.label}</span>
                          <span className="font-mono text-[10px] text-[#8E8E98]">
                            {item.hint}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <span className="mb-2 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                    <Sliders className="h-3.5 w-3.5 text-[#CCFF00]" />
                    <span>Content Motion Profile</span>
                  </span>
                  <div className="grid grid-cols-1 gap-2">
                    {CONTENT_OPTIONS.map((item) => {
                      const active = contentType === item.id
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setContentType(item.id)}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-all ${
                            active
                              ? 'border-[#8B5CF6]/70 bg-[#8B5CF6]/15 text-[#F4F4F5]'
                              : 'border-white/[0.08] bg-[#050507] text-[#8E8E98] hover:border-white/20 hover:text-[#F4F4F5]'
                          }`}
                        >
                          <span className="text-xs font-semibold">{item.label}</span>
                          <span className="font-mono text-[10px] text-[#8E8E98]">
                            {item.hint}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Exact Copy-Paste OBS Output & Video Settings */}
              <div className="rounded-xl border border-white/[0.08] bg-[#050507] p-3.5 sm:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#CCFF00]">
                    OBS Output &amp; Video Settings
                  </span>
                  <span className="rounded-full border border-white/10 bg-[#0C0C10] px-2 py-0.5 font-mono text-[10px] text-[#8E8E98]">
                    Settings → Output (Advanced)
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="min-w-0 rounded-lg border border-white/[0.06] bg-[#0C0C10] p-2.5">
                    <span className="block font-mono text-[10px] text-[#8E8E98]">
                      Encoder
                    </span>
                    <span className="mt-1 block break-words font-mono text-xs font-bold text-[#F4F4F5]">
                      {obsSettings.encoder}
                    </span>
                  </div>

                  <div className="min-w-0 rounded-lg border border-white/[0.06] bg-[#0C0C10] p-2.5">
                    <span className="block font-mono text-[10px] text-[#8E8E98]">
                      Rate Control
                    </span>
                    <span className="mt-1 block font-mono text-xs font-bold text-[#CCFF00]">
                      {obsSettings.rateControl}
                    </span>
                  </div>

                  <div className="min-w-0 rounded-lg border border-white/[0.06] bg-[#0C0C10] p-2.5">
                    <span className="block font-mono text-[10px] text-[#8E8E98]">
                      Bitrate (kbps)
                    </span>
                    <span className="mt-1 block font-mono text-xs font-bold tabular-nums text-[#CCFF00]">
                      {obsSettings.bitrateKbps} kbps
                    </span>
                  </div>

                  <div className="min-w-0 rounded-lg border border-white/[0.06] bg-[#0C0C10] p-2.5">
                    <span className="block font-mono text-[10px] text-[#8E8E98]">
                      Keyframe Interval
                    </span>
                    <span className="mt-1 block font-mono text-xs font-bold text-[#F4F4F5]">
                      {obsSettings.keyframeInterval}
                    </span>
                  </div>

                  <div className="min-w-0 rounded-lg border border-white/[0.06] bg-[#0C0C10] p-2.5">
                    <span className="block font-mono text-[10px] text-[#8E8E98]">
                      Preset
                    </span>
                    <span className="mt-1 block break-words font-mono text-xs font-bold text-[#F4F4F5]">
                      {obsSettings.preset}
                    </span>
                  </div>

                  <div className="min-w-0 rounded-lg border border-white/[0.06] bg-[#0C0C10] p-2.5">
                    <span className="block font-mono text-[10px] text-[#8E8E98]">
                      Resolution
                    </span>
                    <span className="mt-1 block font-mono text-xs font-bold tabular-nums text-[#F4F4F5]">
                      {obsSettings.resolution}
                    </span>
                  </div>

                  <div className="min-w-0 rounded-lg border border-white/[0.06] bg-[#0C0C10] p-2.5">
                    <span className="block font-mono text-[10px] text-[#8E8E98]">
                      FPS
                    </span>
                    <span className="mt-1 block font-mono text-xs font-bold tabular-nums text-[#F4F4F5]">
                      {obsSettings.fps} fps
                    </span>
                  </div>

                  <div className="min-w-0 rounded-lg border border-white/[0.06] bg-[#0C0C10] p-2.5">
                    <span className="block font-mono text-[10px] text-[#8E8E98]">
                      Audio Bitrate
                    </span>
                    <span className="mt-1 block font-mono text-xs font-bold tabular-nums text-[#F4F4F5]">
                      {obsSettings.audioKbps} kbps
                    </span>
                  </div>
                </div>

                {/* Explanation Note */}
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#CCFF00]/25 bg-[#CCFF00]/[0.06] px-3 py-2.5 text-xs leading-relaxed text-[#F4F4F5]">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#CCFF00]" />
                  <span>{obsSettings.note}</span>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 2. Live OBS Counter Widget */}
        {showCounter && (
          <section
            className={`obsidian-card flex min-w-0 flex-col justify-between rounded-2xl p-4 sm:p-6 ${
              activeTab === 'all' ? 'xl:col-span-5' : ''
            }`}
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#CCFF00]/35 bg-[#CCFF00]/10 font-mono text-xs font-bold text-[#CCFF00]">
                      02
                    </span>
                    <h3 className="font-display text-base font-bold text-[#F4F4F5] sm:text-lg">
                      Live OBS Counter Widget
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-[#8E8E98]">
                    Sync deaths, win streaks, or kills directly onto /overlay.
                  </p>
                </div>

                {/* Show on OBS Switch */}
                <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#050507] px-3 py-1.5">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#F4F4F5]">
                    {counterState.visibleOnObs ? (
                      <Eye className="h-3.5 w-3.5 text-[#CCFF00]" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 text-[#8E8E98]" />
                    )}
                    <span>Show on OBS</span>
                  </span>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={counterState.visibleOnObs}
                    aria-label="Show counter on OBS overlay"
                    onClick={handleToggleCounterObs}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] ${
                      counterState.visibleOnObs
                        ? 'border-[#CCFF00]/70 bg-[#CCFF00]'
                        : 'border-white/15 bg-[#0C0C10]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full transition-transform ${
                        counterState.visibleOnObs
                          ? 'translate-x-5.5 bg-[#050507]'
                          : 'translate-x-1 bg-[#8E8E98]'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Editable Counter Label + Quick-Fill Chips */}
              <div className="mt-5 space-y-2.5">
                <label
                  htmlFor="obs-counter-label"
                  className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                >
                  Counter Label
                </label>
                <input
                  id="obs-counter-label"
                  type="text"
                  maxLength={40}
                  value={counterState.label}
                  onChange={(e) => updateCounterState({ label: e.target.value })}
                  placeholder="e.g. Elden Ring Deaths"
                  className="w-full rounded-xl border border-white/15 bg-[#050507] px-3.5 py-2.5 text-sm font-medium text-[#F4F4F5] placeholder:text-[#8E8E98]/60 focus:border-[#CCFF00] focus:outline-none"
                />

                <div className="flex flex-wrap gap-1.5">
                  {COUNTER_PRESET_LABELS.map((preset) => {
                    const active = counterState.label === preset
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => updateCounterState({ label: preset })}
                        className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                          active
                            ? 'border-[#CCFF00]/60 bg-[#CCFF00]/15 text-[#CCFF00]'
                            : 'border-white/10 bg-[#050507] text-[#8E8E98] hover:border-white/25 hover:text-[#F4F4F5]'
                        }`}
                      >
                        {preset}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Large Tabular Readout */}
              <div
                className={`mt-5 flex flex-col items-center justify-center rounded-2xl border p-5 text-center transition-all ${
                  counterState.visibleOnObs
                    ? 'border-[#CCFF00]/45 bg-[#050507] shadow-[0_0_32px_-14px_rgba(204,255,0,0.45)]'
                    : 'border-white/[0.08] bg-[#050507]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Trophy
                    className={`h-4 w-4 ${
                      counterState.visibleOnObs ? 'text-[#CCFF00]' : 'text-[#8E8E98]'
                    }`}
                  />
                  <span className="max-w-[240px] truncate font-mono text-xs font-semibold uppercase tracking-wider text-[#8E8E98]">
                    {counterState.label.trim() || 'Stream Counter'}
                  </span>
                </div>

                <div
                  className={`mt-2 font-mono text-5xl font-bold tracking-tight tabular-nums sm:text-6xl ${
                    counterState.visibleOnObs ? 'text-[#CCFF00]' : 'text-[#F4F4F5]'
                  }`}
                >
                  {counterState.count}
                </div>

                <span
                  className={`mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                    counterState.visibleOnObs
                      ? 'border-[#CCFF00]/45 bg-[#CCFF00]/12 text-[#CCFF00]'
                      : 'border-white/10 bg-[#0C0C10] text-[#8E8E98]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      counterState.visibleOnObs ? 'animate-pulse bg-[#CCFF00]' : 'bg-white/30'
                    }`}
                  />
                  <span>
                    {counterState.visibleOnObs
                      ? 'Synced Live to /overlay'
                      : 'Hidden on /overlay'}
                  </span>
                </span>
              </div>
            </div>

            {/* Big Tactile -1, +1 & Reset Buttons */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={() =>
                  updateCounterState((prev) => ({
                    ...prev,
                    count: Math.max(0, prev.count - 1),
                  }))
                }
                disabled={counterState.count <= 0}
                className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#050507] px-4 py-3 font-mono text-base font-bold text-[#F4F4F5] transition-all hover:border-[#FF3B30]/55 hover:text-[#FF3B30] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
                <span>-1</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  updateCounterState((prev) => ({
                    ...prev,
                    count: prev.count + 1,
                  }))
                }
                className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-[#CCFF00]/70 bg-[#CCFF00] px-4 py-3 font-mono text-base font-bold text-[#050507] shadow-[0_0_24px_-6px_rgba(204,255,0,0.55)] transition-all hover:bg-[#d9ff3b] active:scale-95"
              >
                <Plus className="h-4 w-4" />
                <span>+1</span>
              </button>

              <button
                type="button"
                onClick={handleResetCounter}
                className="col-span-2 inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#050507] px-4 py-3 font-mono text-sm font-semibold text-[#8E8E98] transition-all hover:border-white/30 hover:text-[#F4F4F5] active:scale-95 sm:col-span-1"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset</span>
              </button>
            </div>
          </section>
        )}

        {/* 3. Weekly Stream Schedule Card Maker (HTML5 <canvas>) */}
        {showSchedule && (
          <section
            className={`obsidian-card min-w-0 rounded-2xl p-4 sm:p-6 ${
              activeTab === 'all' ? 'xl:col-span-7' : ''
            }`}
          >
            <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#CCFF00]/35 bg-[#CCFF00]/10 font-mono text-xs font-bold text-[#CCFF00]">
                    03
                  </span>
                  <h3 className="font-display text-base font-bold text-[#F4F4F5] sm:text-lg">
                    Weekly Stream Schedule Card Maker
                  </h3>
                </div>
                <p className="mt-1 text-xs text-[#8E8E98]">
                  Build an Obsidian Studio poster in 16:9 or 4:5 and export crisp PNGs.
                </p>
              </div>

              <button
                type="button"
                onClick={handleDownloadSchedulePng}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#CCFF00]/55 bg-[#CCFF00] px-3.5 py-2 font-mono text-xs font-bold text-[#050507] transition-all hover:bg-[#d9ff3b]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Schedule PNG</span>
              </button>
            </div>

            {/* Add New Slot Form */}
            <form
              onSubmit={handleAddScheduleSlot}
              className="mt-5 grid grid-cols-1 gap-2.5 rounded-xl border border-white/[0.07] bg-[#050507] p-3.5 sm:grid-cols-12"
            >
              <div className="sm:col-span-3">
                <label
                  htmlFor="schedule-day"
                  className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                >
                  Day
                </label>
                <select
                  id="schedule-day"
                  value={slotDay}
                  onChange={(e) => setSlotDay(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#0C0C10] px-2.5 py-2 font-mono text-xs font-semibold text-[#F4F4F5] focus:border-[#CCFF00] focus:outline-none"
                >
                  {WEEKDAYS.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="schedule-time"
                  className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                >
                  Time (IST)
                </label>
                <input
                  id="schedule-time"
                  type="text"
                  maxLength={24}
                  value={slotTimeIst}
                  onChange={(e) => setSlotTimeIst(e.target.value)}
                  placeholder="8:30 PM IST"
                  className="w-full rounded-lg border border-white/15 bg-[#0C0C10] px-3 py-2 font-mono text-xs text-[#F4F4F5] placeholder:text-[#8E8E98]/60 focus:border-[#CCFF00] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-5">
                <label
                  htmlFor="schedule-game"
                  className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                >
                  Game / Stream Topic
                </label>
                <div className="flex gap-2">
                  <input
                    id="schedule-game"
                    type="text"
                    maxLength={48}
                    value={slotGame}
                    onChange={(e) => setSlotGame(e.target.value)}
                    placeholder="e.g. VALORANT Ranked"
                    className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#0C0C10] px-3 py-2 text-xs text-[#F4F4F5] placeholder:text-[#8E8E98]/60 focus:border-[#CCFF00] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#CCFF00]/55 bg-[#CCFF00]/15 px-3 py-2 font-mono text-xs font-bold text-[#CCFF00] transition-colors hover:bg-[#CCFF00] hover:text-[#050507]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Aspect Ratio Toggle + Existing Schedule Slots + Canvas Preview */}
            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left: Existing Slots List */}
              <div className="min-w-0 space-y-3 lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                    Active Slots ({scheduleSlots.length})
                  </span>
                  <span className="font-mono text-[10px] text-[#8E8E98]">
                    Up to 8 on card
                  </span>
                </div>

                {scheduleSlots.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/10 bg-[#050507]/70 p-4 text-center font-mono text-xs text-[#8E8E98]">
                    No schedule slots yet. Add a day &amp; game above.
                  </div>
                ) : (
                  <div className="max-h-[320px] space-y-2 overflow-y-auto pr-1">
                    {scheduleSlots.map((slot) => (
                      <div
                        key={slot.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#050507] px-3 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="shrink-0 rounded-md border border-[#CCFF00]/35 bg-[#CCFF00]/12 px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-[#CCFF00]">
                            {slot.day}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#F4F4F5]">
                              {slot.game}
                            </p>
                            <p className="truncate font-mono text-[10px] text-[#8E8E98]">
                              {slot.timeIst}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeScheduleSlot(slot.id)}
                          aria-label={`Remove ${slot.day} ${slot.game}`}
                          className="shrink-0 rounded-lg border border-white/10 bg-[#0C0C10] p-1.5 text-[#8E8E98] transition-colors hover:border-[#FF3B30]/50 hover:text-[#FF3B30]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right: Aspect Switcher & Live HTML5 <canvas> Poster */}
              <div className="min-w-0 space-y-3 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                    <Gamepad2 className="h-3.5 w-3.5 text-[#CCFF00]" />
                    <span>Canvas Preview ({canvasDimensions.label})</span>
                  </span>

                  <div className="inline-flex max-w-full flex-wrap rounded-lg border border-white/10 bg-[#050507] p-0.5">
                    {(['16:9', '4:5'] as const).map((ratio) => {
                      const active = aspectRatio === ratio
                      return (
                        <button
                          key={ratio}
                          type="button"
                          onClick={() => setAspectRatio(ratio)}
                          className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                            active
                              ? 'bg-[#CCFF00] text-[#050507]'
                              : 'text-[#8E8E98] hover:text-[#F4F4F5]'
                          }`}
                        >
                          {ratio} {ratio === '16:9' ? '(1280×720)' : '(1080×1350)'}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="flex w-full items-center justify-center overflow-hidden rounded-xl border border-white/[0.1] bg-[#050507] p-2">
                  <canvas
                    ref={scheduleCanvasRef}
                    width={canvasDimensions.width}
                    height={canvasDimensions.height}
                    aria-label="Weekly Stream Schedule Poster Canvas"
                    className={`block h-auto max-w-full rounded-lg ${
                      aspectRatio === '4:5' ? 'w-full max-w-[304px]' : 'w-full'
                    }`}
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 4. Dead-Chat Mini-Game ("Chat Trivia") */}
        {showTrivia && (
          <section
            className={`obsidian-card flex min-w-0 flex-col justify-between rounded-2xl p-4 sm:p-6 ${
              activeTab === 'all' ? 'xl:col-span-5' : ''
            }`}
          >
            <div>
              <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 font-mono text-xs font-bold text-[#8B5CF6]">
                      04
                    </span>
                    <h3 className="font-display text-base font-bold text-[#F4F4F5] sm:text-lg">
                      Dead-Chat Mini-Game (&ldquo;Chat Trivia&rdquo;)
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-[#8E8E98]">
                    Broadcast a 15-second trivia challenge directly onto /overlay.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleLaunchTrivia()}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#8B5CF6]/70 bg-[#8B5CF6] px-3.5 py-2 font-mono text-xs font-bold text-white shadow-[0_0_24px_-6px_rgba(139,92,246,0.65)] transition-all hover:bg-[#996ef8]"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>Launch Random Trivia (15s)</span>
                </button>
              </div>

              {/* Active Trivia Control Card */}
              {triviaState ? (
                <div className="mt-5 rounded-2xl border border-[#8B5CF6]/55 bg-[#050507] p-4 shadow-[0_0_30px_-14px_rgba(139,92,246,0.55)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#8B5CF6]">
                      <Sparkles className="h-3 w-3" />
                      <span>{triviaState.question.category}</span>
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                        triviaState.revealed
                          ? 'border-[#CCFF00]/50 bg-[#CCFF00]/15 text-[#CCFF00]'
                          : triviaRemainingSeconds === 0
                            ? 'border-[#FF3B30]/50 bg-[#FF3B30]/15 text-[#FF3B30]'
                            : 'border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-[#F4F4F5]'
                      }`}
                    >
                      <Timer className="h-3 w-3" />
                      <span>
                        {triviaState.revealed
                          ? 'Answer Revealed'
                          : triviaRemainingSeconds === 0
                            ? '0s • Time Up'
                            : `${triviaRemainingSeconds}s left`}
                      </span>
                    </span>
                  </div>

                  {/* Countdown Bar */}
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      style={{ width: `${triviaProgressPct}%` }}
                      className={`h-full rounded-full transition-all duration-300 ${
                        triviaState.revealed ? 'bg-[#CCFF00]' : 'bg-[#8B5CF6]'
                      }`}
                    />
                  </div>

                  <h4 className="mt-3.5 font-display text-sm font-bold leading-snug text-[#F4F4F5] sm:text-base">
                    {triviaState.question.question}
                  </h4>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {triviaState.question.options.map((optionText, idx) => {
                      const isCorrect = idx === triviaState.question.answerIndex
                      const isHighlighted = triviaState.revealed && isCorrect
                      const isDimmed = triviaState.revealed && !isCorrect

                      return (
                        <div
                          key={`${triviaState.question.id}-opt-${idx}`}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-all ${
                            isHighlighted
                              ? 'border-[#CCFF00] bg-[#CCFF00]/15 font-bold text-[#CCFF00]'
                              : isDimmed
                                ? 'border-white/[0.05] bg-[#0C0C10]/60 text-[#8E8E98]/60'
                                : 'border-white/[0.09] bg-[#0C0C10] text-[#F4F4F5]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold ${
                                isHighlighted
                                  ? 'bg-[#CCFF00] text-[#050507]'
                                  : 'bg-white/10 text-[#F4F4F5]'
                              }`}
                            >
                              {TRIVIA_OPTION_LETTERS[idx]}
                            </span>
                            <span className="break-words">{optionText}</span>
                          </div>
                          {isHighlighted && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#CCFF00]" />
                          )}
                        </div>
                      )
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={revealTriviaAnswer}
                      disabled={triviaState.revealed}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#CCFF00]/65 bg-[#CCFF00] px-3.5 py-2.5 font-mono text-xs font-bold text-[#050507] transition-all hover:bg-[#d9ff3b] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {triviaState.revealed ? 'Answer Revealed' : 'Reveal Answer'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={clearTrivia}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#FF3B30]/50 bg-[#FF3B30]/12 px-3.5 py-2.5 font-mono text-xs font-bold text-[#FF3B30] transition-colors hover:bg-[#FF3B30] hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Clear Trivia</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-5 rounded-xl border border-dashed border-white/10 bg-[#050507]/70 p-4 text-center">
                  <p className="font-mono text-xs font-semibold text-[#F4F4F5]">
                    No active trivia on /overlay
                  </p>
                  <p className="mt-1 text-xs text-[#8E8E98]">
                    Pick any question below or fire a random 15s trivia round.
                  </p>
                </div>
              )}

              {/* Question Bank Selector */}
              <div className="mt-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                    Trivia Bank ({TRIVIA_BANK.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => handleLaunchTrivia(selectedBankQuestion)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#CCFF00]/45 bg-[#CCFF00]/12 px-2.5 py-1 font-mono text-[11px] font-bold text-[#CCFF00] transition-colors hover:bg-[#CCFF00] hover:text-[#050507]"
                  >
                    <span>Launch Selected (15s)</span>
                  </button>
                </div>

                <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
                  {TRIVIA_BANK.map((item) => {
                    const isSelected = selectedTriviaId === item.id
                    const isCurrentlyLive = triviaState?.question.id === item.id
                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl border p-3 transition-all ${
                          isCurrentlyLive
                            ? 'border-[#8B5CF6]/70 bg-[#8B5CF6]/10'
                            : isSelected
                              ? 'border-[#CCFF00]/45 bg-[#050507]'
                              : 'border-white/[0.07] bg-[#050507] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedTriviaId(item.id)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded border border-white/10 bg-[#0C0C10] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#8E8E98]">
                                {item.category}
                              </span>
                              {isCurrentlyLive && (
                                <span className="rounded border border-[#8B5CF6]/50 bg-[#8B5CF6]/20 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#8B5CF6]">
                                  LIVE
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 text-xs font-medium leading-snug text-[#F4F4F5]">
                              {item.question}
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTriviaId(item.id)
                              handleLaunchTrivia(item)
                            }}
                            className="shrink-0 rounded-lg border border-white/15 bg-[#0C0C10] px-2.5 py-1.5 font-mono text-[10px] font-bold text-[#F4F4F5] transition-colors hover:border-[#8B5CF6]/70 hover:bg-[#8B5CF6] hover:text-white"
                          >
                            Launch
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </motion.div>
  )
}
