// SVG icons copied from prototype/app.js (BRAND_LOGO + ICONS).
const stroke = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export function BrandLogo() {
  return (
    <svg className="brand-logo-svg" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path d="M4.8 22.4C4.0 12.8 9.3 4.9 19.6 2.5C16.7 9.2 11.5 15.7 4.8 22.4Z" fill="var(--logo-main)" />
      <path d="M6.5 23.6C12.9 16.9 17.8 10.6 20.5 4.3C22.0 13.3 16.9 21.1 6.5 23.6Z" fill="var(--logo-mid)" />
      <path
        d="M22.2 15.0C24.1 17.5 24.8 19.2 24.8 20.5C24.8 21.94 23.64 23.1 22.2 23.1C20.76 23.1 19.6 21.94 19.6 20.5C19.6 19.2 20.3 17.5 22.2 15.0Z"
        fill="var(--logo-drop)"
      />
    </svg>
  )
}

export function SunIcon() {
  return (
    <svg {...stroke}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  )
}

export function MoonIcon() {
  return (
    <svg {...stroke}>
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  )
}

export function EyeIcon() {
  return (
    <svg {...stroke} width="16" height="16">
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export function LogoutIcon() {
  return (
    <svg {...stroke} width="15" height="15">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  )
}
