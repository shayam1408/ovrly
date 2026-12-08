import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ToastViewport } from './components/ui/Toast'
import { LandingPage } from './pages/LandingPage'

const RoadmapModal = lazy(() =>
  import('./components/studio/RoadmapModal').then((m) => ({
    default: m.RoadmapModal,
  })),
)

const StudioLayout = lazy(() =>
  import('./layouts/StudioLayout').then((m) => ({ default: m.StudioLayout })),
)
const StudioOverviewPage = lazy(() =>
  import('./pages/StudioOverviewPage').then((m) => ({
    default: m.StudioOverviewPage,
  })),
)
const OverlayStudioPage = lazy(() =>
  import('./pages/OverlayStudioPage').then((m) => ({
    default: m.OverlayStudioPage,
  })),
)
const TipAlertsPage = lazy(() =>
  import('./pages/TipAlertsPage').then((m) => ({
    default: m.TipAlertsPage,
  })),
)
const SoundboxPage = lazy(() =>
  import('./pages/SoundboxPage').then((m) => ({
    default: m.SoundboxPage,
  })),
)
const MultiChatPage = lazy(() =>
  import('./pages/MultiChatPage').then((m) => ({
    default: m.MultiChatPage,
  })),
)
const MultistreamPage = lazy(() =>
  import('./pages/MultistreamPage').then((m) => ({
    default: m.MultistreamPage,
  })),
)
const ToolsPage = lazy(() =>
  import('./pages/ToolsPage').then((m) => ({
    default: m.ToolsPage,
  })),
)
const OverlayCanvasPage = lazy(() =>
  import('./pages/OverlayCanvasPage').then((m) => ({
    default: m.OverlayCanvasPage,
  })),
)

function RouteFallback() {
  return (
    <div className="bg-obsidian-grid flex min-h-screen items-center justify-center text-[#8E8E98]">
      <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#0C0C10] px-4 py-2.5 font-mono text-xs">
        <span className="h-2 w-2 animate-pulse rounded-full bg-[#CCFF00]" />
        <span>Loading ovrly workspace…</span>
      </div>
    </div>
  )
}

export function App() {
  return (
    <>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />

          <Route path="/studio" element={<StudioLayout />}>
            <Route index element={<StudioOverviewPage />} />
            <Route path="overlays" element={<OverlayStudioPage />} />
            <Route path="alerts" element={<TipAlertsPage />} />
            <Route path="soundbox" element={<SoundboxPage />} />
            <Route path="chat" element={<MultiChatPage />} />
            <Route path="multistream" element={<MultistreamPage />} />
            <Route path="tools" element={<ToolsPage />} />
            <Route path="*" element={<Navigate to="/studio" replace />} />
          </Route>

          <Route path="/overlay" element={<OverlayCanvasPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        <RoadmapModal />
      </Suspense>

      <ToastViewport />
    </>
  )
}

export default App
