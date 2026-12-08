import { useEffect, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Lock, Sparkles, X } from 'lucide-react'
import { EXPANSION_SUITES, type ExpansionSuiteId } from '../../data/modules'
import { useStudio } from '../../context/useStudio'

interface WaitlistModalProps {
  isOpen: boolean
  initialSuiteId: ExpansionSuiteId | 'all'
  onClose: () => void
}

function WaitlistModalContent({
  initialSuiteId,
  onClose,
}: {
  initialSuiteId: ExpansionSuiteId | 'all'
  onClose: () => void
}) {
  const { joinWaitlist, waitlistEntries } = useStudio()
  const [selectedSuite, setSelectedSuite] = useState<ExpansionSuiteId | 'all'>(
    initialSuiteId,
  )
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null)

  const selectedSuiteName =
    selectedSuite === 'all'
      ? 'Full Creator Ecosystem'
      : EXPANSION_SUITES.find((item) => item.id === selectedSuite)?.title ??
        'Creator Ecosystem'

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = email.trim()
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailPattern.test(trimmed)) {
      setError('Please enter a valid creator email address.')
      return
    }
    setError(null)
    joinWaitlist(trimmed, selectedSuite, selectedSuiteName)
    setSubmittedEmail(trimmed)
    setEmail('')
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 8 }}
      transition={{ duration: 0.2 }}
      className="relative z-10 w-full max-w-md rounded-2xl border border-white/15 bg-[#0C0C10] p-6 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8B5CF6]">
            <Lock className="h-3 w-3" />
            Early Access Waitlist
          </span>
          <h3
            id="waitlist-modal-title"
            className="mt-3 font-display text-xl font-bold text-[#F4F4F5]"
          >
            Reserve your Creator Ecosystem spot
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-white/10 p-1.5 text-[#8E8E98] transition-colors hover:bg-white/5 hover:text-[#F4F4F5]"
          aria-label="Close waitlist modal"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {submittedEmail ? (
        <div className="mt-5 rounded-xl border border-[#CCFF00]/35 bg-[#CCFF00]/[0.07] p-4">
          <div className="flex items-center gap-2.5 text-[#CCFF00]">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <p className="font-display text-sm font-semibold">
              You&apos;re on the list!
            </p>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#F4F4F5]">
            Saved <span className="font-mono text-[#CCFF00]">{submittedEmail}</span>{' '}
            for <span className="font-semibold">{selectedSuiteName}</span>.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-4 w-full rounded-lg bg-[#CCFF00] px-4 py-2.5 text-xs font-semibold text-[#050507] transition-colors hover:bg-[#d8ff33]"
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="waitlist-suite"
              className="block font-mono text-[11px] uppercase tracking-wider text-[#8E8E98]"
            >
              Expansion Suite
            </label>
            <select
              id="waitlist-suite"
              value={selectedSuite}
              onChange={(e) =>
                setSelectedSuite(e.target.value as ExpansionSuiteId | 'all')
              }
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-sm text-[#F4F4F5] focus:border-[#CCFF00]/60 focus:outline-none"
            >
              <option value="all">All Creator Ecosystem Suites</option>
              {EXPANSION_SUITES.map((suite) => (
                <option key={suite.id} value={suite.id}>
                  {suite.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="waitlist-email"
              className="block font-mono text-[11px] uppercase tracking-wider text-[#8E8E98]"
            >
              Creator Email
            </label>
            <input
              id="waitlist-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="creator@ovrly.in"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-[#8E8E98]/60 focus:border-[#CCFF00]/60 focus:outline-none"
              autoFocus
            />
            {error && <p className="mt-1.5 text-xs text-[#FF3B30]">{error}</p>}
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#CCFF00] px-4 py-3 text-sm font-semibold text-[#050507] transition-all hover:bg-[#d8ff33]"
          >
            <Sparkles className="h-4 w-4" />
            <span>Join Waitlist</span>
          </button>

          {waitlistEntries.length > 0 && (
            <p className="text-center font-mono text-[11px] text-[#8E8E98]">
              {waitlistEntries.length} saved locally on this browser
            </p>
          )}
        </form>
      )}
    </motion.div>
  )
}

export function WaitlistModal({
  isOpen,
  initialSuiteId,
  onClose,
}: WaitlistModalProps) {
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="waitlist-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />

          <WaitlistModalContent
            key={initialSuiteId}
            initialSuiteId={initialSuiteId}
            onClose={onClose}
          />
        </div>
      )}
    </AnimatePresence>
  )
}
