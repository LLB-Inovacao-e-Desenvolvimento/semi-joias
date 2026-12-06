import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { ArrowDown, Sparkles, UserPlus } from 'lucide-react'
import { STORE } from '@/config/store'
import { useAppStore } from '@/stores/app'
import { heroImg } from '@/data/images'
import { Button } from '../ui/Button'
import { FramedImage } from '../ui/FramedImage'
import { Link } from 'react-router-dom'
import { cn } from '@/utils/cn'

const HERO_TITLE_PLACEHOLDER = '[NOME DA LOJA]'
const DEFAULT_HERO_TITLE = 'Elegância que acompanha você.'
const DEFAULT_HERO_SUBTITLE =
  'Joias, semi joias e perfumes selecionados para quem valoriza sofisticação em cada detalhe.'

/**
 * Links salvos pelo admin podem ser internos (`/catalogo`) ou externos.
 * Qualquer outro esquema (`javascript:`, `data:`, ...) cai no fallback seguro.
 */
function resolveCtaProps(rawLink: string | undefined, fallback: string) {
  const value = (rawLink ?? '').trim()
  const link =
    value.startsWith('/') || /^https?:\/\//i.test(value) || /^(mailto:|tel:)/i.test(value)
      ? value
      : fallback
  return /^https?:\/\//i.test(link) || /^(mailto:|tel:)/i.test(link)
    ? { href: link }
    : { to: link }
}

export function Hero() {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const storeConfig = useAppStore((s) => s.storeConfig)
  const heroConfig = useAppStore((s) => s.homepage.hero)
  const heroImage = heroConfig.image || heroImg

  const rawTitle = (heroConfig.title ?? '').trim()
  const hasCustomTitle =
    rawTitle.length > 0 &&
    rawTitle !== HERO_TITLE_PLACEHOLDER &&
    rawTitle !== DEFAULT_HERO_TITLE
  const titleLines = hasCustomTitle ? rawTitle.split('\n') : []

  const rawSubtitle = (heroConfig.subtitle ?? '').trim()
  const heroSubtitle =
    rawSubtitle && rawSubtitle !== DEFAULT_HERO_TITLE ? rawSubtitle : DEFAULT_HERO_SUBTITLE

  const primaryCta = resolveCtaProps(heroConfig.ctaPrimary?.link, '/catalogo')
  const secondaryCta = resolveCtaProps(heroConfig.ctaSecondary?.link, '/novidades')
  const primaryText = (heroConfig.ctaPrimary?.text ?? '').trim() || 'Explorar coleção'
  const secondaryText = (heroConfig.ctaSecondary?.text ?? '').trim() || 'Ver novidades'
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  })
  const yBg = useTransform(scrollYProgress, [0, 1], [0, -80])
  const opacity = useTransform(scrollYProgress, [0, 0.7], [1, 0])

  return (
    <section
      ref={ref}
      className="relative flex min-h-[85dvh] items-center overflow-hidden bg-ivory dark:bg-noir"
      aria-label="Apresentação da loja"
    >
      <motion.div
        style={reduce ? undefined : { y: yBg }}
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(212,175,55,0.10),transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(212,175,55,0.07),transparent_50%)]" />
        <div className="absolute -top-24 -right-24 h-[420px] w-[420px] animate-glow-pulse rounded-full bg-gold/8 blur-[120px]" />
        <div className="absolute -bottom-32 -left-24 h-[380px] w-[380px] animate-glow-pulse rounded-full bg-gold/6 blur-[110px] [animation-delay:2s]" />
      </motion.div>

      <motion.div
        style={reduce ? undefined : { opacity }}
        className="container-lux relative z-10 grid items-center gap-12 pt-24 pb-16 lg:grid-cols-[1.1fr_0.9fr] lg:pt-36"
      >
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
          className="max-w-2xl min-w-0"
        >
          <motion.span
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.35 }}
            className="eyebrow"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
            Coleção Premium
          </motion.span>

          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 font-display text-5xl leading-[1.05] font-medium tracking-tight text-noir dark:text-ivory sm:text-6xl lg:text-7xl"
          >
            {hasCustomTitle ? (
              titleLines.map((line, index) => (
                <span key={index}>
                  {index === titleLines.length - 1 && titleLines.length > 1 ? (
                    <span className="text-gradient-gold gold-shimmer">{line}</span>
                  ) : (
                    line
                  )}
                  {index < titleLines.length - 1 && <br />}
                </span>
              ))
            ) : (
              <>
                Elegância que
                <br />
                <span className="text-gradient-gold gold-shimmer">acompanha você.</span>
              </>
            )}
          </motion.h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="mt-6 max-w-lg text-base leading-relaxed text-stone-mid dark:text-stone-soft md:text-lg"
          >
            {heroSubtitle}
          </motion.p>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.75 }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <Button {...primaryCta}>{primaryText}</Button>
            <Button {...secondaryCta} variant="outline">
              {secondaryText}
            </Button>
            <Link
              to="/register"
              className={cn(
                'inline-flex items-center gap-2 rounded-xl border border-gold/20 bg-white/50 px-4 py-2.5 text-sm font-medium text-gold transition-colors hover:bg-gold/10 hover:border-gold',
                'motion-safe:hover:scale-105 motion-safe:active:scale-95'
              )}
            >
              <UserPlus className="h-4 w-4" strokeWidth={1.75} />
              <span>Criar conta</span>
            </Link>
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.1 }}
            className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 text-[11px] tracking-[0.2em] text-stone-mid uppercase dark:text-stone-soft"
          >
            <span className="flex items-center gap-2">
              <span className="h-px w-8 bg-gold" /> Ouro 18K
            </span>
            <span className="flex items-center gap-2">
              <span className="h-px w-8 bg-gold" /> Banho premium
            </span>
            <span className="flex items-center gap-2">
              <span className="h-px w-8 bg-gold" /> Perfumes exclusivos
            </span>
          </motion.div>
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="relative hidden h-[360px] overflow-hidden rounded-[2rem] border border-gold/15 lg:block"
        >
          <FramedImage
            src={heroImage}
            alt="Joia em destaque da coleção"
            blend
            objectFit="cover"
            priority
            sizes="(min-width: 1024px) 420px, 100vw"
          />

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.4, duration: 1 }}
            className="absolute right-4 bottom-8 rounded-2xl border border-gold/25 bg-white/70 px-5 py-4 backdrop-blur-xl dark:bg-noir-2/70"
          >
            <p className="text-[10px] tracking-[0.25em] text-gold uppercase">Assinatura da marca</p>
            <p className="mt-1 font-display text-lg text-noir dark:text-ivory">{storeConfig.slogan || STORE.slogan}</p>
          </motion.div>
        </motion.div>
      </motion.div>

      <motion.div
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6, duration: 1 }}
        className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-stone-mid md:flex dark:text-stone-soft"
        aria-hidden="true"
      >
        <span className="text-[10px] tracking-[0.3em] uppercase">Role para descobrir</span>
        <motion.span
          animate={reduce ? undefined : { y: [0, 6, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ArrowDown className="h-4 w-4" strokeWidth={1.5} />
        </motion.span>
      </motion.div>
    </section>
  )
}