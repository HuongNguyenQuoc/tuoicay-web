import { useState } from 'react'

// Light / dark theme. The CSS (copied from prototype/styles.css) reads <html data-theme="...">.
export type Theme = 'light' | 'dark'
const KEY = 'tramvuon-theme' // same key as the prototype

function apply(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme)
}

export function initTheme() {
  apply(localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light')
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(
    () => (document.documentElement.getAttribute('data-theme') as Theme) ?? 'light',
  )
  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    apply(next)
    localStorage.setItem(KEY, next)
    setTheme(next)
  }
  return { theme, toggle }
}
