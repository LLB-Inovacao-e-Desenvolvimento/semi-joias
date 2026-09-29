# Plano de Ação — Profissionalização do Catálogo

> Aplicação: `joias/app` · Base: `doc/prd-joias.md` · Fase atual: visualização real do produto
> Objetivos: fotos reais de produtos otimizadas, 3D interativo por produto, descrições ricas, polimento profissional

---

## Fase 1 — Imagens reais e otimizadas

### 1.1 Trocar placeholders genéricos por fotos reais de produtos
- Substituir `picsum.photos` (fotos aleatórias) por **fotos reais de joias/semi joias/perfumes**:
  - **LoremFlickr** (`loremflickr.com/800/1000/anel?lock=N`) → foto real por tag com `lock` fixo por produto (estável entre reloads)
  - **Unsplash direto** (`images.unsplash.com/photo-XXXX?w=..&q=..&fm=webp&fit=crop`) → fotos curadas de joias/perfumes para hero, categorias e seções
- Mapear cada produto → tag/lock correspondente (aneis, aliancas, brincos, colares, pulseiras, pingentes, perfumes)
- Criar `src/data/images.ts` com as URLs centrais (uma fonte, fácil de trocar depois pelas fotos reais da loja)

### 1.2 Reduzir o peso de todas as imagens
- **Resize na origem** (parâmetros de URL) — nunca baixar 800x1000 para exibir 400px:
  - Cards/thumbnails: `400x500` · Página do produto: `800x1000` · Hero: `1600x~1000`
- **WebP/AVIF** via `fm=webp` (Unsplash) — ~60–70% menor que JPEG
- **Qualidade 60–75** (`q=60`) — o suficiente para fotos, sem artefatos visíveis
- **`srcset` + `sizes`** em todos os `<img>` (ProductCard, ProductPage, QuickView, CartDrawer, hero, categorias, busca)
- **Lazy loading** já implementado → manter; adicionar `fetchpriority="high"` na imagem do hero
- **Blur-up**: fundo `bg-gold/5` com fade no load (evita flash branco)
- Estimativa: payload de imagem cai de ~200–300 KB para ~30–60 KB por foto

### 1.3 Imagens-chave
- Hero: foto real de anel/colar em cenário escuro + dourado
- Categorias (joias, semi-joias, perfumes): 3 fotos reais representativas
- Seções (Mais vendidos, Novidades, Ofertas): usam as fotos dos produtos

---

## Fase 2 — Efeitos 3D por produto (o "produto de verdade")

### 2.1 Viewer 3D na página do produto
- Novo componente `Product3DViewer` (lazy, chunk `three` já separado)
- **Turntable real**: rotação automática 360° lenta + arrastar para girar + zoom (OrbitControls + autoRotate)
- Alternância com a galeria 2D: botão "Ver em 3D" abre o viewer em tela cheia (modal) com backdrop escuro de estúdio

### 2.2 Modelos procedurais por tipo de produto (sem assets externos)
- `createProductModel(product)` → geometria conforme subcategoria:
  - **Anel**: torus achatado + gema (transmission + brilho)
  - **Alianças**: par de torus entrelaçados
  - **Brincos**: argolas ou gota + fecho
  - **Colar**: correntinha (curve + TubeGeometry) + pingente
  - **Pulseira**: torus aberto com acabamento
  - **Perfume**: corpo cilíndrico/vidro com `transmission` (transparência real), tampa metálica, "líquido" dourado
- Config por categoria em `src/components/three/config.ts` (cores, metalness, roughness)

### 2.3 Materiais realistas
- Ouro: `#D4AF37`, metalness 0.95, roughness 0.15 (3D do hero já usa — reutilizar)
- Zircônia/pedras: `meshPhysicalMaterial` com transmission 0.8 + envMapIntensity
- Perfume: vidro com transmission 0.9 + rótulo com `meshStandardMaterial`
- Luzes: `Environment` preset `studio` (drei) + luz de anel dourada + ContactShadows

### 2.4 Performance e fallback
- Lazy-load do viewer (só quando o usuário clicar)
- Detecção de dispositivo fraco (função `isWeakDevice` já existe) → mostrar apenas galeria 2D
- `prefers-reduced-motion` → viewer estático, sem autoRotate
- Limitar dpr `[1, 1.75]`, desligar sombras quando desnecessário

### 2.5 Hero
- Manter cena atual; refinar ouro com `Environment` para brilho mais real

---

## Fase 3 — Descrições ricas e reais

### 3.1 Dados
- Novo campo `richDescription` (2–3 parágrafos de storytelling editorial, tom luxo)
- Novo campo `benefits` (3–5 bullets: características que vendem)
- `details` já existem por categoria → completar todas (joias: material/quilates/peso/dimensões/pedras · semi: banho/cor/pedras · perfume: família olfativa, notas de saída/coração/fundo, concentração, volume)
- **Regra do PRD mantida**: valores de exemplo claramente demonstrativos e centralizados para troca fácil com os dados reais da loja

### 3.2 UI — página do produto
- Abas/accordion: **Descrição** (storytelling) · **Especificações** (tabela limpa) · **Cuidados e Entrega**
- Layout editorial: título, parágrafo de abertura maior (lead), bullets de benefícios com ícones dourados
- FAQ curto (envio, garantia, troca) via `config/store.ts`

### 3.3 SEO
- `meta description` por produto (richDescription truncada)
- JSON-LD `Product` (nome, preço, imagem, sku, avaliação opcional)
- `og:image` por produto

---

## Fase 4 — Polimento profissional

1. Hero com foto real + 3D sobrepostos, gradiente dourado
2. `og:` tags completas por página (título, descrição, imagem)
3. Favicon/logo refinado (anel dourado em fundo escuro — já existe SVG base)
4. Microinterações: hover dourado consistente, transições de página suaves
5. Estados vazios (busca sem resultado, carrinho vazio) com ilustração + CTA

---

## Fase 5 — Verificação

1. `npx tsc -b` limpo
2. `npm run build` sem warnings novos (verificar tamanho do chunk three)
3. `npm run lint` (oxlint) limpo
4. Dev server: validar rotas `/produto/*`, `/catalogo`, `/joias`, `/semi-joias`, `/perfumes`
5. Teste manual: abrir produto → galeria → 3D (girar/zoom) → carrinho → WhatsApp
6. Lighthouse básico (performance de imagens)

---

## Ordem de execução

1. ⏳ `src/data/images.ts` + trocar picsum → fotos reais (Fase 1.1)
2. ⏳ srcset/sizes/q/webp em todos os `<img>` (Fase 1.2)
3. ⏳ Hero + categorias com fotos reais (Fase 1.3)
4. ⏳ `Product3DViewer` + modelos por tipo (Fase 2)
5. ⏳ `richDescription` + `benefits` + UI de abas (Fase 3)
6. ⏳ SEO (meta/JSON-LD/og) (Fase 3.3)
7. ⏳ Polimento (Fase 4)
8. ⏳ Verificação completa (Fase 5)