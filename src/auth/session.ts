// Where the login token lives.
// "Ghi nhớ đăng nhập" ON  -> localStorage (stays after closing the browser)
// "Ghi nhớ đăng nhập" OFF -> sessionStorage (gone when the tab closes)
const KEY = 'tramvuon-session'

export interface Session {
  token: string
  expiresAt: number // ms since 1970
  email: string
  gardenName: string
}

function read(storage: Storage): Session | null {
  try {
    const raw = storage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

export function getSession(): Session | null {
  const s = read(localStorage) ?? read(sessionStorage)
  if (!s) return null
  if (Date.now() >= s.expiresAt) {
    clearSession() // the JWT is only valid for 24 h
    return null
  }
  return s
}

export function getToken(): string | null {
  return getSession()?.token ?? null
}

export function saveSession(session: Session, remember: boolean) {
  clearSession()
  ;(remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(session))
}

export function clearSession() {
  localStorage.removeItem(KEY)
  sessionStorage.removeItem(KEY)
}
