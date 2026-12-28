import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { Icon, Unsupported } from '../components/Ui'

type Tab = 'login' | 'register'

export default function LoginPage() {
  const { session, login, register } = useAuth()
  const navigate = useNavigate()

  const [tab, setTab] = useState<Tab>('login')
  const [formTab, setFormTab] = useState<Tab>('login')
  const panel = useRef<HTMLDivElement>(null)
  const switching = tab !== formTab
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPass, setShowPass] = useState(false)

  // Wait for the outgoing fields to fade, even when a transition reverses mid-flight.
  // With reduced motion there are no animations to wait for.
  useEffect(() => {
    if (!switching || !panel.current) return
    let cancelled = false
    const fades = panel.current
      .getAnimations()
      .filter(
        (animation) => animation instanceof CSSTransition && animation.transitionProperty === 'opacity',
      )
    Promise.allSettled(fades.map((fade) => fade.finished)).then(() => {
      if (!cancelled) setFormTab(tab)
    })
    return () => {
      cancelled = true
    }
  }, [tab, switching])

  // Keep the tabs centered as the form grows, including validation messages.
  useLayoutEffect(() => {
    const host = panel.current
    const content = host?.firstElementChild
    if (!host || !content) return
    const observer = new ResizeObserver(([entry]) => {
      host.style.height = entry.contentRect.height + 'px'
    })
    observer.observe(content)
    return () => observer.disconnect()
  }, [formTab])

  if (session) return <Navigate to="/" replace />

  function switchTab(next: Tab) {
    if (loading || next === tab) return
    setTab(next)
    setError('')
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (switching || loading) return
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

  const isReg = formTab === 'register'
  const registering = tab === 'register'
  const passType = showPass ? 'text' : 'password'

  return (
    <div className={registering ? 'screen-login register' : 'screen-login'}>
      <section className="welcome">
        <div className="brand">
          <Icon name="whiteLogo" />
          Trạm Vườn
        </div>
        <h1>
          Nhìn lá, biết bệnh.
          <br />
          Tưới đúng lúc.
        </h1>
        <p>Theo dõi vườn cà chua, khoai tây và ớt chuông ngay trên máy tính.</p>
      </section>
      <div className="login-center">
        <div className="login-card">
          <div className={`auth-tabs ${registering ? 'mode-register' : ''}`}>
            <span className="auth-tab-indicator" />
            <button
              type="button"
              disabled={loading}
              aria-pressed={!registering}
              className={!registering ? 'active' : ''}
              onClick={() => switchTab('login')}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              disabled={loading}
              aria-pressed={registering}
              className={registering ? 'active' : ''}
              onClick={() => switchTab('register')}
            >
              Đăng ký
            </button>
          </div>

          <div ref={panel} className="auth-panel-host" inert={switching}>
            <div className="auth-panel-anim" key={formTab}>
              <h2>{isReg ? 'Tạo tài khoản mới' : 'Đăng nhập tài khoản'}</h2>
              <form onSubmit={onSubmit}>
                {isReg && (
                  <div className="field">
                    <label htmlFor="gardenName">Tên vườn</label>
                    <input
                      id="gardenName"
                      name="gardenName"
                      className="input"
                      placeholder="Ví dụ: Vườn sân thượng"
                      maxLength={100}
                      required
                    />
                  </div>
                )}
                <div className="field">
                  <label htmlFor="email">Email</label>
                  <input
                    id="email"
                    name="email"
                    className="input"
                    type="email"
                    placeholder="ten@domain.vn"
                    autoComplete="email"
                    required
                  />
                </div>
                <div className="field">
                  <div className="between">
                    <label htmlFor="password">Mật khẩu</label>
                    {!isReg && (
                      <Unsupported title="Quên mật khẩu?" style="text-link">
                        Quên mật khẩu?
                      </Unsupported>
                    )}
                  </div>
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
                    <button
                      type="button"
                      className="input-icon-btn"
                      aria-label={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      onClick={() => setShowPass(!showPass)}
                    >
                      <Icon name="eye" />
                    </button>
                  </div>
                </div>
                {isReg ? (
                  <div className="field">
                    <label htmlFor="password2">Nhập lại mật khẩu</label>
                    <input
                      id="password2"
                      name="password2"
                      className="input"
                      type={passType}
                      placeholder="Nhập lại mật khẩu"
                      minLength={8}
                      autoComplete="new-password"
                      required
                    />
                  </div>
                ) : (
                  <label className="checkbox-row">
                    <input type="checkbox" name="remember" defaultChecked />
                    <span>Ghi nhớ đăng nhập</span>
                  </label>
                )}

                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}

                <button type="submit" className="primary block" disabled={loading}>
                  {loading ? (
                    <>
                      <span className="btn-spinner" />
                      <span>{isReg ? 'Đang tạo tài khoản...' : 'Đang đăng nhập...'}</span>
                    </>
                  ) : isReg ? (
                    'Tạo tài khoản'
                  ) : (
                    'Đăng nhập'
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
