import { createContext, useContext } from 'react'
import type { Session } from './session'

export interface AuthState {
  session: Session | null
  login: (email: string, password: string, remember: boolean) => Promise<void>
  register: (gardenName: string, email: string, password: string) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

/** Read the login state from any component inside <AuthProvider>. */
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
