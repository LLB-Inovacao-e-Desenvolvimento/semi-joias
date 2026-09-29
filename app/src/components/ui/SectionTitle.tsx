import { motion } from 'motion/react'
import { cn } from '@/utils/cn'

interface SectionTitleProps {
  eyebrow?: string
  title: string
  description?: string
  align?: 'left' | 'center'
  className?: string
}

export function SectionTitle({ eyebrow, title, description, align = 'center', className }: SectionTitleProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        'mb-12 flex flex-col gap-4 md:mb-16',
        align === 'center' ? 'items-center text-center' : 'items-start text-left',
        className,
      )}
    >
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2 className="font-display text-3xl font-medium tracking-tight text-noir dark:text-ivory md:text-5xl">
        {title}
      </h2>
      {description && (
        <p className={cn('text-base leading-relaxed text-stone-mid dark:text-stone-soft', align === 'center' ? 'max-w-2xl' : 'max-w-xl')}>
          {description}
        </p>
      )}
    </motion.div>
  )
}