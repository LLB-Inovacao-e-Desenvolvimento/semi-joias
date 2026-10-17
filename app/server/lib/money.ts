/**
 * Conversao monetaria na borda da API.
 *
 * Contrato interno (banco, `src/db/schema.ts`): preco e centavos, `integer`,
 * exato. Contrato externo (formulario admin, catalogo publico, mock legado de
 * `src/data/products.ts`): reais, `number` decimal ("149.90").
 *
 * A conversao acontece APENAS aqui, nas duas direcoes, nos handlers de
 * `api/admin/products.ts` (escrita) e `api/products.ts` (leitura). Nenhum
 * outro modulo do servidor deve multiplicar/dividir por 100: se surgir um
 * segundo ponto de conversao, os dois podem divergir em arredondamento e o
 * preco exibido deixa de ser o preco cobrado.
 */

export class MoneyError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'MoneyError'
  }
}

/** Teto defensivo: R$ 9.999.999,99. Protege o `integer` de overflow. */
const MAX_REAIS = 9_999_999.99

/**
 * Reais (contrato externo) -> centavos (contrato do banco).
 *
 * Lanca `MoneyError` para entrada invalida: NaN, infinito, negativo ou acima
 * do teto. A validacao de contorno (zod) ja rejeita negativos; esta funcao e
 * a ultima linha, porque e ela que escreve na coluna `integer`.
 *
 * `Math.round` e a regra de arredondamento oficial: "149.9" -> 14990,
 * "0.001" -> 0. A alternativa === rejeitar mais de 2 casas decimais quebraria
 * o formulario atual, que envia o que `parseFloat` devolve.
 */
export function reaisToCents(value: number): number {
  if (!Number.isFinite(value)) {
    throw new MoneyError('Preco deve ser um numero finito.')
  }
  if (value < 0) {
    throw new MoneyError('Preco nao pode ser negativo.')
  }
  if (value > MAX_REAIS) {
    throw new MoneyError('Preco acima do maximo suportado.')
  }
  return Math.round(value * 100)
}

/**
 * Centavos (banco) -> reais (contrato externo).
 *
 * O resultado tem no maximo 2 casas decimais: divisao de inteiro por 100 e
 * exata em binario para todos os valores ate o teto (14990 / 100 === 149.9).
 */
export function centsToReais(cents: number): number {
  if (!Number.isSafeInteger(cents)) {
    throw new MoneyError('Preco em centavos deve ser inteiro seguro.')
  }
  return cents / 100
}
