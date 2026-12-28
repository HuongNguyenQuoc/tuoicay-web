import { useEffect, useState } from 'react'
import { request } from './client'

export function usePhoto(id: number): { extension?: string; url?: string; error?: boolean } {
  const [photo, set] = useState<{ id: number; extension?: string; url?: string; error?: boolean }>()
  useEffect(() => {
    const c = new AbortController()
    let url: string
    request('/api/analyses/' + id + '/image', { signal: c.signal })
      .then((r) => r.blob())
      .then((blob) => {
        if (!c.signal.aborted) {
          url = URL.createObjectURL(blob)
          set({ id, url, extension: blob.type === 'image/png' ? 'png' : 'jpg' })
        }
      })
      .catch(() => {
        if (!c.signal.aborted) set({ id, error: true })
      })
    return () => {
      c.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [id])
  return photo?.id === id ? photo : {}
}
