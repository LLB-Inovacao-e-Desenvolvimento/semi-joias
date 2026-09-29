import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { cn } from '@/utils/cn'

interface ButtonProps {
  children: ReactNode
  variant?: 'gold' | 'outline' | 'dark' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  to?: string
  href?: string
  onClick?: () => void
  className?: string
  type?: 'button' | 'submit'
  disabled?: boolean
  loading?: boolean
  full?: boolean
}

export function Button({
  children,
  variant = 'gold',
  size = 'md',
  to,
  href,
  onClick,
  className,
  type = 'button',
  disabled,
  loading,
  full,
}: ButtonProps) {
  const reduce = useReducedMotion()
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  }
  const classes = cn(
    {
      'btn-gold': variant === 'gold',
      'btn-outline': variant === 'outline',
      'btn-dark': variant === 'dark',
      'btn-ghost': variant === 'ghost',
    },
    sizeClasses[size],
    full && 'w-full',
    className,
  )

  const inner = (
    <motion.span
      className="inline-flex items-center gap-2"
      whileHover={reduce ? undefined : { scale: 1.02 }}
      whileTap={reduce ? undefined : { scale: 0.96 }}
    >
      {loading ? (
        <span className="flex items-center gap-2">
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          Carregando...
        </span>
      ) : (
        children
      )}
    </motion.span>
  )

  if (to) {
    return (
      <Link to={to} className={classes} onClick={onClick}>
        {inner}
      </Link>
    )
  }
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes} onClick={onClick}>
        {inner}
      </a>
    )
  }
  return (
    <button type={type} className={classes} onClick={onClick} disabled={disabled || loading}>
      {inner}
    </button>
  )
}