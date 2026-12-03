# Relatório de QA — BUG-002 (Imagens cortadas ou exibidas incorretamente)

**Projeto:** D:\Semi-Joias  
**Subagente:** QA Engineer  
**Data:** Thu Dec 03 2026  
**Escopo da validação:** 3 arquivos corrigidos pelo DEVELOPER  
**Método:** Revisão de código + análise de layout (não há renderização de imagens reais disponível)

---

## 1. Resumo da validação (Casos de teste)

| Caso | Componente / cenário | Status | Fundamento |
|------|----------------------|--------|------------|
| CT-001 | ProductCard: imagem horizontal (3:2) em container `aspect-[4/5]` + `object-contain` | **APROVADO** | `object-contain` ajusta a imagem preservando proporção; imagem 3:2 cabe na largura do container 4:5 com letterboxing superior/inferior. Nenhum corte. |
| CT-002 | ProductCard: imagem vertical (4:5) em container `aspect-[4/5]` + `object-contain` | **APROVADO** | Proporções idênticas; imagem preenche o container integralmente, sem barras e sem corte. |
| CT-003 | ProductCard: imagem quadrada (1:1) em container `aspect-[4/5]` + `object-contain` | **APROVADO** | Imagem 1:1 é mais larga que o container 4:5 relativa à altura; limitado pela largura, sobra espaço vertical (letterboxing superior/inferior). Nenhum corte. |
| CT-004 | ProductCard: segunda imagem (hover) com `object-contain` | **APROVADO** | Linha 91 usa `object-contain`; comportamento idêntico à imagem principal no hover. |
| CT-005 | ProductPage: imagem principal horizontal com `object-contain` + `aspect-[4/5]` | **APROVADO** | Linha 260: `aspect-[4/5] w-full object-contain`. Imagem inteira visível, sem corte. |
| CT-006 | ProductPage: imagem principal vertical com `object-contain` | **APROVADO** | Mesmo que CT-005; proporção 4:5 preenche o container. |
| CT-007 | ProductPage: thumbnails da galeria com `object-contain` | **APROVADO** | Linha 319: `h-full w-full object-contain` dentro de botões `h-16 w-12 overflow-hidden`. Thumbnails mostram a imagem inteira, sem corte. |
| CT-008 | QuickView: imagem no modal com `object-contain` | **APROVADO** | Linha 81: `object-contain`. Produto inteiro visível, sem corte. (Ver observação sobre `aspect-square` na seção 4.) |
| CT-009 | Layout: cards mantêm alinhamento na grade em diferentes tamanhos de tela | **APROVADO** | Todos os cards usam a mesma proporção `aspect-[4/5]`; `overflow-hidden` mantido; sem unidades fixas de largura na caixa da imagem que causem overflow. |
| CT-010 | Responsividade: mobile (320–768px) vs desktop (1024px+) | **APROVADO** | `sizes` responsivo no ProductCard; `w-full` + proporção fixa em ProductPage e QuickView; nenhuma largura fixa em px que quebre o layout. |

**Resultado dos casos:** 10/10 APROVADO, 0 REPROVADO, 0 NÃO APLICÁVEL.

---

## 2. Arquivos verificados (antes ↔ depois)

### 2.1 `D:\Semi-Joias\app\src\components\product\ProductCard.tsx`

| O que | Antes | Depois | Linha |
|-------|-------|--------|-------|
| Container da imagem | `relative aspect-square overflow-hidden` | `relative aspect-[4/5] overflow-hidden` | 67 |
| Imagem principal | `object-cover` | `object-contain` | 81 |
| Segunda imagem (hover) | `object-cover` | `object-contain` | 91 |

### 2.2 `D:\Semi-Joias\app\src\pages\ProductPage.tsx`

| O que | Antes | Depois | Linha |
|-------|-------|--------|-------|
| Imagem principal | `aspect-[4/5] w-full object-cover` | `aspect-[4/5] w-full object-contain` | 260 |
| Thumbnails da galeria | `h-full w-full object-cover` | `h-full w-full object-contain` | 319 |

> Nota: o diff do ProductPage contém ainda duas alterações **não relacionadas** ao ajuste de `object-fit` (botão mobile `min-w-[0]` e preenchimento do botão WhatsApp `px-3 sm:px-4`). São benignas, não afetam o BUG-002, e uma delas (`min-w-[0]`) até ajuda a evitar overflow no rodapé mobile.

### 2.3 `D:\Semi-Joias\app\src\components\product\QuickView.tsx`

| O que | Antes | Depois | Linha |
|-------|-------|--------|-------|
| Imagem do modal | `aspect-square w-full object-cover` | `aspect-square w-full object-contain` | 81 |

---

## 3. Evidências (código que comprova cada correção)

**grep de `object-(cover\|contain)` em `app/src`** confirma que **nenhum** dos três arquivos alvo retém `object-cover`; todos usam `object-contain`:

```
app/src/components/product/ProductCard.tsx:
  Line 81:  'h-full w-full object-contain ...'                          (imagem principal)
  Line 91:  className="... object-contain ..."                          (segunda imagem/hover)

app/src/pages/ProductPage.tsx:
  Line 260: 'aspect-[4/5] w-full object-contain ...'                    (imagem principal)
  Line 319: className="h-full w-full object-contain"                    (thumbnails)

app/src/components/product/QuickView.tsx:
  Line 81:  className="aspect-square w-full object-contain"             (modal)
```

**`overflow-hidden` preservado** em todos os containers de imagem (não removido, o que quebraria o layout):

- ProductCard container: `relative aspect-[4/5] overflow-hidden` (linha 67)
- ProductPage container principal: `relative overflow-hidden rounded-3xl border hairline` (linha 254)
- ProductPage container dos thumbnails: `h-16 w-12 shrink-0 overflow-hidden rounded-xl border-2` (linha 314)
- QuickView container da imagem: `relative overflow-hidden rounded-2xl` (linha 75)

---

## 4. Falhas encontradas e observações

### Nenhuma falha de corte (cropping) foi encontrada no escopo.
Todos os 10 casos de teste foram aprovados. A troca de `object-cover` → `object-contain` elimina o corte em imagens horizontais, verticais e quadradas em todos os componentes alvo.

### Observações (não bloqueiam a aprovação, mas merecem atenção)

1. **QuickView mantém `aspect-square` na própria tag ``** (linha 81: `aspect-square w-full object-contain`).
   - Com `object-contain` não há **corte**, mas uma foto de produto em retrato (4:5) será exibida dentro de uma caixa 1:1, gerando **pillarboxing (barras laterais)** dentro do modal.
   - Recomendação: avaliar substituir `aspect-square` por `aspect-[4/5]` (ou remover o `aspect-square` e deixar a proporção natural da imagem com `object-contain`) para evitar barras laterais desnecessárias em fotos verticais de joias.

2. **Fora do escopo das 3 correções:** `app/src/components/product/ProductCardShopee.tsx` (linhas 86 e 98) ainda usa `object-cover` e poderia apresentar o mesmo problema de corte. Não está no escopo do BUG-002 conforme definido, mas é candidato a uma correção subsequente se esse componente for exposto ao cliente.

3. A escolha de `contain` vs `cover` respeitou a finalidade de cada componente:
   - Cards/galeria: `contain` apropriado (imagem inteira visível) ✅
   - Imagem principal: `contain` com `aspect-[4/5]` mostra o inteiro com letterboxing — aceitável ✅
   - Thumbnails: `contain` apropriado para pré-visualização ✅
   - QuickView: `contain` apropriado para mostrar o produto inteiro ✅

Nenhum uso de `object-fit: contain` foi aplicado indiscriminadamente; cada um dos três componentes foi avaliado individualmente.

---

## 5. Respostas ao checklist de revisão de código

| # | Pergunta | Resposta |
|---|----------|----------|
| 1 | Nenhum uso de `object-fit: contain` indiscriminado — cada componente avaliado individualmente? | **Sim** |
| 2 | ProductCard: container não é mais `aspect-square` (1:1 rígido)? | **Sim** (agora `aspect-[4/5]`, linha 67) |
| 3 | ProductCard: imagens usam `object-contain`? | **Sim** (linhas 81 e 91) |
| 4 | ProductPage: imagem principal usa `object-contain`? | **Sim** (linha 260) |
| 5 | ProductPage: thumbnails usam `object-contain`? | **Sim** (linha 319) |
| 6 | QuickView: imagem usa `object-contain`? | **Sim** (linha 81) |
| 7 | Nenhum container com `overflow-hidden` foi removido de forma a quebrar layout? | **Sim** (mantido em todos os 4 containers de imagem) |

---

## 6. Status final

**APROVADO**

Todas as correções de `object-cover` → `object-contain` foram implementadas corretamente nos três arquivos do escopo do BUG-002, o container rígido `aspect-square` do ProductCard foi substituído por `aspect-[4/5]`, o `overflow-hidden` foi preservado em todos os containers, e nenhum dos 10 casos de teste apresenta risco de corte de imagem. A única ressalva é o `aspect-square` residual na tag `` do QuickView (observação, não falha de corte).

**Arquivo do relatório:** `D:\Semi-Joias\RELATORIO_QA_BUG-002.md`
