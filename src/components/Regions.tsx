import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { type Detail, type Leaf, type Level, leafName, percent, score } from '../api/garden'

function description(leaf: Leaf) {
  const name = leaf.level === 'suspect' ? 'Nghi bệnh' : leafName(leaf)
  return 'Vùng ' + (leaf.leafIndex + 1) + ' · ' + name + ' ' + percent(score(leaf)!)
}

// Work in viewport coordinates so the label stays upright above every 3D layer.
function placeLabel(anchor: HTMLElement, label: HTMLElement, header: Element | null) {
  const box = anchor.getBoundingClientRect()
  const gap = 8
  const top = (header?.getBoundingClientRect().bottom ?? 0) + gap
  const bottom = innerHeight - gap
  const hidden = box.bottom <= top || box.top >= bottom || box.right <= 0 || box.left >= innerWidth
  if (label.hidden !== hidden) label.hidden = hidden
  if (hidden) return

  const { width, height } = label.getBoundingClientRect()
  const photo = anchor.parentElement!.getBoundingClientRect()
  const minX = Math.max(gap, photo.left + gap)
  const maxX = Math.min(innerWidth, photo.right) - width - gap
  const minY = Math.max(top, photo.top + gap)
  const maxY = Math.min(bottom, photo.bottom - gap) - height
  const x = box.left + (box.width - width) / 2
  const y = box.top + (box.height - height) / 2
  const candidates = [
    [x, box.top - height - gap],
    [x, box.bottom + gap],
    [box.right + gap, y],
    [box.left - width - gap, y],
  ]
  const others = Array.from(anchor.parentElement!.querySelectorAll('.region:not(.focused)'), (el) =>
    el.getBoundingClientRect(),
  )
  let best = Infinity
  let position = ''
  for (const [cx, cy] of candidates) {
    const left =
      minX <= maxX
        ? Math.max(minX, Math.min(cx, maxX))
        : Math.max(gap, Math.min(cx, innerWidth - width - gap))
    const t =
      minY <= maxY ? Math.max(minY, Math.min(cy, maxY)) : Math.max(top, Math.min(cy, bottom - height))
    const overlap = (r: DOMRect) =>
      Math.max(0, Math.min(left + width, r.right) - Math.max(left, r.left)) *
      Math.max(0, Math.min(t + height, r.bottom) - Math.max(t, r.top))
    const cost = overlap(box) * (others.length + 1) + others.reduce((sum, r) => sum + overlap(r), 0)
    if (cost < best) {
      best = cost
      position = 'translate(' + Math.round(left) + 'px,' + Math.round(t) + 'px)'
      if (!best) break
    }
  }
  label.style.transform = position
}

function percentCoord(n: number, d: number) {
  return (n / d) * 100 + '%'
}

export function Regions({
  a,
  url,
  active,
  focus,
  filter,
}: {
  a: Detail
  url?: string
  active?: number
  focus?: (n?: number) => void
  filter?: Level
}) {
  const [local, setLocal] = useState<number>()
  const current = focus ? active : local
  const select = focus ?? setLocal
  const leaf = current === undefined ? undefined : a.leaves[current]
  const target = useRef<HTMLButtonElement>(null)
  const label = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const anchor = target.current
    const tooltip = label.current
    if (!anchor || !tooltip) return
    const header = document.querySelector('.top')
    const plane = anchor.closest('.plane')
    let frame = 0
    const update = () => {
      placeLabel(anchor, tooltip, header)
      // The tilted photo moves even when the page isn't scrolling.
      if (plane && getComputedStyle(plane).transform !== 'none' && !plane.closest('.at-end'))
        frame = requestAnimationFrame(update)
    }
    function refresh() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    function dismiss(e: PointerEvent) {
      if (!(e.target instanceof Element && e.target.closest('.region, .leaf-row'))) select()
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') select()
    }
    update()
    window.addEventListener('resize', refresh)
    window.addEventListener('scroll', refresh, true)
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', refresh)
      window.removeEventListener('scroll', refresh, true)
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [leaf, select, filter])

  return (
    <>
      {a.leaves.map((l, i) => {
        const w = l.x2 - l.x1,
          h = l.y2 - l.y1
        if (w <= 0 || h <= 0 || (filter && l.level !== filter)) return null
        return (
          <button
            type="button"
            key={l.leafIndex}
            ref={current === i ? target : undefined}
            className={'region ' + l.level + (current === i ? ' focused' : leaf ? ' muted' : '')}
            aria-label={description(l)}
            style={{
              left: percentCoord(l.x1, a.width),
              top: percentCoord(l.y1, a.height),
              width: percentCoord(w, a.width),
              height: percentCoord(h, a.height),
            }}
            onPointerMove={(e) => {
              if (e.pointerType !== 'touch' && current !== i) select(i)
            }}
            onPointerLeave={(e) => {
              if (e.pointerType !== 'touch' && current === i) select()
            }}
            onFocus={(e) => {
              if (e.currentTarget.matches(':focus-visible')) select(i)
            }}
            onBlur={() => select()}
            onClick={() => select(i)}
          >
            <span className="cut">
              {url && (
                <img
                  alt=""
                  src={url}
                  style={{
                    width: percentCoord(a.width, w),
                    height: percentCoord(a.height, h),
                    left: percentCoord(-l.x1, w),
                    top: percentCoord(-l.y1, h),
                  }}
                />
              )}
            </span>
          </button>
        )
      })}
      {leaf &&
        createPortal(
          <div aria-hidden="true" ref={label} className={'leaf-tooltip ' + leaf.level}>
            {description(leaf)}
          </div>,
          document.body,
        )}
    </>
  )
}
