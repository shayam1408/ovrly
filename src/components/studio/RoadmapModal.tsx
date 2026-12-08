import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronUp, Map, Sparkles, X } from 'lucide-react'
import { ROADMAP_ITEMS } from '../../data/roadmap'
import { useStudio } from '../../context/useStudio'
import type { RoadmapStatus } from '../../types/studio'

const STATUS_BADGE_STYLES: Record<RoadmapStatus, string> = {
  'SHIPPED IN V1': 'border-[#CCFF00]/55 bg-[#CCFF00]/15 text-[#CCFF00]',
  'IN PROGRESS': 'border-[#CCFF00]/45 bg-[#CCFF00]/12 text-[#CCFF00]',
  'DROPPING SOON': 'border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#8B5CF6]',
  PLANNED: 'border-white/15 bg-white/[0.04] text-[#8E8E98]',
}

export function RoadmapModal() {
  const {
    isRoadmapOpen,
    setRoadmapOpen,
    roadmapVotes,
    upvotedRoadmapIds,
    toggleRoadmapUpvote,
  } = useStudio()

  useEffect(() => {
    if (!isRoadmapOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setRoadmapOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isRoadmapOpen, setRoadmapOpen])

  const totalVotes = ROADMAP_ITEMS.reduce(
    (sum, item) => sum + (roadmapVotes[item.id] ?? item.initialVotes),
    0,
  )

  return (
    <AnimatePresence>
      {isRoadmapOpen && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="roadmap-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setRoadmapOpen(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0C0C10] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)]"
          >
            {/* Header */}
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.08] px-4 py-4 sm:px-6 sm:py-5">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8B5CF6]">
                  <Map className="h-3 w-3" />
                  <span>Public Roadmap • {ROADMAP_ITEMS.length} Drops</span>
                </span>
                <h2
                  id="roadmap-modal-title"
                  className="mt-2.5 font-display text-xl font-bold tracking-tight text-[#F4F4F5] sm:text-2xl"
                >
                  Upcoming Drops &amp; Roadmap
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#8E8E98] sm:text-sm">
                  Upvote upcoming Streamer OS &amp; Creator Expansion releases to help
                  prioritize the next ovrly drop.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setRoadmapOpen(false)}
                className="shrink-0 rounded-lg border border-white/10 p-1.5 text-[#8E8E98] transition-colors hover:border-white/20 hover:bg-white/5 hover:text-[#F4F4F5]"
                aria-label="Close roadmap modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Roadmap List */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-6">
              {ROADMAP_ITEMS.map((item) => {
                const voteCount = roadmapVotes[item.id] ?? item.initialVotes
                const isUpvoted = Boolean(upvotedRoadmapIds[item.id])

                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3.5 rounded-xl border border-white/[0.08] bg-[#050507] p-4 transition-colors hover:border-white/15 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                            STATUS_BADGE_STYLES[item.status]
                          }`}
                        >
                          {item.status === 'IN PROGRESS' && (
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#CCFF00]" />
                          )}
                          <span>{item.status}</span>
                        </span>
                        <span className="font-mono text-[11px] text-[#8E8E98]">
                          {item.eta}
                        </span>
                      </div>

                      <h3 className="mt-2 font-display text-sm font-bold text-[#F4F4F5] sm:text-base">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#8E8E98]">
                        {item.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleRoadmapUpvote(item.id)}
                      aria-pressed={isUpvoted}
                      aria-label={`Upvote ${item.title}`}
                      className={`inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 font-mono transition-all sm:w-20 sm:flex-col sm:gap-0.5 sm:py-2.5 ${
                        isUpvoted
                          ? 'border-[#CCFF00]/65 bg-[#CCFF00]/15 text-[#CCFF00] shadow-[0_0_24px_-8px_rgba(204,255,0,0.65)]'
                          : 'border-white/10 bg-[#0C0C10] text-[#F4F4F5] hover:border-[#CCFF00]/40 hover:text-[#CCFF00]'
                      }`}
                    >
                      <ChevronUp
                        className={`h-4 w-4 transition-transform ${
                          isUpvoted ? '-translate-y-0.5 stroke-[2.75]' : ''
                        }`}
                      />
                      <span className="text-xs font-bold tabular-nums">
                        {voteCount}
                      </span>
                      <span className="text-[10px] uppercase tracking-wider opacity-80 sm:hidden">
                        {isUpvoted ? 'Upvoted' : 'Upvote'}
                      </span>
                    </button>
                  </div>
                )
              })}
            </div>

            {/* Footer */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[#08080C] px-4 py-3 sm:px-6">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#8E8E98]">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#CCFF00]" />
                <span>
                  {totalVotes.toLocaleString('en-IN')} live creator votes this session
                </span>
              </span>

              <button
                type="button"
                onClick={() => setRoadmapOpen(false)}
                className="rounded-lg border border-white/10 bg-[#0C0C10] px-3 py-1.5 font-mono text-xs text-[#F4F4F5] transition-colors hover:border-white/25"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
