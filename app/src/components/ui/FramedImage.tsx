import type { ImageFocus } from '@/lib/image-focus'
import { focusToStyle, normalizeImageFocus } from '@/lib/image-focus'
import { cn } from '@/utils/cn'

interface FramedImageProps {
  src: string
  alt: string
  /** Segunda foto exibida no hover (opcional). */
  secondarySrc?: string
  /** Enquadramento persistido do produto. */
  focus?: ImageFocus | unknown
  sizes?: string
  srcSet?: string
  /** Classe do container (o formato/aspect ratio fica por conta de quem usa). */
  className?: string
  /** Classe aplicada as duas <img> principais (ex.: cursor/zoom). */
  imgClassName?: string
  objectFit?: 'contain' | 'cover'
  priority?: boolean
  /**
   * Liga o tratamento de integracao com o fundo: copia desfocada da propria
   * foto nas extremidades + vinheta que dissolve a borda no card (claro e
   * escuro). Nao altera a foto nitida.
   */
  blend?: boolean
  /** Desativa a troca para a segunda foto no hover. */
  hoverSwap?: boolean
}

export function FramedImage({
  src,
  alt,
  secondarySrc,
  focus,
  sizes,
  srcSet,
  className,
  imgClassName,
  objectFit = 'contain',
  priority = false,
  blend = false,
  hoverSwap = true,
}: FramedImageProps) {
  const safeFocus = normalizeImageFocus(focus)
  const fit = objectFit === 'cover' ? 'object-cover' : 'object-contain'
  const showSecond = Boolean(secondarySrc) && hoverSwap

  return (
    <div
      className={cn(
        'relative h-full w-full overflow-hidden',
        blend && 'product-media-surface',
        className,
      )}
    >
      {blend && (
        <>
          {/* Copia desfocada da foto: preenche as sobras do object-contain e
              dissolve a borda da imagem no fundo do card, sem tocar na foto real. */}
          <img
            src={src}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            draggable={false}
            className="product-media-glow"
          />
          <div className="product-media-fade pointer-events-none absolute inset-0" aria-hidden="true" />
        </>
      )}

      <div className="absolute inset-0" style={focusToStyle(safeFocus)}>
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          draggable={false}
          srcSet={srcSet}
          sizes={sizes}
          className={cn(
            'h-full w-full transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]',
            fit,
            blend && 'product-media-feather',
            showSecond && 'group-hover:scale-[1.04] group-hover:opacity-0',
            imgClassName,
          )}
        />
      </div>

      {/* A segunda foto fica FORA do wrapper de enquadramento: o pan/zoom do
          produto pertence a capa. Aplicar o mesmo recorte na foto de hover
          poderia cortar uma composicao diferente. */}
      {showSecond && (
        <img
          src={secondarySrc}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          draggable={false}
          className={cn(
            'absolute inset-0 h-full w-full opacity-0 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.04] group-hover:opacity-100',
            fit,
            blend && 'product-media-feather',
            imgClassName,
          )}
        />
      )}
    </div>
  )
}
