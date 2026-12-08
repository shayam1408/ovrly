import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, Volume2, VolumeX } from 'lucide-react'
import { OverlayCanvasStage } from '../components/overlay/OverlayCanvasStage'
import { useStudio } from '../context/useStudio'
import { parseOverlayQueryOverrides } from '../data/themes'

export function OverlayCanvasPage() {
  const [searchParams] = useSearchParams()
  const isObsEmbed = searchParams.get('obs') === '1'
  const [transparentMode, setTransparentMode] = useState<boolean>(isObsEmbed)
  const [hideControls, setHideControls] = useState<boolean>(isObsEmbed)
  const [audioEnabled, setAudioEnabled] = useState<boolean>(isObsEmbed)

  const { applyOverlayQueryOverrides } = useStudio()
  const appliedOverridesRef = useRef(false)

  useEffect(() => {
    if (appliedOverridesRef.current) return
    appliedOverridesRef.current = true
    if (parseOverlayQueryOverrides(searchParams)) {
      applyOverlayQueryOverrides(searchParams)
    }
  }, [applyOverlayQueryOverrides, searchParams])

  return (
    <div
      className={`relative flex min-h-screen w-full flex-col overflow-hidden ${
        transparentMode
          ? hideControls
            ? 'bg-transparent'
            : 'bg-transparent p-3 sm:p-5'
          : 'bg-obs-checker p-3 sm:p-5'
      }`}
    >
      {/* Non-overlapping Top Preview Bar (hidden when ?obs=1 or Hide HUD is clicked) */}
      {!hideControls && (
        <div className="z-40 mb-3 flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0C0C10]/95 px-3 py-2 shadow-[0_12px_36px_-14px_rgba(0,0,0,0.9)] backdrop-blur-xl">
          <div className="flex items-center gap-2.5">
            <Link
              to="/studio"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#050507] px-2.5 py-1.5 font-mono text-[11px] text-[#8E8E98] transition-colors hover:border-white/25 hover:text-[#F4F4F5]"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>Studio</span>
            </Link>

            {!transparentMode && (
              <span className="hidden font-mono text-[10px] tracking-wider text-[#8E8E98] sm:inline">
                1920 × 1080 SAFE CANVAS
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setTransparentMode((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                transparentMode
                  ? 'bg-[#CCFF00] font-semibold text-[#050507]'
                  : 'border border-white/10 bg-[#050507] text-[#F4F4F5] hover:border-white/25'
              }`}
            >
              {transparentMode ? (
                <Eye className="h-3 w-3" />
              ) : (
                <EyeOff className="h-3 w-3" />
              )}
              <span>{transparentMode ? 'Alpha Active' : 'Preview Checker'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAudioEnabled((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                audioEnabled
                  ? 'border border-[#CCFF00]/45 bg-[#CCFF00]/15 font-semibold text-[#CCFF00]'
                  : 'border border-white/10 bg-[#050507] text-[#8E8E98] hover:border-white/25 hover:text-[#F4F4F5]'
              }`}
            >
              {audioEnabled ? (
                <Volume2 className="h-3 w-3" />
              ) : (
                <VolumeX className="h-3 w-3" />
              )}
              <span>{audioEnabled ? 'OBS Audio On' : 'Audio Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => setHideControls(true)}
              className="rounded-lg border border-white/10 bg-[#050507] px-2.5 py-1.5 font-mono text-[11px] text-[#8E8E98] transition-colors hover:border-white/25 hover:text-[#F4F4F5]"
            >
              Hide HUD
            </button>
          </div>
        </div>
      )}

      {/* Full-Screen OBS Canvas Stage */}
      <div
        className={`relative flex w-full flex-1 flex-col overflow-hidden ${
          transparentMode
            ? hideControls
              ? 'min-h-screen'
              : 'min-h-0 flex-1'
            : 'min-h-0 flex-1 rounded-2xl border border-dashed border-white/[0.12]'
        }`}
      >
        <OverlayCanvasStage
          compact={false}
          transparentMode={transparentMode}
          enableAudioOnAlert={audioEnabled}
        />
      </div>
    </div>
  )
}
