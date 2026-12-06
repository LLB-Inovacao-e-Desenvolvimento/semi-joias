/**
 * Testes do conteudo EXIBIDO pelo storefront a partir da configuracao salva.
 *
 * Este e o lado "publico" do bug: o que o visitante ve na home precisa sair do
 * `homepage` persistido no banco, e nao de texto fixo no componente.
 *
 * Execucao: npm run test:auth -- tests/homepage-content.test.ts
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  DEFAULT_HERO_SUBTITLE,
  DEFAULT_HERO_TITLE,
  HERO_TITLE_PLACEHOLDER,
  resolveCtaLink,
  resolveHeroContent,
  selectActiveBanners,
} from '../src/components/home/homepage-content'

const FALLBACK_IMAGE = 'https://exemplo.com/hero.jpg'

describe('resolveHeroContent', () => {
  it('usa titulo, subtitulo, CTAs e imagem configurados', () => {
    const content = resolveHeroContent(
      {
        title: 'Titulo Salvo No Banco',
        subtitle: 'Subtitulo Salvo No Banco',
        ctaPrimary: { text: 'Comprar Agora', link: '/catalogo' },
        ctaSecondary: { text: 'Ver Novidades', link: '/novidades' },
        image: 'data:image/png;base64,HERO',
      },
      FALLBACK_IMAGE,
    )

    assert.equal(content.title, 'Titulo Salvo No Banco')
    assert.equal(content.hasCustomTitle, true)
    assert.deepEqual(content.titleLines, ['Titulo Salvo No Banco'])
    assert.equal(content.subtitle, 'Subtitulo Salvo No Banco')
    assert.equal(content.primary.text, 'Comprar Agora')
    assert.equal(content.primary.link, '/catalogo')
    assert.equal(content.primary.external, false)
    assert.equal(content.secondary.text, 'Ver Novidades')
    assert.equal(content.secondary.link, '/novidades')
    assert.equal(content.image, 'data:image/png;base64,HERO')
  })

  it('quebra o titulo em linhas e destaca a ultima', () => {
    const content = resolveHeroContent({ title: 'Primeira linha\nSegunda linha' }, FALLBACK_IMAGE)

    assert.deepEqual(content.titleLines, ['Primeira linha', 'Segunda linha'])
    assert.equal(content.hasCustomTitle, true)
  })

  it('nao deixa o placeholder nem o titulo padrao vazar como texto customizado', () => {
    const placeholder = resolveHeroContent({ title: HERO_TITLE_PLACEHOLDER }, FALLBACK_IMAGE)
    assert.equal(placeholder.hasCustomTitle, false)
    assert.equal(placeholder.title, DEFAULT_HERO_TITLE)
    assert.deepEqual(placeholder.titleLines, [])

    const padrao = resolveHeroContent({ title: DEFAULT_HERO_TITLE }, FALLBACK_IMAGE)
    assert.equal(padrao.hasCustomTitle, false)
  })

  it('mantem o subtitulo institucional quando o subtitulo salvo e o padrao antigo', () => {
    const content = resolveHeroContent(
      { title: 'Qualquer', subtitle: DEFAULT_HERO_TITLE },
      FALLBACK_IMAGE,
    )
    assert.equal(content.subtitle, DEFAULT_HERO_SUBTITLE)
  })

  it('usa a imagem padrao quando o admin nao enviou imagem', () => {
    const content = resolveHeroContent({ title: 'Qualquer', image: '' }, FALLBACK_IMAGE)
    assert.equal(content.image, FALLBACK_IMAGE)
  })

  it('aceita link externo e sinaliza para abrir em nova aba', () => {
    const content = resolveHeroContent(
      { title: 'Qualquer', ctaPrimary: { text: 'Ir', link: 'https://exemplo.com/oferta' } },
      FALLBACK_IMAGE,
    )
    assert.equal(content.primary.link, 'https://exemplo.com/oferta')
    assert.equal(content.primary.external, true)
  })
})

describe('resolveCtaLink', () => {
  it('bloqueia esquemas perigosos e usa o fallback', () => {
    assert.equal(resolveCtaLink('javascript:alert(1)', '/catalogo'), '/catalogo')
    assert.equal(resolveCtaLink('data:text/html;base64,AAA', '/catalogo'), '/catalogo')
    assert.equal(resolveCtaLink('vbscript:msgbox', '/catalogo'), '/catalogo')
    assert.equal(resolveCtaLink('', '/catalogo'), '/catalogo')
    assert.equal(resolveCtaLink(undefined, '/catalogo'), '/catalogo')
  })

  it('aceita caminho interno, http(s), mailto e tel', () => {
    assert.equal(resolveCtaLink('/catalogo', '/x'), '/catalogo')
    assert.equal(resolveCtaLink('https://exemplo.com', '/x'), 'https://exemplo.com')
    assert.equal(resolveCtaLink('http://exemplo.com', '/x'), 'http://exemplo.com')
    assert.equal(resolveCtaLink('mailto:loja@exemplo.com', '/x'), 'mailto:loja@exemplo.com')
    assert.equal(resolveCtaLink('tel:+5511999999999', '/x'), 'tel:+5511999999999')
  })
})

describe('selectActiveBanners', () => {
  const banner = (over: Partial<{ id: string; image: string; link: string; alt: string; enabled: boolean; order: number }>) => ({
    id: 'b1', image: 'data:image/png;base64,AAA', link: '/catalogo', alt: 'Banner', enabled: true, order: 0, ...over,
  })

  it('mantem apenas banners ativos com imagem, na ordem configurada', () => {
    const active = selectActiveBanners([
      banner({ id: 'b2', order: 2 }),
      banner({ id: 'off', enabled: false, order: 1 }),
      banner({ id: 'sem-imagem', image: '', order: 0 }),
      banner({ id: 'b1', order: 1 }),
    ])

    assert.deepEqual(active.map((b) => b.id), ['b1', 'b2'])
  })

  it('devolve lista vazia quando nao ha banners', () => {
    assert.deepEqual(selectActiveBanners([]), [])
    assert.deepEqual(selectActiveBanners(undefined), [])
  })
})
