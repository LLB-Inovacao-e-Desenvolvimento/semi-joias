import { AnimatePresence, motion } from 'motion/react'
import { CheckCircle2, Info, XCircle } from 'lucide-react'
import { useToastStore } from '@/stores/toast'
import { cn } from '@/utils/cn'

const ICONS = {
  success: CheckCircle2,
  info: Info,
  error: XCircle,
}

export function Toaster() {
  const { toasts, dismiss } = useToastStore()

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-6 left-1/2 z-[80] flex w-full max-w-sm -translate-x-1/2 flex-col items-center gap-2 px-4 [bottom:calc(env(safe-area-inset-bottom)+1.5rem)]"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon = ICONS[toast.type]
          return (
            <motion.button
              key={toast.id}
              initial={{ opacity: 0, y: 24, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => dismiss(toast.id)}
              className={cn(
                'pointer-events-auto flex items-center gap-3 rounded-full border px-5 py-3 text-sm shadow-lg backdrop-blur-xl',
                toast.type === 'success' && 'border-gold/30 bg-white/90 text-noir dark:bg-noir-2/90 dark:text-ivory',
                toast.type === 'info' && 'border-stone-soft/40 bg-white/90 text-noir dark:bg-noir-2/90 dark:text-ivory',
                toast.type === 'error' && 'border-red-400/40 bg-white/90 text-red-700 dark:bg-noir-2/90',
              )}
            >
              <Icon className="h-4 w-4 shrink-0 text-gold" />
              {toast.message}
            </motion.button>
          )
        })}
      </AnimatePresence>
    </div>
  )
}