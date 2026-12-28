import { useState, useEffect, useRef } from 'react'
import { BrowserRouter, Routes, Route, Link, Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { AuthProvider } from './auth/AuthContext'
import { useAuth } from './auth/useAuth'
import { useTheme } from './theme'
import { useData, useEvents, type Device } from './api/garden'
import { sections, sectionKeys, type Workspace } from './api/workspace'
import { Icon } from './components/Ui'
import HomePage from './pages/HomePage'
import ResultPage from './pages/ResultPage'
import { Analyze, History } from './pages/GardenPages'
import Settings from './pages/Settings'
import LoginPage from './pages/LoginPage'

function Shell() {
  const { session, logout } = useAuth()
  const theme = useTheme()
  const { pathname, search } = useLocation()
  const [mobile, expand] = useState(false)
  const [settings, show] = useState(false)
  const [choice, choose] = useState(0)
  const [revision, update] = useState(0)
  const header = useRef<HTMLElement>(null)
  const live = useEvents()
  const devices = useData<Device[]>('/api/devices', revision)
  const device = devices.data?.find((d) => d.id === choice) ?? devices.data?.[0]
  const status = useData<{ online: boolean | null }>(
    device ? '/api/devices/' + device.id + '/status' : '',
    live.status + revision,
  )
  const online = status.data?.online
  const context: Workspace = {
    ...theme,
    live,
    devices: devices.data ?? [],
    device,
    choose,
    refresh: () => update((r) => r + 1),
    online,
    deviceError: devices.error || status.error,
  }
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname, search])
  useEffect(() => {
    function close(e: Event) {
      if (
        e instanceof KeyboardEvent ? e.key === 'Escape' : !header.current?.contains(e.target as Node)
      ) {
        expand(false)
        show(false)
      }
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [])
  const initials = session!.gardenName
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((s) => s[0])
    .join('')
    .toUpperCase()
  return (
    <>
      <header
        ref={header}
        className="top"
        onClick={(e) => {
          if ((e.target as Element).closest('a')) {
            show(false)
            expand(false)
          }
        }}
      >
        <div className="wrap bar">
          <Link to="/" className="brand">
            <Icon name="logo" />
            Trạm Vườn
          </Link>
          <nav className={mobile ? 'open' : ''}>
            <NavLink to="/" end>
              Tổng quan
            </NavLink>
            <NavLink to="/analyze">Phân tích ảnh</NavLink>
            <NavLink
              to="/history"
              className={(s) => (s.isActive || pathname.startsWith('/analyses/') ? 'active' : '')}
            >
              Lịch sử
            </NavLink>
            <div className="settings-menu">
              <button
                className={settings || pathname.startsWith('/settings') ? 'active' : ''}
                aria-expanded={settings}
                onClick={() => show(!settings)}
              >
                Cài đặt <Icon name={settings ? 'up' : 'down'} />
              </button>
              {settings && (
                <div className="dropdown">
                  {sectionKeys.map((k) => (
                    <NavLink key={k} to={'/settings/' + k}>
                      <Icon name={k} />
                      {sections[k]}
                    </NavLink>
                  ))}
                  <button onClick={logout}>
                    <Icon name="logout" />
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          </nav>
          <div className="actions">
            <span className="garden">
              <i
                className={online && !live.offline ? 'online' : ''}
                title={
                  online == null || live.offline
                    ? 'Chưa rõ trạng thái'
                    : online
                      ? 'Trực tuyến'
                      : 'Ngoại tuyến'
                }
              />
              {session!.gardenName}
            </span>
            <Link className="avatar" to="/settings/account" aria-label="Tài khoản">
              {initials}
            </Link>
            <button
              className="hamburger"
              aria-label="Menu"
              aria-expanded={mobile}
              onClick={() => {
                expand(!mobile)
                show(false)
              }}
            >
              ☰
            </button>
          </div>
        </div>
      </header>
      {live.offline && (
        <div className="reconnect" role="status">
          Đang kết nối lại dữ liệu trực tiếp…
        </div>
      )}
      <Outlet context={context} />
    </>
  )
}
function Protected() {
  const { session } = useAuth()
  return session ? <Shell /> : <Navigate to="/login" replace />
}
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<Protected />}>
            <Route index element={<HomePage />} />
            <Route path="analyze" element={<Analyze />} />
            <Route path="history" element={<History />} />
            <Route path="analyses/:id" element={<ResultPage />} />
            <Route path="settings" element={<Navigate to="/settings/appearance" replace />} />
            <Route path="settings/:section" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
