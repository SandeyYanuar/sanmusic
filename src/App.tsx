import { Navigate, Outlet, Route, Routes } from 'react-router'
import { AuthProvider } from './auth/AuthProvider'
import { RequireAuth } from './auth/RequireAuth'
import { AppShell } from './layout/AppShell'
import { KoleksiPage } from './pages/KoleksiPage'
import { LoginPage } from './pages/LoginPage'
import { NowPlayingPage } from './pages/NowPlayingPage'
import { UnggahPage } from './pages/UnggahPage'
import { WatchPage } from './pages/WatchPage'
import { PlayerProvider } from './player/PlayerProvider'
import { UploadProvider } from './upload/UploadProvider'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/masuk" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route
            element={
              <UploadProvider>
                <PlayerProvider>
                  <Outlet />
                </PlayerProvider>
              </UploadProvider>
            }
          >
            <Route element={<AppShell />}>
              <Route index element={<KoleksiPage />} />
              <Route path="unggah" element={<UnggahPage />} />
              <Route path="tonton/:id" element={<WatchPage />} />
            </Route>
            {/* Layar penuh, tanpa bilah atas, menu, dan bilah pemutar. */}
            <Route path="putar" element={<NowPlayingPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}
