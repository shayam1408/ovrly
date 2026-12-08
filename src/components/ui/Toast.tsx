import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info, ShieldAlert, Sparkles, X } from 'lucide-react'
import { useStudio } from '../../context/useStudio'
import type { ToastVariant } from '../../context/studioContext'

const VARIANT_STYLES: Record<
  ToastVariant,
  { border: string; iconColor: string; Icon: typeof CheckCircle2 }
> = {
  lime: {
    border: 'border-[#CCFF00]/55 bg-[#0C0C10]',
    iconColor: 'text-[#CCFF00]',
    Icon: CheckCircle2,
  },
  crimson: {
    border: 'border-[#FF3B30]/65 bg-[#0C0C10]',
    iconColor: 'text-[#FF3B30]',
    Icon: ShieldAlert,
  },
  violet: {
    border: 'border-[#8B5CF6]/55 bg-[#0C0C10]',
    iconColor: 'text-[#8B5CF6]',
    Icon: Sparkles,
  },
  neutral: {
    border: 'border-white/20 bg-[#0C0C10]',
    iconColor: 'text-[#F4F4F5]',
    Icon: Info,
  },
}

export function ToastViewport() {
  const { toasts, dismissToast } = useStudio()

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:bottom-6 sm:right-6"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const style = VARIANT_STYLES[toast.variant]
          const Icon = style.Icon

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-3.5 py-3 shadow-[0_20px_50px_rgba(0,0,0,0.95)] backdrop-blur-md ${style.border}`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconColor}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#F4F4F5]">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-xs leading-relaxed text-[#8E8E98]">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded-md p-1 text-[#8E8E98] transition-colors hover:bg-white/5 hover:text-[#F4F4F5]"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
