import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Ban,
  BookmarkPlus,
  Check,
  Clapperboard,
  Clock,
  Copy,
  ExternalLink,
  FileAudio,
  Film,
  Image as ImageIcon,
  Keyboard,
  MapPin,
  OctagonX,
  Plus,
  Radio,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react'
import { OverlayCanvasStage } from '../components/overlay/OverlayCanvasStage'
import { useStudio } from '../context/useStudio'
import { SOUNDBOX_POSITIONS } from '../data/soundbox'
import type {
  ClipTag,
  SoundboxCategory,
  SoundboxMediaType,
  SoundboxPad,
  SoundboxPosition,
} from '../types/studio'
import { formatDurationHMS } from '../utils/formatters'

type DeckFilter = 'all' | SoundboxCategory

interface SelectedMediaDraft {
  fileName: string
  fileSizeBytes: number
  mediaUrl: string
  mimeType: string
  mediaType: SoundboxMediaType
  category: SoundboxCategory
}

const DECK_TABS: Array<{ id: DeckFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'audio', label: 'Audio FX' },
  { id: 'meme', label: 'Meme Popups' },
]

const HOTKEY_SUGGESTIONS = ['F2', 'F3', 'F4', 'Q', 'E', 'R'] as const

const CLIP_TAGS: ClipTag[] = ['Clutch', 'Funny', 'Fail', 'Meme']

const CLIP_TAG_STYLES: Record<
  ClipTag,
  { active: string; inactive: string; dot: string }
> = {
  Clutch: {
    active: 'border-[#CCFF00]/65 bg-[#CCFF00] text-[#050507] font-bold',
    inactive:
      'border-white/10 bg-[#050507] text-[#8E8E98] hover:border-[#CCFF00]/45 hover:text-[#CCFF00]',
    dot: 'bg-[#CCFF00]',
  },
  Funny: {
    active: 'border-[#8B5CF6]/70 bg-[#8B5CF6] text-white font-bold',
    inactive:
      'border-white/10 bg-[#050507] text-[#8E8E98] hover:border-[#8B5CF6]/45 hover:text-[#8B5CF6]',
    dot: 'bg-[#8B5CF6]',
  },
  Fail: {
    active: 'border-[#FF3B30]/70 bg-[#FF3B30] text-white font-bold',
    inactive:
      'border-white/10 bg-[#050507] text-[#8E8E98] hover:border-[#FF3B30]/45 hover:text-[#FF3B30]',
    dot: 'bg-[#FF3B30]',
  },
  Meme: {
    active: 'border-amber-400/70 bg-amber-400 text-[#050507] font-bold',
    inactive:
      'border-white/10 bg-[#050507] text-[#8E8E98] hover:border-amber-400/45 hover:text-amber-300',
    dot: 'bg-amber-400',
  },
}

const POSITION_LABEL_MAP: Record<SoundboxPosition, string> = Object.fromEntries(
  SOUNDBOX_POSITIONS.map((item) => [item.id, item.label]),
) as Record<SoundboxPosition, string>

function inferMediaFromFile(file: File): {
  mediaType: SoundboxMediaType
  category: SoundboxCategory
  mimeType: string
} {
  const lowerName = file.name.toLowerCase()
  const mime = file.type.toLowerCase()

  if (
    mime.startsWith('video/') ||
    lowerName.endsWith('.mp4') ||
    lowerName.endsWith('.webm') ||
    lowerName.endsWith('.mov')
  ) {
    return {
      mediaType: 'video-file',
      category: 'meme',
      mimeType: file.type || 'video/mp4',
    }
  }

  if (
    mime.startsWith('image/') ||
    lowerName.endsWith('.gif') ||
    lowerName.endsWith('.png') ||
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg') ||
    lowerName.endsWith('.webp')
  ) {
    return {
      mediaType: 'image-file',
      category: 'meme',
      mimeType: file.type || 'image/png',
    }
  }

  return {
    mediaType: 'audio-file',
    category: 'audio',
    mimeType: file.type || 'audio/mpeg',
  }
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function stripFileExtension(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim()
}

function normalizeHotkeyInput(raw: string): string {
  const cleaned = raw.trim().toUpperCase()
  if (!cleaned) return ''
  if (/^F([1-9]|1[0-2])$/.test(cleaned)) {
    return cleaned
  }
  return cleaned.slice(0, 1)
}

function getPadMediaBadge(pad: SoundboxPad): string {
  switch (pad.mediaType) {
    case 'video-file':
      return 'MP4/WEBM'
    case 'image-file':
      return 'IMG/GIF'
    case 'audio-file':
      return 'AUDIO'
    case 'synth':
    default:
      return 'SYNTH'
  }
}

export function SoundboxPage() {
  const {
    isLive,
    elapsedSeconds,
    isPanicMode,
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
    pushToast,
  } = useStudio()

  // Deck filter & master mute memory
  const [deckFilter, setDeckFilter] = useState<DeckFilter>('all')
  const prevVolumeRef = useRef<number>(0.85)

  // Custom Upload Pad Builder state
  const [selectedMedia, setSelectedMedia] = useState<SelectedMediaDraft | null>(
    null,
  )
  const [customLabel, setCustomLabel] = useState('')
  const [customHotkey, setCustomHotkey] = useState('')
  const [customVolume, setCustomVolume] = useState(0.85)
  const [customPosition, setCustomPosition] =
    useState<SoundboxPosition>('center')
  const [customTipTriggerable, setCustomTipTriggerable] = useState(true)
  const [fallbackCategory, setFallbackCategory] =
    useState<SoundboxCategory>('meme')

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const unsubmittedBlobUrlRef = useRef<string | null>(null)

  // Clip That! Timestamp Logger state
  const [selectedClipTag, setSelectedClipTag] = useState<ClipTag>('Clutch')
  const [clipNoteDraft, setClipNoteDraft] = useState('')
  const [copiedClips, setCopiedClips] = useState(false)
  const copyClipsTimerRef = useRef<number | null>(null)

  // Cleanup any unsubmitted blob URL & copy timer on unmount
  useEffect(() => {
    return () => {
      if (unsubmittedBlobUrlRef.current) {
        try {
          URL.revokeObjectURL(unsubmittedBlobUrlRef.current)
        } catch {
          // Ignore cleanup errors
        }
        unsubmittedBlobUrlRef.current = null
      }
      if (copyClipsTimerRef.current) {
        window.clearTimeout(copyClipsTimerRef.current)
      }
    }
  }, [])

  // Keyboard Hotkeys Listener (1–9, F1–F4, custom pad hotkeys)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return
      if (event.altKey || event.ctrlKey || event.metaKey) return

      const target = event.target as HTMLElement | null
      if (target) {
        const tag = target.tagName
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable
        ) {
          return
        }
      }

      const pressedKey = event.key.toUpperCase()
      if (
        pressedKey === 'F1' ||
        pressedKey === 'F2' ||
        pressedKey === 'F3' ||
        pressedKey === 'F4'
      ) {
        event.preventDefault()
      }

      if (!pressedKey) return

      const matchedPad = soundboxPads.find(
        (pad) => pad.hotkey.trim().toUpperCase() === pressedKey,
      )
      if (matchedPad) {
        triggerSoundboxPad(matchedPad)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [soundboxPads, triggerSoundboxPad])

  const audioPadCount = useMemo(
    () => soundboxPads.filter((p) => p.category === 'audio').length,
    [soundboxPads],
  )
  const memePadCount = useMemo(
    () => soundboxPads.filter((p) => p.category === 'meme').length,
    [soundboxPads],
  )
  const tipReadyCount = useMemo(
    () => soundboxPads.filter((p) => p.tipTriggerable).length,
    [soundboxPads],
  )

  const filteredPads = useMemo(() => {
    if (deckFilter === 'all') return soundboxPads
    return soundboxPads.filter((pad) => pad.category === deckFilter)
  }, [deckFilter, soundboxPads])

  const normalizedDraftHotkey = useMemo(
    () => normalizeHotkeyInput(customHotkey),
    [customHotkey],
  )

  const conflictingHotkeyPad = useMemo(() => {
    if (!normalizedDraftHotkey) return null
    return (
      soundboxPads.find(
        (pad) => pad.hotkey.trim().toUpperCase() === normalizedDraftHotkey,
      ) ?? null
    )
  }, [normalizedDraftHotkey, soundboxPads])

  const masterVolumePct = Math.round(masterVolume * 100)

  const handleToggleMuteMaster = useCallback(() => {
    if (masterVolume > 0) {
      prevVolumeRef.current = masterVolume
      setMasterVolume(0)
    } else {
      setMasterVolume(prevVolumeRef.current > 0 ? prevVolumeRef.current : 0.85)
    }
  }, [masterVolume, setMasterVolume])

  const clearSelectedFile = useCallback((revokePreview = true) => {
    if (revokePreview && unsubmittedBlobUrlRef.current) {
      try {
        URL.revokeObjectURL(unsubmittedBlobUrlRef.current)
      } catch {
        // Ignore
      }
    }
    unsubmittedBlobUrlRef.current = null
    setSelectedMedia(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [])

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (unsubmittedBlobUrlRef.current) {
      try {
        URL.revokeObjectURL(unsubmittedBlobUrlRef.current)
      } catch {
        // Ignore
      }
      unsubmittedBlobUrlRef.current = null
    }

    const inferred = inferMediaFromFile(file)
    const objectUrl = URL.createObjectURL(file)
    unsubmittedBlobUrlRef.current = objectUrl

    setSelectedMedia({
      fileName: file.name,
      fileSizeBytes: file.size,
      mediaUrl: objectUrl,
      mimeType: inferred.mimeType,
      mediaType: inferred.mediaType,
      category: inferred.category,
    })

    if (!customLabel.trim()) {
      setCustomLabel(stripFileExtension(file.name) || 'Custom Pad')
    }
  }

  const handleAddCustomPad = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const cleanLabel =
      customLabel.trim() ||
      (selectedMedia ? stripFileExtension(selectedMedia.fileName) : '')

    if (!cleanLabel) {
      pushToast(
        'Label or media file required',
        'Enter a pad label or upload an audio/video/image file first.',
        'crimson',
      )
      return
    }

    const resolvedCategory: SoundboxCategory = selectedMedia
      ? selectedMedia.category
      : fallbackCategory
    const resolvedMediaType: SoundboxMediaType = selectedMedia
      ? selectedMedia.mediaType
      : resolvedCategory === 'audio'
        ? 'audio-file'
        : 'image-file'

    // Transfer blob URL ownership to StudioProvider (do not revoke on form reset)
    unsubmittedBlobUrlRef.current = null

    addCustomSoundboxPad({
      label: cleanLabel,
      category: resolvedCategory,
      hotkey: normalizedDraftHotkey,
      volume: customVolume,
      position: customPosition,
      tipTriggerable: customTipTriggerable,
      mediaType: resolvedMediaType,
      mediaUrl: selectedMedia?.mediaUrl,
      mimeType: selectedMedia?.mimeType,
    })

    // Reset form cleanly
    setCustomLabel('')
    setCustomHotkey('')
    setCustomVolume(0.85)
    setCustomPosition('center')
    setCustomTipTriggerable(true)
    setFallbackCategory('meme')
    clearSelectedFile(false)
  }

  const handleRemoveCustomPad = (pad: SoundboxPad) => {
    removeCustomSoundboxPad(pad.id)
    pushToast(
      `Removed "${pad.label}"`,
      'Custom pad cleared from Soundbox Deck.',
      'neutral',
    )
  }

  const handleLogClip = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    logClipTimestamp(selectedClipTag, clipNoteDraft)
    setClipNoteDraft('')
  }

  const handleCopyAllTimestamps = async () => {
    if (clipLogs.length === 0) {
      pushToast(
        'No clips logged yet',
        'Tap "Log Clip Now" to record your first highlight marker.',
        'neutral',
      )
      return
    }

    const formatted = [...clipLogs]
      .reverse()
      .map((item) => `${item.timestampLabel} — [${item.tag}] ${item.note}`)
      .join('\n')

    try {
      await navigator.clipboard.writeText(formatted)
      setCopiedClips(true)
      pushToast(
        'Copied all timestamps',
        `${clipLogs.length} highlight marker${clipLogs.length === 1 ? '' : 's'} ready for VOD editing.`,
        'lime',
      )
      if (copyClipsTimerRef.current) {
        window.clearTimeout(copyClipsTimerRef.current)
      }
      copyClipsTimerRef.current = window.setTimeout(() => {
        setCopiedClips(false)
        copyClipsTimerRef.current = null
      }, 2000)
    } catch {
      pushToast(
        'Clipboard blocked',
        'Browser prevented clipboard write — copy manually from the log list.',
        'neutral',
      )
    }
  }

  const activeCategory = selectedMedia ? selectedMedia.category : fallbackCategory
  const activeMediaType = selectedMedia
    ? selectedMedia.mediaType
    : fallbackCategory === 'audio'
      ? 'audio-file'
      : 'image-file'

  return (
    <div className="space-y-6">
      {/* 1. Master Controls & Live Soundbox Header */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-stretch">
        {/* Left: Master Controls Card */}
        <div className="obsidian-card relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-4 sm:p-6 xl:col-span-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 -top-20 h-52 w-52 rounded-full bg-[#CCFF00]/[0.06] blur-3xl"
          />

          <div className="relative">
            {/* Top Status & Hotkey Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CCFF00]/40 bg-[#CCFF00]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#CCFF00]">
                <Volume2 className="h-3 w-3" />
                <span>Soundbox &amp; Meme Engine</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#F4F4F5]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#CCFF00]" />
                <Keyboard className="h-3 w-3 text-[#8B5CF6]" />
                <span>Hotkeys Active • Press 1–9, F1</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#050507] px-2.5 py-0.5 font-mono text-[10px] text-[#8E8E98]">
                <Radio className="h-3 w-3 text-[#CCFF00]" />
                <span>{tipReadyCount} Tip-Ready</span>
              </span>
            </div>

            <h2 className="mt-3 font-display text-xl font-bold tracking-tight text-[#F4F4F5] sm:text-2xl">
              Live Soundbox, Meme Deck &amp; Clip Logger
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#8E8E98] sm:text-sm">
              Fire instant audio SFX, launch custom uploaded video/image meme
              popups onto your OBS canvas, and bookmark stream highlights with
              zero latency.
            </p>

            {isPanicMode && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#FF3B30]/45 bg-[#FF3B30]/10 px-3 py-2 font-mono text-xs text-[#FF3B30]">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>
                  Privacy Panic Mode active — soundbox audio &amp; meme popups
                  are muted until Safe Mode is exited.
                </span>
              </div>
            )}
          </div>

          {/* Master Volume + Emergency Stop Bar */}
          <div className="relative mt-5 space-y-4 rounded-xl border border-white/[0.08] bg-[#050507] p-4">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="soundbox-master-volume"
                  className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                >
                  <button
                    type="button"
                    onClick={handleToggleMuteMaster}
                    aria-label={
                      masterVolumePct === 0
                        ? 'Unmute master volume'
                        : 'Mute master volume'
                    }
                    className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-white/10 bg-[#0C0C10] text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/45 hover:text-[#CCFF00]"
                  >
                    {masterVolumePct === 0 ? (
                      <VolumeX className="h-3.5 w-3.5 text-[#FF3B30]" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-[#CCFF00]" />
                    )}
                  </button>
                  <span>Master Volume</span>
                </label>

                <span className="rounded-md border border-[#CCFF00]/35 bg-[#CCFF00]/10 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#CCFF00]">
                  {masterVolumePct}%
                </span>
              </div>

              <input
                id="soundbox-master-volume"
                type="range"
                min={0}
                max={100}
                step={1}
                value={masterVolumePct}
                onChange={(e) => setMasterVolume(Number(e.target.value) / 100)}
                className="mt-2.5 h-2 w-full cursor-pointer accent-[#CCFF00]"
              />

              <div className="mt-1 flex justify-between font-mono text-[10px] text-[#8E8E98]">
                <span>0% Muted</span>
                <span>50% Balanced</span>
                <span>100% Full Gain</span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 border-t border-white/[0.06] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={stopAllSoundbox}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#FF3B30]/70 bg-[#FF3B30]/15 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#FF3B30] shadow-[0_0_24px_-8px_rgba(255,59,48,0.55)] transition-all hover:bg-[#FF3B30] hover:text-white"
              >
                <OctagonX className="h-4 w-4 shrink-0" />
                <span>Stop All Audio / Clear Screen</span>
              </button>

              <a
                href="/overlay"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0C0C10] px-3.5 py-2.5 font-mono text-xs font-medium text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/50 hover:text-[#CCFF00]"
              >
                <span>Open /overlay Output</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Right: Live Compact 16:9 Overlay Preview Card */}
        <div className="obsidian-card flex min-w-0 flex-col justify-between rounded-2xl p-4 sm:p-5 xl:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                  isPanicMode
                    ? 'animate-pulse bg-[#FF3B30]'
                    : activeSoundboxEvent
                      ? 'animate-pulse bg-[#CCFF00]'
                      : 'bg-white/30'
                }`}
              />
              <div className="min-w-0">
                <h3 className="truncate font-display text-sm font-bold text-[#F4F4F5] sm:text-base">
                  Live Soundbox &amp; Meme Stage
                </h3>
                <p className="truncate text-[11px] text-[#8E8E98]">
                  In-page 16:9 mirror • synced via BroadcastChannel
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

          <div className="mt-3 flex min-h-[190px] aspect-video w-full flex-col overflow-hidden rounded-xl border border-white/[0.1] bg-[#050507] sm:min-h-0">
            <OverlayCanvasStage
              compact
              transparentMode={false}
              enableAudioOnAlert={false}
            />
          </div>

          {/* Active Soundbox Event Telemetry */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#050507] px-3 py-2 font-mono text-[11px]">
            {activeSoundboxEvent ? (
              <>
                <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-semibold text-[#CCFF00]">
                  <span>{activeSoundboxEvent.pad.popupEmoji}</span>
                  <span className="truncate">
                    Firing: {activeSoundboxEvent.pad.label}
                  </span>
                </span>
                <span className="shrink-0 rounded border border-[#CCFF00]/35 bg-[#CCFF00]/10 px-1.5 py-0.5 text-[10px] text-[#CCFF00]">
                  {POSITION_LABEL_MAP[activeSoundboxEvent.pad.position]}
                </span>
              </>
            ) : (
              <>
                <span className="truncate text-[#8E8E98]">
                  Ready — Click a pad or press 1–9, F1
                </span>
                <span className="shrink-0 text-[#F4F4F5]">
                  {soundboxPads.length} pads
                </span>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 2. Interactive Soundbox & Meme Deck */}
      <section className="obsidian-card rounded-2xl p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#CCFF00]/35 bg-[#CCFF00]/10 font-mono text-xs font-bold text-[#CCFF00]">
                01
              </span>
              <h3 className="font-display text-base font-bold text-[#F4F4F5] sm:text-lg">
                Interactive Soundbox &amp; Meme Deck
              </h3>
              <span className="rounded-full border border-white/10 bg-[#050507] px-2.5 py-0.5 font-mono text-[10px] text-[#8E8E98]">
                {filteredPads.length} shown
              </span>
            </div>
            <p className="mt-1 text-xs text-[#8E8E98]">
              Tap any pad or hit its keyboard hotkey to play SFX and pop memes
              onto your live stream.
            </p>
          </div>

          {/* Category Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter Soundbox pads by category"
            className="inline-flex w-full flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#050507] p-1 sm:w-auto"
          >
            {DECK_TABS.map((tab) => {
              const selected = deckFilter === tab.id
              const count =
                tab.id === 'all'
                  ? soundboxPads.length
                  : tab.id === 'audio'
                    ? audioPadCount
                    : memePadCount

              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setDeckFilter(tab.id)}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 font-mono text-xs font-semibold transition-all sm:flex-initial sm:px-3 ${
                    selected
                      ? 'bg-[#CCFF00] text-[#050507]'
                      : 'text-[#8E8E98] hover:text-[#F4F4F5]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded px-1 py-0.5 text-[10px] ${
                      selected
                        ? 'bg-[#050507]/15 text-[#050507]'
                        : 'bg-white/[0.06] text-[#8E8E98]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Soundbox Pad Grid */}
        {filteredPads.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-white/10 bg-[#050507]/70 p-6 text-center font-mono text-xs text-[#8E8E98]">
            No pads in this category yet. Upload a custom sound or meme below!
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredPads.map((pad) => {
              const isActive = activeSoundboxEvent?.pad.id === pad.id
              const isCrimsonActive = isActive && pad.accentRole === 'crimson'
              const positionLabel =
                POSITION_LABEL_MAP[pad.position] ?? 'Center'
              const categoryLabel =
                pad.category === 'audio' ? 'Audio FX' : 'Meme'

              return (
                <motion.div
                  key={pad.id}
                  layout
                  className={`group relative flex min-w-0 flex-col overflow-hidden rounded-xl border transition-all ${
                    isActive
                      ? isCrimsonActive
                        ? 'border-[#FF3B30] bg-[#140809] shadow-[0_0_28px_-4px_rgba(255,59,48,0.65)] ring-1 ring-[#FF3B30]/60'
                        : 'border-[#CCFF00] bg-[#0D1207] shadow-[0_0_28px_-4px_rgba(204,255,0,0.6)] ring-1 ring-[#CCFF00]/60'
                      : 'border-white/[0.08] bg-[#050507] hover:border-white/20 hover:bg-[#09090D]'
                  }`}
                >
                  {/* Animated glowing border pulse when active */}
                  {isActive && (
                    <motion.div
                      aria-hidden="true"
                      animate={{ opacity: [0.35, 0.9, 0.35] }}
                      transition={{
                        duration: 0.9,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className={`pointer-events-none absolute inset-0 rounded-xl border-2 ${
                        isCrimsonActive
                          ? 'border-[#FF3B30]'
                          : 'border-[#CCFF00]'
                      }`}
                    />
                  )}

                  {/* Primary Pad Trigger Button */}
                  <button
                    type="button"
                    onClick={() => triggerSoundboxPad(pad)}
                    className="relative flex flex-1 flex-col justify-between p-3.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#CCFF00]"
                  >
                    {/* Top: Emoji + Category Pill + Hotkey <kbd> */}
                    <div className="flex w-full items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-lg transition-transform group-hover:scale-105 ${
                            isActive
                              ? isCrimsonActive
                                ? 'border-[#FF3B30]/60 bg-[#FF3B30]/20'
                                : 'border-[#CCFF00]/60 bg-[#CCFF00]/20'
                              : 'border-white/10 bg-[#0C0C10]'
                          }`}
                          aria-hidden="true"
                        >
                          {pad.popupEmoji}
                        </span>

                        <div className="flex min-w-0 flex-wrap items-center gap-1">
                          <span
                            className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                              pad.category === 'audio'
                                ? 'border-[#8B5CF6]/35 bg-[#8B5CF6]/15 text-[#8B5CF6]'
                                : 'border-[#CCFF00]/35 bg-[#CCFF00]/10 text-[#CCFF00]'
                            }`}
                          >
                            {categoryLabel}
                          </span>

                          {pad.isCustom && (
                            <span className="rounded-full border border-white/15 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#F4F4F5]">
                              {getPadMediaBadge(pad)}
                            </span>
                          )}
                        </div>
                      </div>

                      {pad.hotkey ? (
                        <kbd
                          className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${
                            isActive
                              ? isCrimsonActive
                                ? 'border-[#FF3B30] bg-[#FF3B30] text-white'
                                : 'border-[#CCFF00] bg-[#CCFF00] text-[#050507]'
                              : 'border-white/15 bg-[#0C0C10] text-[#F4F4F5]'
                          }`}
                        >
                          {pad.hotkey}
                        </kbd>
                      ) : (
                        <kbd className="shrink-0 rounded-md border border-white/10 bg-[#0C0C10] px-2 py-0.5 font-mono text-[10px] text-[#8E8E98]">
                          —
                        </kbd>
                      )}
                    </div>

                    {/* Pad Label & Subtitle */}
                    <div className="mt-3 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-display text-sm font-bold text-[#F4F4F5]">
                          {pad.label}
                        </p>
                        {isActive && (
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-wider ${
                              isCrimsonActive
                                ? 'text-[#FF3B30]'
                                : 'text-[#CCFF00]'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 animate-ping rounded-full ${
                                isCrimsonActive
                                  ? 'bg-[#FF3B30]'
                                  : 'bg-[#CCFF00]'
                              }`}
                            />
                            LIVE
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#8E8E98]">
                        {pad.popupSubtitle}
                      </p>
                    </div>

                    {/* Position & Tip ₹20 Badges */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0C0C10] px-2 py-0.5 font-mono text-[10px] text-[#8E8E98]">
                        <MapPin className="h-2.5 w-2.5" />
                        <span>{positionLabel}</span>
                      </span>

                      {pad.tipTriggerable && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#CCFF00]/45 bg-[#CCFF00]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#CCFF00]">
                          <Zap className="h-2.5 w-2.5" />
                          <span>Tip ₹20</span>
                        </span>
                      )}
                    </div>
                  </button>

                  {/* Bottom Pad Utility Strip (Sibling to trigger button for valid a11y) */}
                  <div className="relative flex items-center justify-between gap-2 border-t border-white/[0.06] bg-[#09090D]/80 px-3 py-1.5 font-mono text-[10px]">
                    <button
                      type="button"
                      aria-pressed={pad.tipTriggerable}
                      onClick={() =>
                        updateSoundboxPad(pad.id, {
                          tipTriggerable: !pad.tipTriggerable,
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors ${
                        pad.tipTriggerable
                          ? 'text-[#CCFF00] hover:bg-[#CCFF00]/10'
                          : 'text-[#8E8E98] hover:bg-white/[0.06] hover:text-[#F4F4F5]'
                      }`}
                    >
                      <span>
                        {pad.tipTriggerable
                          ? 'Tip Trigger: ON'
                          : 'Enable Tip ₹20'}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <span className="tabular-nums text-[#8E8E98]">
                        {Math.round(pad.volume * 100)}%
                      </span>
                      {pad.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomPad(pad)}
                          aria-label={`Remove custom pad ${pad.label}`}
                          className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#FF3B30]/35 bg-[#FF3B30]/10 text-[#FF3B30] transition-colors hover:bg-[#FF3B30] hover:text-white"
                          title="Delete custom pad"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        )}
      </section>

      {/* 3 & 4. Custom Upload Pad Builder + "Clip That!" Timestamp Logger Panel */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        {/* 3. Custom Upload Pad Builder */}
        <div className="obsidian-card min-w-0 rounded-2xl p-4 sm:p-6 xl:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 font-mono text-xs font-bold text-[#8B5CF6]">
                02
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold text-[#F4F4F5] sm:text-lg">
                  Custom Upload Pad Builder
                </h3>
                <p className="text-xs text-[#8E8E98]">
                  In-memory session media (MP3, WAV, MP4, WebM, GIF, PNG)
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleAddCustomPad} className="mt-4 space-y-4">
            {/* File Upload Input */}
            <div>
              <label
                htmlFor="custom-pad-file-input"
                className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
              >
                Upload Sound or Meme Media
              </label>

              <input
                ref={fileInputRef}
                id="custom-pad-file-input"
                type="file"
                accept=".mp3,.wav,.mp4,.webm,.gif,.png,audio/*,video/*,image/*"
                onChange={handleFileChange}
                className="sr-only"
              />

              <label
                htmlFor="custom-pad-file-input"
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#050507] px-4 py-4 text-center transition-colors hover:border-[#CCFF00]/50 hover:bg-[#09090E]"
              >
                <Upload className="h-5 w-5 text-[#CCFF00]" />
                <span className="mt-1.5 text-xs font-semibold text-[#F4F4F5]">
                  {selectedMedia
                    ? 'Replace uploaded media file'
                    : 'Choose .mp3, .wav, .mp4, .webm, .gif, or .png'}
                </span>
                <span className="mt-0.5 font-mono text-[10px] text-[#8E8E98]">
                  Stored in memory via URL.createObjectURL (zero storage limits)
                </span>
              </label>

              {/* Selected File Preview & Auto-inferred Badge */}
              {selectedMedia && (
                <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-[#CCFF00]/35 bg-[#050507] p-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {selectedMedia.mediaType === 'image-file' ? (
                      <img
                        src={selectedMedia.mediaUrl}
                        alt={selectedMedia.fileName}
                        className="h-11 w-11 shrink-0 rounded-lg border border-white/10 object-cover"
                      />
                    ) : selectedMedia.mediaType === 'video-file' ? (
                      <video
                        src={selectedMedia.mediaUrl}
                        muted
                        loop
                        autoPlay
                        playsInline
                        className="h-11 w-11 shrink-0 rounded-lg border border-white/10 object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#8B5CF6]">
                        <FileAudio className="h-5 w-5" />
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-semibold text-[#F4F4F5]">
                        {selectedMedia.fileName}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                        <span className="rounded bg-[#CCFF00]/15 px-1.5 py-0.5 font-semibold text-[#CCFF00]">
                          {selectedMedia.category === 'audio'
                            ? 'Audio FX'
                            : 'Meme'}
                        </span>
                        <span className="rounded border border-white/10 bg-[#0C0C10] px-1.5 py-0.5 text-[#8E8E98]">
                          {selectedMedia.mediaType}
                        </span>
                        <span className="text-[#8E8E98]">
                          {formatFileSize(selectedMedia.fileSizeBytes)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => clearSelectedFile(true)}
                    aria-label="Clear selected file"
                    className="shrink-0 rounded-lg border border-white/10 p-1.5 text-[#8E8E98] transition-colors hover:border-[#FF3B30]/40 hover:text-[#FF3B30]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Fallback Category Indicator / Selector when no file is uploaded */}
              {!selectedMedia && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#050507] px-3 py-2 font-mono text-[11px]">
                  <span className="text-[#8E8E98]">
                    Mode ({activeMediaType}):
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFallbackCategory('audio')}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition-colors ${
                        activeCategory === 'audio'
                          ? 'bg-[#8B5CF6] text-white'
                          : 'bg-[#0C0C10] text-[#8E8E98] hover:text-[#F4F4F5]'
                      }`}
                    >
                      <FileAudio className="h-3 w-3" />
                      <span>Audio FX</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFallbackCategory('meme')}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition-colors ${
                        activeCategory === 'meme'
                          ? 'bg-[#CCFF00] font-semibold text-[#050507]'
                          : 'bg-[#0C0C10] text-[#8E8E98] hover:text-[#F4F4F5]'
                      }`}
                    >
                      {activeMediaType === 'video-file' ? (
                        <Film className="h-3 w-3" />
                      ) : (
                        <ImageIcon className="h-3 w-3" />
                      )}
                      <span>Meme Popup</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Custom Label & Keyboard Hotkey */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="min-w-0">
                <label
                  htmlFor="custom-pad-label"
                  className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                >
                  Custom Label
                </label>
                <input
                  id="custom-pad-label"
                  type="text"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="e.g. Siuuu / Victory"
                  className="w-full min-w-0 rounded-xl border border-white/10 bg-[#050507] px-3 py-2.5 text-sm text-[#F4F4F5] placeholder-[#8E8E98]/50 focus:border-[#CCFF00]/60 focus:outline-none"
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="custom-pad-hotkey"
                  className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                >
                  Keyboard Hotkey
                </label>
                <input
                  id="custom-pad-hotkey"
                  type="text"
                  maxLength={3}
                  value={customHotkey}
                  onChange={(e) =>
                    setCustomHotkey(e.target.value.toUpperCase())
                  }
                  onBlur={() => setCustomHotkey(normalizedDraftHotkey)}
                  placeholder="1–9, F2–F4, Q"
                  className="w-full min-w-0 rounded-xl border border-white/10 bg-[#050507] px-3 py-2.5 font-mono text-sm uppercase text-[#F4F4F5] placeholder-[#8E8E98]/50 focus:border-[#CCFF00]/60 focus:outline-none"
                />
              </div>
            </div>

            {/* Quick Hotkey Suggestions */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                  Quick keys:
                </span>
                {HOTKEY_SUGGESTIONS.map((keyOption) => {
                  const selected = normalizedDraftHotkey === keyOption
                  return (
                    <button
                      key={keyOption}
                      type="button"
                      onClick={() => setCustomHotkey(keyOption)}
                      className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold transition-colors ${
                        selected
                          ? 'border-[#CCFF00]/70 bg-[#CCFF00]/15 text-[#CCFF00]'
                          : 'border-white/10 bg-[#050507] text-[#8E8E98] hover:border-white/25 hover:text-[#F4F4F5]'
                      }`}
                    >
                      {keyOption}
                    </button>
                  )
                })}
              </div>
              {conflictingHotkeyPad && (
                <p className="font-mono text-[10px] text-amber-400">
                  Note: [{normalizedDraftHotkey}] is currently mapped to “
                  {conflictingHotkeyPad.label}”.
                </p>
              )}
            </div>

            {/* Pad Volume Slider */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="custom-pad-volume"
                  className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]"
                >
                  Pad Volume
                </label>
                <span className="rounded-md border border-[#8B5CF6]/35 bg-[#8B5CF6]/15 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#8B5CF6]">
                  {Math.round(customVolume * 100)}%
                </span>
              </div>
              <input
                id="custom-pad-volume"
                type="range"
                min={0}
                max={100}
                step={1}
                value={Math.round(customVolume * 100)}
                onChange={(e) => setCustomVolume(Number(e.target.value) / 100)}
                className="mt-2 h-2 w-full cursor-pointer accent-[#8B5CF6]"
              />
            </div>

            {/* Screen Position Selector */}
            <div>
              <span className="mb-2 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                Screen Position
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SOUNDBOX_POSITIONS.map((pos) => {
                  const selected = customPosition === pos.id
                  return (
                    <button
                      key={pos.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setCustomPosition(pos.id)}
                      className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-all ${
                        selected
                          ? 'border-[#CCFF00]/70 bg-[#CCFF00]/15 text-[#CCFF00]'
                          : 'border-white/10 bg-[#050507] text-[#8E8E98] hover:border-white/25 hover:text-[#F4F4F5]'
                      }`}
                    >
                      {pos.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Viewer Tip-Triggerable Toggle */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#050507] px-3.5 py-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#F4F4F5]">
                  Viewer Tip-Triggerable (₹20)
                </p>
                <p className="text-[11px] text-[#8E8E98]">
                  Allow viewers to fire this pad with a ₹20 UPI tip
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={customTipTriggerable}
                aria-label="Viewer Tip-Triggerable (₹20)"
                onClick={() => setCustomTipTriggerable((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] ${
                  customTipTriggerable
                    ? 'border-[#CCFF00]/70 bg-[#CCFF00]'
                    : 'border-white/15 bg-[#0C0C10]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full transition-transform ${
                    customTipTriggerable
                      ? 'translate-x-5.5 bg-[#050507]'
                      : 'translate-x-1 bg-[#8E8E98]'
                  }`}
                />
              </button>
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#CCFF00] px-4 py-3 text-sm font-bold text-[#050507] shadow-[0_0_24px_-6px_rgba(204,255,0,0.55)] transition-all hover:bg-[#d8ff33]"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Add Custom Pad</span>
            </button>
          </form>
        </div>

        {/* 4. "Clip That!" Timestamp Logger Panel */}
        <div className="obsidian-card min-w-0 rounded-2xl p-4 sm:p-6 xl:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#CCFF00]/35 bg-[#CCFF00]/10 font-mono text-xs font-bold text-[#CCFF00]">
                03
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-bold text-[#F4F4F5] sm:text-lg">
                    “Clip That!” Timestamp Logger
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#050507] px-2 py-0.5 font-mono text-[10px] text-[#8E8E98]">
                    <Clock className="h-2.5 w-2.5 text-[#CCFF00]" />
                    <span className="tabular-nums text-[#F4F4F5]">
                      {isLive ? formatDurationHMS(elapsedSeconds) : '00:00:00'}
                    </span>
                    <span>{isLive ? 'LIVE' : 'OFFLINE'}</span>
                  </span>
                </div>
                <p className="text-xs text-[#8E8E98]">
                  Mark VOD moments for Reels &amp; Shorts editing with one tap
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyAllTimestamps}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CCFF00]/45 bg-[#CCFF00]/10 px-3 py-1.5 font-mono text-xs font-semibold text-[#CCFF00] transition-colors hover:bg-[#CCFF00] hover:text-[#050507]"
              >
                {copiedClips ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy All Timestamps</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={clearClipLogs}
                disabled={clipLogs.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#050507] px-3 py-1.5 font-mono text-xs text-[#8E8E98] transition-colors hover:border-[#FF3B30]/45 hover:text-[#FF3B30] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Ban className="h-3.5 w-3.5" />
                <span>Clear Log</span>
              </button>
            </div>
          </div>

          {/* Quick Tag Selector + Note Input + Log Clip Now */}
          <form
            onSubmit={handleLogClip}
            className="mt-4 space-y-3.5 rounded-xl border border-white/[0.08] bg-[#050507] p-4"
          >
            <div>
              <span className="mb-2 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                Quick Highlight Tag
              </span>
              <div className="flex flex-wrap gap-2">
                {CLIP_TAGS.map((tag) => {
                  const selected = selectedClipTag === tag
                  const style = CLIP_TAG_STYLES[tag]
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSelectedClipTag(tag)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs transition-all ${
                        selected ? style.active : style.inactive
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          selected ? 'bg-current' : style.dot
                        }`}
                      />
                      <span>{tag}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <input
                type="text"
                aria-label="Clip highlight note"
                value={clipNoteDraft}
                onChange={(e) => setClipNoteDraft(e.target.value)}
                placeholder="Optional note (e.g. 1v4 ace on Ascent, insane flick)…"
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0C0C10] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder-[#8E8E98]/50 focus:border-[#CCFF00]/60 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#CCFF00] px-4 py-2.5 font-mono text-xs font-bold text-[#050507] shadow-[0_0_20px_-6px_rgba(204,255,0,0.55)] transition-all hover:bg-[#d8ff33]"
              >
                <BookmarkPlus className="h-4 w-4 stroke-[2.2]" />
                <span>Log Clip Now</span>
              </button>
            </div>
          </form>

          {/* Logged Clip Timestamps List */}
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
              Session Markers ({clipLogs.length})
            </span>
            {clipLogs.length > 0 && (
              <span className="font-mono text-[10px] text-[#8E8E98]">
                Click tag pills or edit notes inline
              </span>
            )}
          </div>

          <div className="mt-2.5 max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
            {clipLogs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 bg-[#050507]/70 p-6 text-center">
                <Clapperboard className="mx-auto h-6 w-6 text-[#8E8E98]/60" />
                <p className="mt-2 font-mono text-xs text-[#8E8E98]">
                  No clip timestamps logged yet. Hit{' '}
                  <span className="text-[#CCFF00]">Log Clip Now</span> whenever
                  something viral happens!
                </p>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {clipLogs.map((clip) => (
                  <motion.div
                    key={clip.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.16 }}
                    className="rounded-xl border border-white/[0.08] bg-[#050507] p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#CCFF00]/40 bg-[#CCFF00]/10 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#CCFF00]">
                          <Sparkles className="h-3 w-3" />
                          <span>{clip.timestampLabel}</span>
                        </span>

                        {/* Clickable Tag Pill Switcher */}
                        <div
                          className="flex flex-wrap items-center gap-1"
                          role="group"
                          aria-label={`Change tag for clip at ${clip.timestampLabel}`}
                        >
                          {CLIP_TAGS.map((tag) => {
                            const isCurrent = clip.tag === tag
                            const style = CLIP_TAG_STYLES[tag]
                            return (
                              <button
                                key={tag}
                                type="button"
                                aria-pressed={isCurrent}
                                onClick={() => updateClipLog(clip.id, { tag })}
                                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors ${
                                  isCurrent ? style.active : style.inactive
                                }`}
                              >
                                {tag}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteClipLog(clip.id)}
                        aria-label={`Delete clip at ${clip.timestampLabel}`}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0C0C10] text-[#8E8E98] transition-colors hover:border-[#FF3B30]/45 hover:bg-[#FF3B30]/15 hover:text-[#FF3B30]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2.5">
                      <input
                        type="text"
                        value={clip.note}
                        onChange={(e) =>
                          updateClipLog(clip.id, { note: e.target.value })
                        }
                        aria-label={`Note for clip at ${clip.timestampLabel}`}
                        placeholder="Add highlight note…"
                        className="w-full min-w-0 rounded-lg border border-white/[0.07] bg-[#0C0C10] px-3 py-1.5 text-xs text-[#F4F4F5] placeholder-[#8E8E98]/50 focus:border-[#CCFF00]/60 focus:outline-none"
                      />
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
