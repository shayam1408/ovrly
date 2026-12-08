import { AnimatePresence, motion } from 'framer-motion'
import { Eye, ShieldAlert } from 'lucide-react'
import { useStudio } from '../../context/useStudio'

export function PanicBanner() {
  const { isPanicMode, togglePanicMode } = useStudio()

  return (
    <AnimatePresence>
      {isPanicMode && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2 }}
          className="overflow-hidden border-b border-[#FF3B30]/50 bg-[#21090B]"
        >
          <div className="flex flex-col items-start justify-between gap-3 px-4 py-3 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FF3B30]/20 text-[#FF3B30]">
                <ShieldAlert className="h-4 w-4 animate-pulse" />
              </span>
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF3B30]">
                  Screen Hidden / Safe Mode Active
                </p>
                <p className="text-xs text-[#F4F4F5]/85">
                  OBS Canvas is masked with a safe privacy shield and alert popups are
                  paused.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={togglePanicMode}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-[#0C0C10] px-3 py-1.5 text-xs font-semibold text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/50 hover:text-[#CCFF00]"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Exit Safe Mode</span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
