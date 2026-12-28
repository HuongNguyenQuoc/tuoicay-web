import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { initTheme } from './theme'
import './styles/garden.css'
import './styles/dashboard.css'
import './styles/pages.css'
import './styles/responsive.css'

initTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
