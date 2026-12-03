import { forwardRef } from 'react'

export function cx(...c) {
  return c.filter(Boolean).join(' ')
}

/** Small pill-style toggle button used throughout the config bar. */
export const Chip = forwardRef(function Chip({ active, className, children, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={active}
      className={cx(
        'focus-ring inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 sm:px-2.5 text-[13px] font-medium transition-colors duration-150 select-none',
        active ? 'text-main' : 'text-sub hover:text-text',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
})

export function Switch({ checked, onChange, label, description, id }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center justify-between gap-4 py-2.5">
      <span className="min-w-0">
        <span className="block text-sm font-medium text-text">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-sub">{description}</span>}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx(
          'focus-ring relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200',
          checked ? 'bg-main' : 'bg-faint',
        )}
      >
        <span
          className={cx(
            'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-bg shadow transition-transform duration-200',
            checked && 'translate-x-5',
          )}
        />
      </button>
    </label>
  )
}

export function Segmented({ options, value, onChange, size = 'md', className }) {
  return (
    <div className={cx('inline-flex flex-wrap rounded-xl bg-surface-2 p-1', className)} role="radiogroup">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'focus-ring rounded-lg font-medium transition-all duration-150',
            size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm',
            value === o.value ? 'bg-main text-on-main shadow-sm' : 'text-sub hover:text-text',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Button({ variant = 'primary', className, children, ...props }) {
  const styles = {
    primary: 'bg-main text-on-main hover:brightness-110 shadow-sm',
    secondary: 'bg-surface-2 text-text hover:bg-faint',
    ghost: 'text-sub hover:text-text hover:bg-surface-2',
    danger: 'bg-error-soft text-error hover:bg-error hover:text-bg',
  }
  return (
    <button
      type="button"
      className={cx(
        'focus-ring inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40',
        styles[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export function Card({ className, children, ...props }) {
  return (
    <div className={cx('rounded-2xl border border-border bg-surface', className)} {...props}>
      {children}
    </div>
  )
}

export function Kbd({ children }) {
  return <kbd className="kbd">{children}</kbd>
}
