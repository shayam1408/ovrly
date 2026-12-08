import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Briefcase,
  Check,
  Clapperboard,
  Lock,
  Map,
  MonitorPlay,
  Sparkles,
} from 'lucide-react'
import { EXPANSION_SUITES, type ExpansionSuiteId } from '../../data/modules'
import { useStudio } from '../../context/useStudio'
import { WaitlistModal } from './WaitlistModal'

const SUITE_ICONS: Record<ExpansionSuiteId, typeof MonitorPlay> = {
  youtube: MonitorPlay,
  reels: Clapperboard,
  'brand-hub': Briefcase,
}

export function EcosystemSection() {
  const { setRoadmapOpen } = useStudio()
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedSuiteId, setSelectedSuiteId] = useState<ExpansionSuiteId | 'all'>('all')

  const openWaitlist = (suiteId: ExpansionSuiteId | 'all') => {
    setSelectedSuiteId(suiteId)
    setModalOpen(true)
  }

  return (
    <section
      id="ecosystem"
      className="border-t border-white/[0.06] bg-[#07070A]/60 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#8B5CF6]">
              <Sparkles className="h-3.5 w-3.5" />
              Creator Ecosystem Expansion
            </span>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F4F4F5] sm:text-4xl">
              Beyond the livestream.
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#8E8E98]">
              Upcoming creator suites plug straight into your ovrly workspace — from
              YouTube packaging and Reels safe zones to automated sponsor kits.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setRoadmapOpen(true)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0C0C10] px-4 py-2.5 text-xs font-semibold text-[#F4F4F5] transition-all hover:border-[#CCFF00]/55 hover:text-[#CCFF00] sm:text-sm"
            >
              <Map className="h-3.5 w-3.5 text-[#CCFF00]" />
              <span>Roadmap</span>
            </button>

            <button
              type="button"
              onClick={() => openWaitlist('all')}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-4 py-2.5 text-xs font-semibold text-[#F4F4F5] transition-all hover:border-[#8B5CF6] hover:bg-[#8B5CF6]/25 sm:text-sm"
            >
              <Lock className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span>Join Waitlist</span>
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {EXPANSION_SUITES.map((suite, idx) => {
            const Icon = SUITE_ICONS[suite.id]
            return (
              <motion.div
                key={suite.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="obsidian-card flex flex-col justify-between rounded-2xl p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#F4F4F5]">
                      <Icon className="h-5 w-5 text-[#8B5CF6]" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8B5CF6]">
                      <Lock className="h-2.5 w-2.5" />
                      {suite.badge}
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-lg font-semibold text-[#F4F4F5]">
                    {suite.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#8E8E98]">
                    {suite.summary}
                  </p>

                  <ul className="mt-5 space-y-2">
                    {suite.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2 text-xs text-[#F4F4F5]/90"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-4">
                  <span className="font-mono text-[11px] text-[#8E8E98]">
                    {suite.eta}
                  </span>
                  <button
                    type="button"
                    onClick={() => openWaitlist(suite.id)}
                    className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/50 hover:text-[#CCFF00]"
                  >
                    Join Waitlist
                  </button>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      <WaitlistModal
        isOpen={modalOpen}
        initialSuiteId={selectedSuiteId}
        onClose={() => setModalOpen(false)}
      />
    </section>
  )
}
