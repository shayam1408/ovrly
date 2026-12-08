import { motion } from 'framer-motion'

export function HeroOrb() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-6 flex justify-center overflow-hidden sm:top-2"
    >
      <div className="relative flex h-[340px] w-[340px] items-center justify-center sm:h-[460px] sm:w-[460px] lg:h-[540px] lg:w-[540px]">
        {/* Outer atmospheric monochrome + faint lime mist */}
        <motion.div
          animate={{ scale: [1, 1.07, 1], opacity: [0.45, 0.72, 0.45] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(255,255,255,0.14) 0%, rgba(204,255,0,0.06) 36%, rgba(139,92,246,0.05) 56%, transparent 74%)',
          }}
        />

        {/* Rotating monochrome fluid shell */}
        <div
          className="animate-orb-slow absolute inset-8 rounded-full opacity-80 blur-[1px] sm:inset-10"
          style={{
            background:
              'conic-gradient(from 110deg at 50% 50%, rgba(255,255,255,0.22) 0deg, rgba(255,255,255,0.02) 95deg, rgba(204,255,0,0.14) 170deg, rgba(255,255,255,0.03) 260deg, rgba(255,255,255,0.22) 360deg)',
            maskImage: 'radial-gradient(circle, transparent 42%, black 70%, transparent 76%)',
            WebkitMaskImage:
              'radial-gradient(circle, transparent 42%, black 70%, transparent 76%)',
          }}
        />

        {/* Core obsidian sphere with subtle specular rim */}
        <div
          className="relative h-[68%] w-[68%] rounded-full border border-white/[0.09] shadow-[inset_0_20px_60px_rgba(255,255,255,0.08),inset_0_-35px_70px_rgba(0,0,0,0.95),0_0_90px_rgba(0,0,0,0.9)]"
          style={{
            background:
              'radial-gradient(circle at 34% 26%, rgba(255,255,255,0.13) 0%, rgba(24,24,30,0.92) 38%, rgba(5,5,7,0.98) 78%)',
          }}
        >
          {/* Orbiting precision hairline ring */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
            className="absolute -inset-6 rounded-full border border-dashed border-white/[0.09]"
          >
            <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#CCFF00] shadow-[0_0_12px_#CCFF00]" />
          </motion.div>

          {/* Secondary subtle tilted ring */}
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 38, repeat: Infinity, ease: 'linear' }}
            className="absolute -inset-12 rounded-full border border-white/[0.04]"
          />
        </div>
      </div>
    </div>
  )
}
