import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { HOW_IT_WORKS_STEPS } from '../../data/modules'

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-y border-white/[0.06] bg-[#07070A]/80 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#CCFF00]">
              How It Works
            </span>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F4F4F5] sm:text-4xl">
              From browser tab to live broadcast in 60 seconds.
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#8E8E98]">
            No local plugins, no bloated desktop apps, no complex OBS docks. Configure
            once and stream everywhere.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {HOW_IT_WORKS_STEPS.map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
              className="obsidian-card group relative flex flex-col justify-between rounded-2xl p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center rounded-lg border border-[#CCFF00]/30 bg-[#CCFF00]/10 px-2.5 py-1 font-mono text-xs font-semibold text-[#CCFF00]">
                    {item.step}
                  </span>
                  {idx < HOW_IT_WORKS_STEPS.length - 1 && (
                    <ArrowRight className="hidden h-4 w-4 text-white/25 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[#CCFF00] md:block" />
                  )}
                </div>

                <h3 className="mt-5 font-display text-lg font-semibold text-[#F4F4F5]">
                  {item.step}. {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#8E8E98]">
                  {item.description}
                </p>
              </div>

              <div className="mt-6 h-px w-full bg-gradient-to-r from-[#CCFF00]/35 via-white/[0.06] to-transparent opacity-60 transition-opacity group-hover:opacity-100" />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
