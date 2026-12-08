import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Check, Sparkles } from 'lucide-react'
import { PRICING_TIERS } from '../../data/modules'

export function PricingSection() {
  return (
    <section id="pricing" className="border-t border-white/[0.06] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#CCFF00]">
            Transparent INR Pricing
          </span>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F4F4F5] sm:text-4xl">
            Start free forever. Upgrade when you scale.
          </h2>
          <p className="mt-3 text-sm text-[#8E8E98] sm:text-base">
            Every streamer keeps 100% of their UPI tips on day one. No hidden fees, no
            dollar-converted pricing shocks.
          </p>
        </div>

        <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-5 md:grid-cols-2">
          {PRICING_TIERS.map((tier, idx) => (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
              className={`obsidian-card relative flex flex-col justify-between rounded-2xl p-6 sm:p-8 ${
                tier.highlighted
                  ? 'border-[#CCFF00]/35 bg-gradient-to-b from-[#111217] to-[#0C0C10] shadow-[0_0_60px_-24px_rgba(204,255,0,0.28)]'
                  : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-bold text-[#F4F4F5]">
                    {tier.name}
                  </h3>
                  {tier.badge && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8B5CF6]">
                      <Sparkles className="h-2.5 w-2.5" />
                      {tier.badge}
                    </span>
                  )}
                </div>

                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="font-mono text-4xl font-bold tracking-tight text-[#F4F4F5]">
                    {tier.price}
                  </span>
                  <span className="font-mono text-sm text-[#8E8E98]">{tier.period}</span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#8E8E98]">
                  {tier.description}
                </p>

                <ul className="mt-6 space-y-3 border-t border-white/[0.07] pt-6">
                  {tier.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2.5 text-sm text-[#F4F4F5]"
                    >
                      <Check
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          tier.highlighted ? 'text-[#CCFF00]' : 'text-[#8E8E98]'
                        }`}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                to={tier.ctaRoute}
                className={`mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-all ${
                  tier.highlighted
                    ? 'bg-[#CCFF00] text-[#050507] shadow-[0_0_24px_-6px_rgba(204,255,0,0.55)] hover:bg-[#d8ff33]'
                    : 'border border-white/15 bg-white/[0.04] text-[#F4F4F5] hover:border-white/30 hover:bg-white/[0.08]'
                }`}
              >
                <span>{tier.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
