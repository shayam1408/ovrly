import { Link } from 'react-router-dom'
import { useStudio } from '../../context/useStudio'
import { Logo } from '../brand/Logo'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  const { setRoadmapOpen } = useStudio()
  return (
    <footer className="border-t border-white/[0.07] bg-[#050507] py-10">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex flex-col gap-1.5">
          <Logo to="/" size="sm" />
          <p className="text-xs text-[#8E8E98]">
            Browser-based Streamer OS &amp; Creator Toolkit.
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#8E8E98]">
          <a href="#features" className="transition-colors hover:text-[#F4F4F5]">
            Features
          </a>
          <a href="#how-it-works" className="transition-colors hover:text-[#F4F4F5]">
            How It Works
          </a>
          <a href="#ecosystem" className="transition-colors hover:text-[#F4F4F5]">
            Ecosystem
          </a>
          <a href="#pricing" className="transition-colors hover:text-[#F4F4F5]">
            Pricing
          </a>
          <button
            type="button"
            onClick={() => setRoadmapOpen(true)}
            className="cursor-pointer transition-colors hover:text-[#F4F4F5]"
          >
            Roadmap
          </button>
          <Link to="/studio" className="text-[#CCFF00] transition-colors hover:underline">
            Open Studio
          </Link>
          <Link to="/overlay" className="transition-colors hover:text-[#F4F4F5]">
            OBS Canvas
          </Link>
        </nav>

        <p className="font-mono text-[11px] text-[#8E8E98]">
          © {CURRENT_YEAR} ovrly. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
