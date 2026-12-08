import { Link } from 'react-router-dom'

interface LogoProps {
  to?: string
  size?: 'sm' | 'md' | 'lg'
  showTag?: boolean
  onClick?: () => void
}

export function Logo({ to = '/', size = 'md', showTag = false, onClick }: LogoProps) {
  const textSize =
    size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-3xl' : 'text-2xl'
  const dotSize =
    size === 'sm' ? 'h-1.5 w-1.5' : size === 'lg' ? 'h-2.5 w-2.5' : 'h-2 w-2'

  return (
    <Link
      to={to}
      onClick={onClick}
      className="group inline-flex items-baseline gap-1.5 focus:outline-none"
      aria-label="ovrly home"
    >
      <span
        className={`font-display font-bold tracking-[-0.04em] text-[#F4F4F5] ${textSize}`}
      >
        ovrly
      </span>
      <span
        className={`inline-block rounded-full bg-[#CCFF00] ${dotSize} shadow-[0_0_12px_#CCFF00] transition-transform duration-300 group-hover:scale-125`}
      />
      {showTag && (
        <span className="ml-1.5 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#8E8E98]">
          OS
        </span>
      )}
    </Link>
  )
}
