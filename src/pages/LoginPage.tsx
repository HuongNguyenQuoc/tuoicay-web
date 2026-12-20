import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { BrandLogo, EyeIcon, MoonIcon, SunIcon } from '../components/Icons'
import { useTheme } from '../theme'

type Tab = 'login' | 'register'

// Same layout and CSS classes as prototype renderLoginScreen() / renderAuthPanel().
export default function LoginPage() {
  const { session, login, register } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()

  const [tab, setTab] = useState<Tab>('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPass, setShowPass] = useState(false)

  if (session) return <Navigate to="/" replace />

  function switchTab(next: Tab) {
    setTab(next)
    setError('')
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const email = String(f.get('email'))
    const password = String(f.get('password'))
    setError('')

    if (tab === 'register' && password !== f.get('password2')) {
      setError('Hai mật khẩu không giống nhau.')
      return
    }
    setLoading(true)
    try {
      if (tab === 'login') await login(email, password, f.get('remember') === 'on')
      else await register(String(f.get('gardenName')), email, password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra.')
    } finally {
      setLoading(false)
    }
  }

  const isReg = tab === 'register'
  const passType = showPass ? 'text' : 'password'

  return (
    <div className="screen-login">
      <div className="login-bg">
        <img src="/leaves/garden_hero.jpg" alt="Nhà kính trồng cà chua" />
      </div>
      <div className="login-bg-scrim" />

      <button type="button" className="login-theme-btn" onClick={toggle} aria-label="Chuyển giao diện sáng tối">
        {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        <span>{theme === 'dark' ? 'Sáng' : 'Tối'}</span>
      </button>

      <div className="login-center">
        <div className="login-card">
          <div className="login-card-brand">
            <div className="brand-mark">
              <BrandLogo />
              <span>Trạm Vườn</span>
            </div>
          </div>

          <div className={`auth-tabs ${isReg ? 'mode-register' : ''}`}>
            <span className="auth-tab-indicator" />
            <button type="button" className={!isReg ? 'active' : ''} onClick={() => switchTab('login')}>
              Đăng nhập
            </button>
            <button type="button" className={isReg ? 'active' : ''} onClick={() => switchTab('register')}>
              Đăng ký
            </button>
          </div>

          <div className="auth-panel-host">
            {/* key={tab}: React makes a new form when the tab changes, so the fields are emptied */}
            <div className="auth-panel-anim" key={tab}>
              <h2>{isReg ? 'Tạo tài khoản mới' : 'Đăng nhập tài khoản'}</h2>
              <form onSubmit={onSubmit}>
                {isReg && (
                  <div className="field">
                    <label htmlFor="gardenName">Tên vườn</label>
                    <input id="gardenName" name="gardenName" className="input" placeholder="Ví dụ: Vườn sân thượng" maxLength={100} required />
                  </div>
                )}
                <div className="field">
                  <label htmlFor="email">Email</label>
                  <input id="email" name="email" className="input" type="email" placeholder="ten@domain.vn" autoComplete="email" required />
                </div>
                <div className="field">
                  <label htmlFor="password">Mật khẩu</label>
                  <div className="input-wrap">
                    <input
                      id="password"
                      name="password"
                      className="input"
                      type={passType}
                      placeholder={isReg ? 'Tối thiểu 8 ký tự' : ''}
                      minLength={isReg ? 8 : undefined}
                      maxLength={72}
                      autoComplete={isReg ? 'new-password' : 'current-password'}
                      required
                    />
                    <button type="button" className="input-icon-btn" aria-label="Hiện mật khẩu" onClick={() => setShowPass(!showPass)}>
                      <EyeIcon />
                    </button>
                  </div>
                </div>
                {isReg ? (
                  <div className="field" style={{ marginBottom: 18 }}>
                    <label htmlFor="password2">Nhập lại mật khẩu</label>
                    <input id="password2" name="password2" className="input" type={passType} placeholder="Nhập lại mật khẩu" minLength={8} autoComplete="new-password" required />
                  </div>
                ) : (
                  <label className="checkbox-row">
                    <input type="checkbox" name="remember" defaultChecked />
                    <span>Ghi nhớ đăng nhập</span>
                  </label>
                )}

                {error && <p className="form-error" role="alert">{error}</p>}

                <button type="submit" className="btn btn-primary btn-lg btn-block btn-auth-submit" disabled={loading}>
                  {loading ? (
                    <>
                      <span className="btn-spinner" />
                      <span>{isReg ? 'Đang tạo tài khoản...' : 'Đang đăng nhập...'}</span>
                    </>
                  ) : isReg ? 'Tạo tài khoản' : 'Đăng nhập'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
