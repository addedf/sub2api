/**
 * Motion utilities strictly adhering to design/motion.md:
 * - prefers-reduced-motion check on all narrative/celebration animations
 * - easeOutCubic countUp
 * - 32-particle macaron confetti (cleaned up within 1.7s)
 * - haptic vibrate helper
 */

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function triggerHaptic(pattern: number | number[] = 10): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern)
    } catch {
      // ignore unsupported environments
    }
  }
}

export function animateNumber(
  from: number,
  to: number,
  onUpdate: (val: number) => void,
  duration = 750
): () => void {
  if (prefersReducedMotion() || duration <= 0 || from === to) {
    onUpdate(to)
    return () => {}
  }

  let rafId = 0
  let cancelled = false
  const start = performance.now()
  const delta = to - from

  const frame = (now: number) => {
    if (cancelled) return
    const p = Math.min((now - start) / duration, 1)
    const eased = 1 - Math.pow(1 - p, 3) // easeOutCubic
    onUpdate(from + delta * eased)
    if (p < 1) {
      rafId = requestAnimationFrame(frame)
    } else {
      onUpdate(to)
    }
  }

  rafId = requestAnimationFrame(frame)
  return () => {
    cancelled = true
    cancelAnimationFrame(rafId)
  }
}

/**
 * A5: Redeem success macaron confetti (32 particles, 950-1370ms, cleaned up at 1.7s)
 */
export function launchWarmConfetti(container: HTMLElement | null): void {
  if (!container || prefersReducedMotion()) return
  const colors = ['#F97352', '#F26B94', '#459BF5', '#FBB74B', '#2EB886']
  const cx = (container.clientWidth || 300) / 2
  const cy = (container.clientHeight || 220) * 0.32

  container.replaceChildren()

  for (let i = 0; i < 32; i++) {
    const p = document.createElement('i')
    const w = 6 + Math.random() * 5
    const h = 8 + Math.random() * 6
    p.style.cssText = [
      'position:absolute',
      `left:${cx - w / 2}px`,
      `top:${cy - h / 2}px`,
      `width:${w}px`,
      `height:${h}px`,
      `border-radius:${i % 2 ? '3px' : '999px'}`,
      `background:${colors[i % colors.length]}`,
      'pointer-events:none',
    ].join(';')
    container.appendChild(p)

    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.3
    const dist = 70 + Math.random() * 115
    const dx = Math.cos(angle) * dist
    const dy = Math.sin(angle) * dist
    const rot = Math.random() * 720 - 360

    if (typeof p.animate === 'function') {
      const anim = p.animate(
        [
          { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
          { transform: `translate(${dx * 0.7}px, ${dy}px) rotate(${rot * 0.5}deg)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${dx}px, ${dy + 165}px) rotate(${rot}deg)`, opacity: 0 },
        ],
        {
          duration: 950 + Math.random() * 420,
          easing: 'cubic-bezier(0.2, 0, 0, 1)',
          fill: 'forwards',
        }
      )
      anim.onfinish = () => p.remove()
    }
  }

  window.setTimeout(() => {
    container.replaceChildren()
  }, 1700)
}
