import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Star } from 'lucide-react'
import type { Product } from '@/types'
import { useReviewsStore } from '@/stores/reviews'
import { cn } from '@/utils/cn'
import { Stars } from '../ui/Stars'

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })

export function ReviewsSection({ product }: { product: Product }) {
  const { getFor, averageFor, add } = useReviewsStore()
  const reduce = useReducedMotion()
  const reviews = getFor(product.id)
  const { avg, count } = averageFor(product.id)

  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [name, setName] = useState('')
  const [comment, setComment] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (rating === 0) return
    add(product.id, { name: name.trim() || 'Cliente', rating, comment: comment.trim() })
    setRating(0)
    setHover(0)
    setName('')
    setComment('')
  }

  return (
    <section id="avaliacoes" className="mt-16 scroll-mt-28" aria-labelledby="avaliacoes-title">
      <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
        <div>
          <h2 id="avaliacoes-title" className="font-display text-2xl font-medium text-noir dark:text-ivory">
            Avaliações
          </h2>
          {count > 0 ? (
            <div className="mt-4 flex items-center gap-3">
              <span className="font-display text-5xl font-semibold text-gradient-gold">
                {avg.toFixed(1)}
              </span>
              <div>
                <Stars value={avg} starClass="h-4 w-4" />
                <p className="mt-1 text-xs text-stone-mid">
                  {count} {count === 1 ? 'avaliação' : 'avaliações'}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-stone-mid">Seja o primeiro a avaliar este produto.</p>
          )}
        </div>

        <div>
          <form
            onSubmit={submit}
            className="rounded-2xl border hairline bg-white/50 p-5 dark:bg-noir-2/50"
          >
            <div className="flex flex-wrap items-center gap-4">
              <div
                className="flex items-center gap-1"
                role="radiogroup"
                aria-label="Sua nota"
              >
                {Array.from({ length: 5 }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={rating === i + 1}
                    aria-label={`${i + 1} estrelas`}
                    onMouseEnter={() => setHover(i + 1)}
                    onMouseLeave={() => setHover(0)}
                    onClick={() => setRating(i + 1)}
                    className="p-0.5 transition-transform hover:scale-110"
                  >
                    <Star
                      className={cn(
                        'h-6 w-6 transition-colors',
                        (hover || rating) > i ? 'fill-gold text-gold' : 'text-stone-mid/40',
                      )}
                      strokeWidth={1.5}
                    />
                  </button>
                ))}
              </div>
              <p className="text-xs text-stone-mid">
                {rating === 0 ? 'Toque para dar sua nota' : `Você avaliou com ${rating} estrela(s)`}
              </p>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Seu nome (opcional)"
                aria-label="Seu nome"
                className="input-lux"
              />
              <input
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Conte o que achou do produto (opcional)"
                aria-label="Seu comentário"
                className="input-lux"
              />
            </div>

            <button
              type="submit"
              disabled={rating === 0}
              className="btn-gold mt-4 disabled:opacity-40"
            >
              Enviar avaliação
            </button>
          </form>

          <div className="mt-6 space-y-4">
            {reviews.length === 0 && (
              <p className="rounded-2xl border border-dashed hairline p-6 text-center text-sm text-stone-mid">
                Nenhuma avaliação ainda. Sua opinião ajuda outros clientes a escolherem com confiança.
              </p>
            )}
            {reviews.map((r, i) => (
              <motion.article
                key={r.id}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-2xl border hairline bg-white/50 p-5 dark:bg-noir-2/50"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold/10 font-display text-sm font-semibold text-gold">
                      {r.name.charAt(0).toUpperCase()}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-noir dark:text-ivory">{r.name}</p>
                      <p className="text-[11px] text-stone-mid">{formatDate(r.date)}</p>
                    </div>
                  </div>
                  <Stars value={r.rating} />
                </div>
                {r.comment && (
                  <p className="mt-3 text-sm leading-relaxed text-stone-mid dark:text-stone-soft">
                    {r.comment}
                  </p>
                )}
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}