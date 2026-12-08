import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { CORE_MODULES } from '../data/modules'
import { useStudio } from '../context/useStudio'
import { ComingSoonPanel } from '../components/studio/ComingSoonPanel'
import { PanicBanner } from '../components/studio/PanicBanner'
import { StudioHeader } from '../components/studio/StudioHeader'
import { StudioSidebar } from '../components/studio/StudioSidebar'

export function StudioLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const location = useLocation()
  const { logClipTimestamp } = useStudio()

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.repeat &&
        (event.key.toLowerCase() === 'c' || event.code === 'KeyC')
      ) {
        event.preventDefault()
        logClipTimestamp('Clutch')
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [logClipTimestamp])

  const activeModule = CORE_MODULES.find((mod) => location.pathname === mod.path)
  const moduleTitle = activeModule ? activeModule.title : 'Studio Overview'
  const moduleSubtitle = activeModule
    ? activeModule.tagline
    : 'Unified command center for overlays, UPI alerts, soundbox & chat'

  return (
    <div className="bg-obsidian-grid flex min-h-screen w-full text-[#F4F4F5]">
      <StudioSidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <StudioHeader
          moduleTitle={moduleTitle}
          moduleSubtitle={moduleSubtitle}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <PanicBanner />

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>

      <ComingSoonPanel />
    </div>
  )
}
