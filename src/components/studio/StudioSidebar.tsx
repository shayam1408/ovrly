import { NavLink } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  IndianRupee,
  Layers,
  LayoutDashboard,
  Lock,
  Map,
  MessageSquare,
  MonitorPlay,
  Radio,
  Volume2,
  Wrench,
  X,
} from 'lucide-react'
import {
  CORE_MODULES,
  EXPANSION_SUITES,
  type CoreModuleId,
  type ExpansionSuiteId,
} from '../../data/modules'
import { ROADMAP_ITEMS } from '../../data/roadmap'
import { useStudio } from '../../context/useStudio'
import { Logo } from '../brand/Logo'

const CORE_ICONS: Record<CoreModuleId, typeof Layers> = {
  overlays: Layers,
  alerts: IndianRupee,
  soundbox: Volume2,
  chat: MessageSquare,
  multistream: Radio,
  tools: Wrench,
}

const EXPANSION_ICONS: Record<ExpansionSuiteId, typeof MonitorPlay> = {
  youtube: MonitorPlay,
  reels: Clapperboard,
  'brand-hub': Briefcase,
}

interface StudioSidebarProps {
  mobileOpen: boolean
  onCloseMobile: () => void
}

function SidebarContent({
  collapsed,
  onToggleCollapse,
  onNavigate,
  isMobileDrawer = false,
}: {
  collapsed: boolean
  onToggleCollapse?: () => void
  onNavigate?: () => void
  isMobileDrawer?: boolean
}) {
  const { setActiveExpansionPreview, setRoadmapOpen, isLive } = useStudio()

  return (
    <div className="flex h-full flex-col bg-[#08080C] text-[#F4F4F5]">
      {/* Brand Header */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-white/[0.08] px-4 ${
          collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        {!collapsed ? (
          <Logo to="/" size="md" showTag onClick={onNavigate} />
        ) : (
          <NavLink
            to="/"
            onClick={onNavigate}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#0C0C10] font-display text-lg font-bold text-[#F4F4F5] transition-colors hover:border-[#CCFF00]/50"
            title="Back to ovrly Home"
          >
            o<span className="ml-0.5 h-1.5 w-1.5 rounded-full bg-[#CCFF00]" />
          </NavLink>
        )}

        {isMobileDrawer ? (
          <button
            type="button"
            onClick={onNavigate}
            className="rounded-lg border border-white/10 p-1.5 text-[#8E8E98] hover:bg-white/5 hover:text-[#F4F4F5]"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className={`hidden h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-[#0C0C10] text-[#8E8E98] transition-colors hover:border-white/20 hover:text-[#F4F4F5] lg:inline-flex ${
                collapsed ? 'mt-0 hidden' : ''
              }`}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          )
        )}
      </div>

      {/* Expand button when collapsed on desktop */}
      {collapsed && !isMobileDrawer && onToggleCollapse && (
        <div className="flex justify-center border-b border-white/[0.06] py-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-[#0C0C10] text-[#8E8E98] transition-colors hover:border-[#CCFF00]/40 hover:text-[#F4F4F5]"
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        {/* STREAMER OS */}
        <div>
          {!collapsed && (
            <p className="mb-2 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8E8E98]">
              Streamer OS
            </p>
          )}
          <nav className="space-y-1" aria-label="Streamer OS navigation">
            <NavLink
              to="/studio"
              end
              onClick={onNavigate}
              title="Overview"
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  collapsed ? 'justify-center px-0' : ''
                } ${
                  isActive
                    ? 'border border-[#CCFF00]/30 bg-[#CCFF00]/10 text-[#CCFF00] shadow-[inset_0_0_20px_rgba(204,255,0,0.05)]'
                    : 'border border-transparent text-[#8E8E98] hover:bg-white/[0.04] hover:text-[#F4F4F5]'
                }`
              }
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">Overview</span>}
            </NavLink>

            {CORE_MODULES.map((mod) => {
              const Icon = CORE_ICONS[mod.id]
              return (
                <NavLink
                  key={mod.id}
                  to={mod.path}
                  onClick={onNavigate}
                  title={mod.navLabel}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                      collapsed ? 'justify-center px-0' : ''
                    } ${
                      isActive
                        ? 'border border-[#CCFF00]/30 bg-[#CCFF00]/10 text-[#CCFF00] shadow-[inset_0_0_20px_rgba(204,255,0,0.05)]'
                        : 'border border-transparent text-[#8E8E98] hover:bg-white/[0.04] hover:text-[#F4F4F5]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{mod.navLabel}</span>}
                </NavLink>
              )
            })}
          </nav>
        </div>

        {/* EXPANSION (COMING SOON) */}
        <div className="mt-7 border-t border-white/[0.07] pt-5">
          {!collapsed && (
            <p className="mb-2 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8E8E98]/80">
              Expansion (Coming Soon)
            </p>
          )}
          <div className="space-y-1">
            {EXPANSION_SUITES.map((suite) => {
              const Icon = EXPANSION_ICONS[suite.id]
              return (
                <button
                  key={suite.id}
                  type="button"
                  title={`${suite.navLabel} (Coming Soon)`}
                  onClick={() => {
                    setActiveExpansionPreview(suite.id)
                    onNavigate?.()
                  }}
                  className={`group flex w-full items-center rounded-xl border border-transparent px-3 py-2 text-left text-sm text-[#8E8E98]/70 transition-all hover:border-white/[0.08] hover:bg-white/[0.03] hover:text-[#F4F4F5] ${
                    collapsed ? 'justify-center px-0' : 'justify-between gap-2'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0 text-[#8B5CF6]/70 group-hover:text-[#8B5CF6]" />
                    {!collapsed && (
                      <span className="truncate font-medium">{suite.navLabel}</span>
                    )}
                  </span>
                  {!collapsed && (
                    <Lock className="h-3 w-3 shrink-0 text-[#8E8E98]/60 group-hover:text-[#8B5CF6]" />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Sidebar Bottom Roadmap Trigger & Status Strip */}
      <div className="space-y-2.5 border-t border-white/[0.08] p-3">
        {collapsed ? (
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setRoadmapOpen(true)
                onNavigate?.()
              }}
              title={`Roadmap (${ROADMAP_ITEMS.length} Drops)`}
              aria-label="Open Public Roadmap"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 text-[#8B5CF6] transition-colors hover:border-[#CCFF00]/50 hover:bg-[#CCFF00]/10 hover:text-[#CCFF00]"
            >
              <Map className="h-4 w-4" />
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#CCFF00] shadow-[0_0_6px_#CCFF00]" />
            </button>

            <div
              className="flex justify-center"
              title={isLive ? 'Stream is LIVE' : 'Stream is OFFLINE'}
            >
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  isLive
                    ? 'animate-pulse bg-[#FF3B30] shadow-[0_0_10px_#FF3B30]'
                    : 'bg-white/25'
                }`}
              />
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => {
                setRoadmapOpen(true)
                onNavigate?.()
              }}
              className="group flex w-full items-center justify-between gap-2 rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/[0.08] px-3 py-2 text-left text-sm font-medium text-[#F4F4F5] transition-all hover:border-[#CCFF00]/45 hover:bg-[#8B5CF6]/15"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Map className="h-4 w-4 shrink-0 text-[#8B5CF6] transition-colors group-hover:text-[#CCFF00]" />
                <span className="truncate">Roadmap</span>
              </span>
              <span className="shrink-0 rounded-full border border-[#CCFF00]/35 bg-[#CCFF00]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#CCFF00]">
                {ROADMAP_ITEMS.length} Drops
              </span>
            </button>

            <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#0C0C10] px-3 py-2.5">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#8E8E98]">
                  Studio Bus
                </p>
                <p className="truncate text-xs font-medium text-[#F4F4F5]">
                  BroadcastChannel Sync
                </p>
              </div>
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#CCFF00] shadow-[0_0_8px_#CCFF00]" />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export function StudioSidebar({ mobileOpen, onCloseMobile }: StudioSidebarProps) {
  const { isSidebarCollapsed, setSidebarCollapsed } = useStudio()

  return (
    <>
      {/* Desktop Persistent Collapsible Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-white/[0.08] transition-[width] duration-200 lg:block ${
          isSidebarCollapsed ? 'w-[74px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent
            collapsed={isSidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed(!isSidebarCollapsed)}
          />
        </div>
      </aside>

      {/* Mobile Responsive Slide-over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[65] lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 left-0 z-10 w-72 max-w-[85vw] border-r border-white/[0.1]"
            >
              <SidebarContent
                collapsed={false}
                isMobileDrawer
                onNavigate={onCloseMobile}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
