import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'

/** Animated number that counts up from 0 using GSAP. */
export default function CountUp({ value, decimals = 0, duration = 1.1, delay = 0, suffix = '', className }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const obj = { v: 0 }
    const tween = gsap.to(obj, {
      v: value,
      duration,
      delay,
      ease: 'power3.out',
      onUpdate: () => {
        el.textContent = obj.v.toFixed(decimals) + suffix
      },
    })
    return () => tween.kill()
  }, [value, decimals, duration, delay, suffix])
  return (
    <span ref={ref} className={className}>
      {(0).toFixed(decimals) + suffix}
    </span>
  )
}
