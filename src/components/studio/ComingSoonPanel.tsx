import { useEffect, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Briefcase,
  Check,
  CheckCircle2,
  Clapperboard,
  Lock,
  MonitorPlay,
  Sparkles,
  X,
} from 'lucide-react'
import {
  EXPANSION_SUITES,
  type ExpansionSuiteId,
  type ExpansionSuiteMeta,
} from '../../data/modules'
import { useStudio } from '../../context/useStudio'

const SUITE_ICONS: Record<ExpansionSuiteId, typeof MonitorPlay> = {
  youtube: MonitorPlay,
  reels: Clapperboard,
  'brand-hub': Briefcase,
}

function ComingSoonPanelCard({
  suite,
  onClose,
}: {
  suite: ExpansionSuiteMeta
  onClose: () => void
}) {
  const { joinWaitlist } = useStudio()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [joined, setJoined] = useState(false)

  const Icon = SUITE_ICONS[suite.id]

  const handleJoin = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Enter a valid email address.')
      return
    }
    setError(null)
    joinWaitlist(trimmed, suite.id, suite.title)
    setJoined(true)
    setEmail('')
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 8 }}
      transition={{ duration: 0.2 }}
      className="relative z-10 w-full max-w-lg rounded-2xl border border-[#8B5CF6]/35 bg-[#0C0C10] p-6 shadow-[0_30px_90px_-20px_rgba(139,92,246,0.35)]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#8B5CF6]">
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8B5CF6]">
              <Lock className="h-2.5 w-2.5" />
              {suite.badge} • {suite.eta}
            </span>
            <h2
              id="expansion-preview-title"
              className="mt-1 font-display text-xl font-bold text-[#F4F4F5]"
            >
              {suite.title}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-white/10 p-1.5 text-[#8E8E98] transition-colors hover:bg-white/5 hover:text-[#F4F4F5]"
          aria-label="Close expansion preview"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-[#8E8E98]">
        {suite.summary}
      </p>

      <div className="mt-5 rounded-xl border border-white/[0.08] bg-[#050507] p-4">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8E8E98]">
          Included Capabilities
        </p>
        <ul className="mt-3 space-y-2.5">
          {suite.features.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2 text-xs text-[#F4F4F5]"
            >
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {joined ? (
        <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-[#CCFF00]/35 bg-[#CCFF00]/10 px-4 py-3 text-xs text-[#CCFF00]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Waitlist confirmed for <strong>{suite.title}</strong>!
          </span>
        </div>
      ) : (
        <form onSubmit={handleJoin} className="mt-5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@channel.in"
              className="flex-1 rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-[#8E8E98]/60 focus:border-[#8B5CF6] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#CCFF00] px-4 py-2.5 text-xs font-semibold text-[#050507] transition-colors hover:bg-[#d8ff33]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Notify Me</span>
            </button>
          </div>
          {error && <p className="mt-1.5 text-xs text-[#FF3B30]">{error}</p>}
        </form>
      )}
    </motion.div>
  )
}

export function ComingSoonPanel() {
  const { activeExpansionPreview, setActiveExpansionPreview } = useStudio()
  const suite = EXPANSION_SUITES.find((item) => item.id === activeExpansionPreview)

  useEffect(() => {
    if (!suite) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveExpansionPreview(null)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [setActiveExpansionPreview, suite])

  return (
    <AnimatePresence>
      {suite && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="expansion-preview-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveExpansionPreview(null)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <ComingSoonPanelCard
            key={suite.id}
            suite={suite}
            onClose={() => setActiveExpansionPreview(null)}
          />
        </div>
      )}
    </AnimatePresence>
  )
}
