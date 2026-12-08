import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowUpRight,
  Bookmark,
  IndianRupee,
  Layers,
  MessageSquare,
  Radio,
  ShieldAlert,
  Volume2,
} from 'lucide-react'

const SCENE_CHIPS = ['Starting Soon', 'BRB', 'Goal Bars', 'Hype Meter'] as const
const SOUNDBOX_PADS = [
  { key: '1', label: 'Vine Boom' },
  { key: '2', label: 'Bruh' },
  { key: '3', label: 'Airhorn' },
  { key: '4', label: 'GG Clap' },
]

export function BentoGrid() {
  const [activeScene, setActiveScene] = useState<(typeof SCENE_CHIPS)[number]>('Goal Bars')
  const [activePad, setActivePad] = useState<string>('1')

  return (
    <section id="features" className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#CCFF00]">
              The Streamer OS
            </span>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F4F4F5] sm:text-4xl">
              Six modular engines. Zero tab chaos.
            </h2>
          </div>
          <Link
            to="/studio"
            className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#CCFF00] transition-colors hover:text-[#F4F4F5]"
          >
            <span>Explore all modules in Studio</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
          {/* Card 1: UPI Tip & TTS Alert Engine */}
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
            className="obsidian-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-7"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#CCFF00]/30 bg-[#CCFF00]/10 text-[#CCFF00]">
                  <IndianRupee className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-[#CCFF00]/30 bg-[#CCFF00]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#CCFF00]">
                  0% Platform Cut
                </span>
              </div>

              <h3 className="mt-5 font-display text-xl font-semibold text-[#F4F4F5]">
                UPI Tip &amp; TTS Alert Engine
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#8E8E98]">
                No 30% YouTube SuperChat cut. Accept instant UPI tips straight to your
                account with live on-screen alerts, multi-voice TTS, and Screen Chaos FX.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-2.5 rounded-xl border border-white/[0.06] bg-[#050507] p-3.5 sm:grid-cols-2">
              <div className="rounded-lg border border-white/[0.06] bg-[#0C0C10] p-3">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                  Legacy SuperChat
                </span>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="font-mono text-sm text-[#8E8E98] line-through">
                    ₹500 Tip
                  </span>
                  <span className="font-mono text-sm font-semibold text-[#FF3B30]">
                    ₹350 payout (-30%)
                  </span>
                </div>
              </div>
              <div className="rounded-lg border border-[#CCFF00]/30 bg-[#CCFF00]/[0.06] p-3">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#CCFF00]">
                  ovrly UPI Direct
                </span>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="font-mono text-sm text-[#F4F4F5]">₹500 Tip</span>
                  <span className="font-mono text-sm font-bold text-[#CCFF00]">
                    ₹500 payout (0%)
                  </span>
                </div>
              </div>
            </div>
          </motion.article>

          {/* Card 2: Meme & Soundbox Deck */}
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="obsidian-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#F4F4F5]">
                  <Volume2 className="h-5 w-5 text-[#CCFF00]" />
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-[#8E8E98]">
                  HOTKEY DECK
                </span>
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-[#F4F4F5]">
                Meme &amp; Soundbox Deck
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8E8E98]">
                Play audio and transparent video memes live with instant keyboard hotkeys
                or your own custom uploads.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2">
              {SOUNDBOX_PADS.map((pad) => {
                const isSelected = activePad === pad.key
                return (
                  <button
                    key={pad.key}
                    type="button"
                    onClick={() => setActivePad(pad.key)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-all ${
                      isSelected
                        ? 'border-[#CCFF00]/50 bg-[#CCFF00]/10 text-[#F4F4F5]'
                        : 'border-white/[0.07] bg-[#050507] text-[#8E8E98] hover:border-white/20 hover:text-[#F4F4F5]'
                    }`}
                  >
                    <span className="truncate text-xs font-medium">{pad.label}</span>
                    <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-[#CCFF00]">
                      {pad.key}
                    </kbd>
                  </button>
                )
              })}
            </div>
          </motion.article>

          {/* Card 3: OBS Overlay Studio */}
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="obsidian-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#F4F4F5]">
                  <Layers className="h-5 w-5 text-[#CCFF00]" />
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-[#8E8E98]">
                  1080p60 CANVAS
                </span>
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-[#F4F4F5]">
                OBS Overlay Studio
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8E8E98]">
                Switch Starting Soon, BRB, live Goal Bars, and Hype Meter widgets in
                real time inside one clean browser source.
              </p>
            </div>

            <div className="mt-6 rounded-xl border border-white/[0.06] bg-[#050507] p-3">
              <div className="flex flex-wrap gap-1.5">
                {SCENE_CHIPS.map((scene) => (
                  <button
                    key={scene}
                    type="button"
                    onClick={() => setActiveScene(scene)}
                    className={`rounded-lg px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                      activeScene === scene
                        ? 'bg-[#CCFF00] font-semibold text-[#050507]'
                        : 'border border-white/10 bg-[#0C0C10] text-[#8E8E98] hover:text-[#F4F4F5]'
                    }`}
                  >
                    {scene}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5 font-mono text-[11px]">
                <span className="text-[#8E8E98]">Active preset</span>
                <span className="text-[#CCFF00]">{activeScene}</span>
              </div>
            </div>
          </motion.article>

          {/* Card 4: Unified Multi-Chat + Pin to Screen */}
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="obsidian-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-7"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#F4F4F5]">
                  <MessageSquare className="h-5 w-5 text-[#CCFF00]" />
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-[#8E8E98]">
                  YT • TWITCH • KICK
                </span>
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-[#F4F4F5]">
                Unified Multi-Chat + Pin to Screen
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#8E8E98]">
                Read YouTube, Twitch, and Kick chat in one place and click any viewer
                comment to pin it straight onto your live stream overlay.
              </p>
            </div>

            <div className="mt-6 space-y-2 rounded-xl border border-white/[0.06] bg-[#050507] p-3">
              <div className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.05] bg-[#0C0C10] px-3 py-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="rounded bg-[#FF3B30]/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#FF3B30]">
                    YT
                  </span>
                  <span className="font-semibold text-[#F4F4F5]">Rohan_FPS:</span>
                  <span className="truncate text-[#8E8E98]">
                    Sensitivity settings pls!!
                  </span>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-[#8E8E98]">19:02</span>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-lg border border-[#CCFF00]/40 bg-[#CCFF00]/[0.06] px-3 py-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="rounded bg-[#8B5CF6]/25 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#8B5CF6]">
                    TW
                  </span>
                  <span className="font-semibold text-[#F4F4F5]">KairaGG:</span>
                  <span className="truncate text-[#F4F4F5]">
                    That clutch deserved a trophy 🏆
                  </span>
                </div>
                <span className="shrink-0 rounded bg-[#CCFF00] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#050507]">
                  Pinned
                </span>
              </div>
            </div>
          </motion.article>

          {/* Card 5: Multistream Command Hub & OBS Wizard */}
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: 0.12 }}
            className="obsidian-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-6"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 text-[#8B5CF6]">
                  <Radio className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#8B5CF6]">
                  BITRATE WIZARD
                </span>
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-[#F4F4F5]">
                Multistream Command Hub &amp; OBS Wizard
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8E8E98]">
                Stream everywhere simultaneously with lag-free bitrate recommendations
                tuned for your exact upload bandwidth and GPU encoder.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#050507] px-3.5 py-3 font-mono text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#CCFF00]" />
                <span className="text-[#F4F4F5]">NVENC • 1080p60</span>
              </div>
              <span className="text-[#CCFF00]">6,000 kbps optimal</span>
            </div>
          </motion.article>

          {/* Card 6: Privacy Panic Button & "Clip That!" */}
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: 0.14 }}
            className="obsidian-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-6"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#FF3B30]/35 bg-[#FF3B30]/10 text-[#FF3B30]">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-[#FF3B30]/35 bg-[#FF3B30]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#FF3B30]">
                  1-TAP SAFE MODE
                </span>
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-[#F4F4F5]">
                Privacy Panic Button &amp; &ldquo;Clip That!&rdquo;
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8E8E98]">
                Instantly mask accidental desktop leaks across OBS with 1 tap, and log
                exact VOD timestamps for effortless post-stream highlights.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#050507] px-3.5 py-3 font-mono text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#FF3B30]">
                <ShieldAlert className="h-3.5 w-3.5" />
                PANIC [F9]
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#F4F4F5]">
                <Bookmark className="h-3.5 w-3.5 text-[#CCFF00]" />
                01:42:18 — Ace Clutch
              </span>
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  )
}
