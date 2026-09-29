'use client'

import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ShoppingBag, Package, Menu } from 'lucide-react'
import { useCartStore } from '@/stores/cart'
import { cn } from '@/utils/cn'

export function FloatingCartButton() {
  const reduce = useReducedMotion()
  const cartCount = useCartStore((s) => s.count())
  const cartItems = useCartStore((s) => s.items)
  const setCartOpen = useCartStore((s) => s.setOpen)
  const [isVisible, setIsVisible] = useState(true)
  const [lastScrollY, setLastScrollY] = useState(0)

  useEffect(() => {
    const onScroll = () => {
      const currentScrollY = window.scrollY
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setIsVisible(false)
      } else {
        setIsVisible(true)
      }
      setLastScrollY(currentScrollY)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [lastScrollY])

  const hasItems = cartCount > 0

  if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
    return null
  }

  return (
    <motion.button
      initial={reduce ? false : { opacity: 0, scale: 0.5, y: 20 }}
      animate={{
        opacity: isVisible ? 1 : 0,
        scale: isVisible ? 1 : 0.8,
        y: isVisible ? 0 : 20,
      }}
      exit={reduce ? undefined : { opacity: 0, scale: 0.5, y: 20 }}
      transition={{
        type: 'spring',
        stiffness: 400,
        damping: 25,
        duration: reduce ? 0 : 0.4,
      }}
      type="button"
      onClick={() => setCartOpen(true)}
      onContextMenu={(e) => {
        e.preventDefault()
        window.location.href = '/catalogo'
      }}
      className={cn(
        'fixed z-50 bottom-24 right-4 lg:hidden',
        'flex h-14 w-14 items-center justify-center rounded-full',
        'bg-gold text-noir',
        'shadow-[0_8px_30px_rgba(212,175,55,0.4)]',
        'backdrop-blur-xl',
        'transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
        'hover:scale-105 active:scale-95',
        'focus:outline-none focus:ring-2 focus:ring-gold focus:ring-offset-2 focus:ring-offset-ivory dark:focus:ring-offset-noir',
      )}
      aria-label={hasItems ? `Carrinho (${cartCount} itens)` : 'Abrir carrinho'}
      aria-expanded={false}
    >
      <motion.div
        animate={{
          rotate: hasItems ? [0, -5, 5, -5, 0] : 0,
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          repeatDelay: 4,
        }}
      >
        <ShoppingBag className="h-7 w-7" strokeWidth={2} />
      </motion.div>

      {hasItems && (
        <motion.span
          initial={reduce ? false : { scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.2 }}
          className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-noir px-1.5 text-[10px] font-bold text-ivory border-2 border-ivory"
        >
          {cartCount > 99 ? '99+' : cartCount}
        </motion.span>
      )}

      <motion.div
        className="absolute -bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity"
        animate={{ opacity: 0 }}
      >
        <span className="flex items-center gap-1.5 rounded-xl bg-noir/90 px-3 py-1.5 text-xs font-medium text-ivory backdrop-blur shadow-lg">
          <ShoppingBag className="h-3.5 w-3.5 text-gold" strokeWidth={2} />
          Carrinho
        </span>
      </motion.div>
    </motion.button>
  )
}

export function FloatingActionMenu() {
  const reduce = useReducedMotion()
  const [isOpen, setIsOpen] = useState(false)
  const cartCount = useCartStore((s) => s.count())
  const setCartOpen = useCartStore((s) => s.setOpen)

  const actions = [
    { label: 'Carrinho', icon: ShoppingBag, count: cartCount, onClick: () => { setCartOpen(true); setIsOpen(false) } },
    { label: 'Catálogo', icon: Package, onClick: () => { window.location.href = '/catalogo'; setIsOpen(false) } },
    { label: 'Início', icon: Menu, onClick: () => { window.location.href = '/'; setIsOpen(false) } },
  ]

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) setIsOpen(false)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
    return null
  }

  return (
    <>
      <motion.div
        initial={false}
        animate={{ opacity: isOpen ? 1 : 0 }}
        className="fixed inset-0 z-40 lg:hidden bg-noir/50 backdrop-blur-sm"
        onClick={() => setIsOpen(false)}
        aria-hidden="true"
      />
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
        className="fixed bottom-20 right-4 z-50 lg:hidden flex flex-col items-end gap-3"
      >
        {actions.map((action, index) => (
          <motion.button
            key={action.label}
            initial={reduce ? false : { opacity: 0, scale: 0.8, x: 20 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.8, x: 20 }}
            transition={{ duration: 0.2, delay: index * 0.05, ease: [0.32, 0.72, 0, 1] }}
            type="button"
            onClick={action.onClick}
            className={cn(
              'flex items-center gap-2 rounded-xl px-4 py-3',
              'bg-white dark:bg-noir-2',
              'shadow-[0_8px_30px_rgba(13,13,13,0.15)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)]',
              'border border-gold/15 dark:border-gold/10',
              'hover:bg-gold/5 dark:hover:bg-gold/10',
              'transition-all duration-300',
              'focus:outline-none focus:ring-2 focus:ring-gold focus:ring-offset-2',
            )}
          >
            <action.icon className="h-5 w-5 text-gold" strokeWidth={2} />
            <span className="font-medium text-noir dark:text-ivory">{action.label}</span>
            {action.count && action.count > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-[10px] font-bold text-noir">
                {action.count}
              </span>
            )}
          </motion.button>
        ))}
        <motion.button
          initial={reduce ? false : { opacity: 0, scale: 0.8, rotate: -180 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          exit={{ opacity: 0, scale: 0.8, rotate: 180 }}
          transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            'flex h-14 w-14 items-center justify-center rounded-full',
            'bg-gold text-noir',
            'shadow-[0_8px_30px_rgba(212,175,55,0.4)]',
            'backdrop-blur-xl',
            'transition-all duration-300',
            'hover:scale-105 active:scale-95',
            'focus:outline-none focus:ring-2 focus:ring-gold focus:ring-offset-2 focus:ring-offset-ivory dark:focus:ring-offset-noir',
          )}
          aria-label={isOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={isOpen}
        >
          <motion.div
            animate={{ rotate: isOpen ? 45 : 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          >
            <Menu className="h-7 w-7" strokeWidth={2} />
          </motion.div>
        </motion.button>
      </motion.div>
    </>
  )
}