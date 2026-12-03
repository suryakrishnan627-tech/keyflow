import { useEffect, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { X } from 'lucide-react'
import { cx } from './ui'

/** Accessible modal / drawer with GSAP enter animation and Esc to close. */
export default function Modal({ open, onClose, title, children, variant = 'center', className }) {
  const panelRef = useRef(null)
  const overlayRef = useRef(null)
  const lastFocus = useRef(null)

  useLayoutEffect(() => {
    if (!open) return
    lastFocus.current = document.activeElement
    const ctx = gsap.context(() => {
      gsap.fromTo(overlayRef.current, { opacity: 0 }, { opacity: 1, duration: 0.2 })
      if (variant === 'drawer') {
        gsap.fromTo(panelRef.current, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35, ease: 'power3.out' })
      } else {
        gsap.fromTo(
          panelRef.current,
          { y: 16, scale: 0.97, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.3, ease: 'power3.out' },
        )
      }
    })
    const focusable = panelRef.current?.querySelector('textarea, input, button:not([data-close])')
    ;(focusable ?? panelRef.current)?.focus({ preventScroll: true })
    return () => {
      ctx.revert()
      lastFocus.current?.focus?.({ preventScroll: true })
    }
  }, [open, variant])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className={cx('fixed inset-0 z-50 flex', variant === 'drawer' ? 'justify-end' : 'items-center justify-center p-4')}>
      <div ref={overlayRef} className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cx(
          'relative flex flex-col bg-surface text-text outline-none',
          variant === 'drawer'
            ? 'h-full w-full max-w-md border-l border-border'
            : 'max-h-[90dvh] w-full max-w-xl rounded-2xl border border-border',
          className,
        )}
        style={{ boxShadow: 'var(--shadow)' }}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold">{title}</h2>
          <button
            data-close
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="focus-ring rounded-lg p-1.5 text-sub transition-colors hover:bg-surface-2 hover:text-text"
          >
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
