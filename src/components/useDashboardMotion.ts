import { useLayoutEffect, useRef } from 'react'

export const recentLimit = 8
export const photoAngle = 360 / recentLimit

const clamp = (n: number) => Math.max(0, Math.min(1, n))
const ease = (t: number) => t * t * (3 - 2 * t)

// Measure the stationary containers, never their transformed children.
function progress(section: HTMLElement, top: number) {
  const distance = section.offsetHeight - section.firstElementChild!.clientHeight
  return clamp((top - section.getBoundingClientRect().top) / Math.max(1, distance))
}

export function useDashboardMotion(latestId: number | undefined, count: number) {
  const main = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const root = main.current!
    const hero = root.querySelector<HTMLElement>('.scroll-scene')
    const intro = hero?.querySelector<HTMLElement>('.intro')
    const ring = root.querySelector<HTMLElement>('.recent.multiple')
    const cards = Array.from(root.querySelectorAll<HTMLElement>('.reveal'))
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const small = matchMedia('(max-width: 800px)')
    let frame = 0
    let last = 0
    let current: number[] = []

    function draw(time: number) {
      frame = 0
      const still = reduced.matches
      // On narrow screens the copy scrolls away naturally above the photo.
      let heroProgress = 1
      if (hero && !still) {
        heroProgress =
          small.matches && intro
            ? clamp((64 - hero.getBoundingClientRect().top) / Math.max(1, intro.offsetHeight))
            : progress(hero, 72)
      }
      const goals = [
        heroProgress,
        ring && !still ? progress(ring, 0) : 0,
        ...cards.map((card) =>
          still ? 1 : clamp((innerHeight - card.getBoundingClientRect().top) / (innerHeight * 0.75)),
        ),
      ]
      // Match the prototype's 0.14 interpolation at 60 Hz, including on high-refresh displays.
      const factor = last ? 1 - Math.pow(0.86, Math.min(4, (time - last) * 0.06)) : 0.14
      let moving = false
      const next = goals.map((goal, i) => {
        const value = current[i]
        if (still || value === undefined || Math.abs(goal - value) < 0.0004) return goal
        moving = true
        return value + (goal - value) * factor
      })
      if (hero && next[0] !== current[0]) {
        const depth = 1 - ease(clamp(next[0] / 0.8))
        const out = small.matches || still ? 0 : clamp(next[0] / 0.32)
        hero.style.setProperty('--depth', String(depth))
        hero.style.setProperty('--out', String(out))
        hero.classList.toggle('intro-hidden', out === 1)
        hero.classList.toggle('at-end', depth === 0)
      }
      if (ring && next[1] !== current[1])
        ring.style.setProperty('--turn', -next[1] * photoAngle * (count - 1) + 'deg')
      cards.forEach((card, i) => {
        if (next[i + 2] !== current[i + 2]) card.style.setProperty('--reveal', String(ease(next[i + 2])))
      })
      current = next
      last = moving ? time : 0
      if (moving) queue()
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    function reset() {
      current = []
      last = 0
      queue()
    }
    function resize() {
      const scale = Math.min(innerWidth / 1440, (innerHeight - 72) / 828, 1)
      hero?.style.setProperty('--scale', String(scale))
      queue()
    }
    resize()
    const observer = new ResizeObserver(queue)
    observer.observe(root)
    for (const card of cards) observer.observe(card)
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', resize)
    reduced.addEventListener('change', reset)
    small.addEventListener('change', reset)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', resize)
      reduced.removeEventListener('change', reset)
      small.removeEventListener('change', reset)
    }
  }, [latestId, count])
  return main
}
