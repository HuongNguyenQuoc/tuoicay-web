// Small fetch wrapper for tuoicay-api. All paths start with /api (Vite forwards them to :8080 in dev).
import { clearSession, getToken } from '../auth/session'

/** Error from the API. Spring answers {"detail": "...", "status": 400, "title": "Bad Request"}. */
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function errorFrom(res: Response): Promise<ApiError> {
  let message = `${res.status} ${res.statusText}`
  try {
    const body = await res.json()
    if (body?.detail) message = body.detail
  } catch {
    /* not JSON: keep the status text */
  }
  return new ApiError(res.status, message)
}

/** Call the API. Adds the Bearer token. On 401 the session is cleared and we go to /login. */
export async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  // JSON body (not FormData): set the content type
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')

  let res: Response
  try {
    res = await fetch(path, { ...init, headers })
  } catch {
    throw new ApiError(0, 'Không kết nối được máy chủ. API (cổng 8080) đã chạy chưa?')
  }

  if (res.status === 401 && token) {
    clearSession()
    window.location.assign('/login')
  }
  if (!res.ok) throw await errorFrom(res)
  return res
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await request(path, init)
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}
