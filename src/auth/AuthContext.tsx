import { useState, type ReactNode } from 'react'
import { api } from '../api/client'
import type { AuthResponse } from '../api/types'
import { clearSession, getSession, saveSession, type Session } from './session'
import { AuthContext } from './useAuth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(getSession)

  function keep(res: AuthResponse, remember: boolean) {
    const s: Session = {
      token: res.accessToken,
      expiresAt: Date.now() + res.expiresInMinutes * 60_000,
      email: res.email,
      gardenName: res.gardenName,
    }
    saveSession(s, remember)
    setSession(s)
  }

  async function login(email: string, password: string, remember: boolean) {
    const res = await api<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    keep(res, remember)
  }

  async function register(gardenName: string, email: string, password: string) {
    const res = await api<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, gardenName }),
    })
    keep(res, true)
  }

  function logout() {
    clearSession()
    setSession(null)
  }

  return <AuthContext value={{ session, login, register, logout }}>{children}</AuthContext>
}
