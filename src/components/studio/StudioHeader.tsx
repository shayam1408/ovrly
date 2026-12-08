import { ExternalLink, Menu, Radio, Scissors, ShieldAlert } from 'lucide-react'
import { useStudio } from '../../context/useStudio'
import { formatDurationHMS } from '../../utils/formatters'

interface StudioHeaderProps {
  moduleTitle: string
  moduleSubtitle?: string
  onOpenMobileMenu: () => void
}

export function StudioHeader({
  moduleTitle,
  moduleSubtitle,
  onOpenMobileMenu,
}: StudioHeaderProps) {
  const {
    isLive,
    elapsedSeconds,
    isPanicMode,
    clipLogs,
    toggleLive,
    togglePanicMode,
    logClipTimestamp,
  } = useStudio()

  return (
    <header className="obsidian-glass sticky top-0 z-40 border-b border-white/[0.08] bg-[#050507]/95 backdrop-blur-xl">
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6">
        {/* Left: Mobile Drawer Trigger + Module Title */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0C0C10] text-[#F4F4F5] transition-colors hover:border-white/20 lg:hidden"
            aria-label="Open Studio sidebar"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate font-display text-base font-bold tracking-tight text-[#F4F4F5] sm:text-lg">
              {moduleTitle}
            </h1>
            {moduleSubtitle && (
              <p className="hidden truncate text-xs text-[#8E8E98] sm:block">
                {moduleSubtitle}
              </p>
            )}
          </div>
        </div>

        {/* Right: Stream Status Toggle, Clip That!, PANIC Button, Open OBS Output */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Stream Status Toggle (OFFLINE / pulsing LIVE + timer) */}
          <button
            type="button"
            onClick={toggleLive}
            aria-pressed={isLive}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition-all ${
              isLive
                ? 'border-[#FF3B30]/60 bg-[#FF3B30]/15 text-[#F4F4F5] shadow-[0_0_24px_-6px_rgba(255,59,48,0.65)]'
                : 'border-white/10 bg-[#0C0C10] text-[#8E8E98] hover:border-white/20 hover:text-[#F4F4F5]'
            }`}
            title="Toggle Live Session Status"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isLive ? 'animate-pulse bg-[#FF3B30]' : 'bg-white/25'
              }`}
            />
            <span>{isLive ? 'LIVE' : 'OFFLINE'}</span>
            {isLive && (
              <>
                <span className="text-white/25">|</span>
                <span className="tabular-nums text-[#CCFF00]">
                  {formatDurationHMS(elapsedSeconds)}
                </span>
              </>
            )}
            {!isLive && <Radio className="hidden h-3 w-3 opacity-60 sm:inline" />}
          </button>

          {/* Quick "Clip That!" Timestamp Logger */}
          <button
            type="button"
            onClick={() => logClipTimestamp('Clutch')}
            title="Log stream highlight (Alt+C)"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0C0C10] px-2.5 py-1.5 text-[11px] font-semibold text-[#F4F4F5] transition-all hover:border-[#CCFF00]/55 hover:bg-[#CCFF00]/10 hover:text-[#CCFF00] sm:px-3 sm:text-xs"
          >
            <Scissors className="h-3.5 w-3.5 shrink-0 text-[#CCFF00]" />
            <span className="whitespace-nowrap">Clip That!</span>
            {clipLogs.length > 0 && (
              <span className="rounded-full border border-[#CCFF00]/35 bg-[#CCFF00]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none tabular-nums text-[#CCFF00]">
                {clipLogs.length}
              </span>
            )}
          </button>

          {/* Quick Red PANIC Button */}
          <button
            type="button"
            onClick={togglePanicMode}
            aria-pressed={isPanicMode}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider transition-all ${
              isPanicMode
                ? 'border-[#FF3B30] bg-[#FF3B30] text-white shadow-[0_0_24px_rgba(255,59,48,0.65)]'
                : 'border-[#FF3B30]/50 bg-[#FF3B30]/15 text-[#FF3B30] hover:bg-[#FF3B30] hover:text-white'
            }`}
            title="Toggle Privacy Safe Mode"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>PANIC</span>
          </button>

          {/* Open OBS Output in New Tab */}
          <a
            href="/overlay"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#CCFF00] px-3 py-1.5 text-xs font-semibold text-[#050507] shadow-[0_0_20px_-6px_rgba(204,255,0,0.55)] transition-all hover:bg-[#d8ff33]"
          >
            <span className="hidden sm:inline">Open OBS Output</span>
            <span className="sm:hidden">OBS</span>
            <ExternalLink className="h-3.5 w-3.5 stroke-[2.5]" />
          </a>
        </div>
      </div>
    </header>
  )
}
