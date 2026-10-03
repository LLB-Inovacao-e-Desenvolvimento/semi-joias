import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { usePageMeta } from '@/hooks/usePageMeta'

export function NotFoundPage() {
  usePageMeta('Página não encontrada', 'A página que você procura não existe.')
  const reduce = useReducedMotion()

  return (
    <div className="container-lux flex min-h-[70vh] flex-col items-center justify-center pt-24 text-center lg:pt-40">
      <motion.p
        initial={reduce ? false : { opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="font-display text-7xl font-semibold text-gradient-gold"
      >
        404
      </motion.p>
      <motion.h1
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15 }}
        className="mt-4 font-display text-2xl text-noir dark:text-ivory md:text-3xl"
      >
        Página não encontrada
      </motion.h1>
      <motion.p
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.25 }}
        className="mt-3 max-w-md text-sm text-stone-mid dark:text-stone-soft"
      >
        O conteúdo que você procura não existe ou foi movido. Explore nosso
        catálogo para encontrar peças exclusivas.
      </motion.p>
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.35 }}
        className="mt-8 flex flex-wrap justify-center gap-3"
      >
        <Link to="/" className="btn-gold">
          Voltar ao início
        </Link>
        <Link to="/catalogo" className="btn-outline">
          Explorar catálogo
        </Link>
      </motion.div>
    </div>
  )
}

export default NotFoundPage