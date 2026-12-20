import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { UserResponse } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { BrandLogo, LogoutIcon } from '../components/Icons'

// Temporary home page for step C1: proves that the token works (calls GET /api/users/me).
// It will be replaced by the dashboard in step C4.
export default function HomePage() {
  const { logout } = useAuth()
  const [me, setMe] = useState<UserResponse | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api<UserResponse>('/api/users/me')
      .then(setMe)
      .catch((err: Error) => setError(err.message))
  }, [])

  return (
    <main className="main" style={{ maxWidth: 640, margin: '48px auto' }}>
      <div className="card card-pad">
        <div className="brand-mark" style={{ marginBottom: 16 }}>
          <BrandLogo />
          <span>Trạm Vườn</span>
        </div>
        {error && <p className="form-error">{error}</p>}
        {!me && !error && <p>Đang tải...</p>}
        {me && (
          <>
            <h1 className="page-title">Xin chào, {me.gardenName}!</h1>
            <p style={{ margin: '8px 0 20px', color: 'var(--text-secondary)' }}>
              Đăng nhập bằng <b>{me.email}</b> · tài khoản #{me.id}
            </p>
          </>
        )}
        <button type="button" className="btn btn-secondary" onClick={logout}>
          <LogoutIcon /> Đăng xuất
        </button>
      </div>
    </main>
  )
}
