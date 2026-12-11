export type Produto = {
  id: number
  nome: string
  descricao: string | null
  precoCentavos: number
  estoque: number
}

export type Item = {
  produtoId: number
  quantidade: number
}

export type Compra = {
  id: number
  data: string
  total: number
  itens: {
    nome: string
    quantidade: number
    subtotal: number
  }[]
}

const compras: Compra[] = []
const quantidadesSimuladas = new Map<number, number>()

export async function listarProdutos(): Promise<Produto[]> {
  const resposta = await fetch('/api/produtos', { cache: 'no-store' })

  if (!resposta.ok) {
    throw new Error('Não foi possível carregar os produtos.')
  }

  const produtos: Produto[] = await resposta.json()

  return produtos.map(produto => ({
    ...produto,
    estoque: Math.max(
      0,
      produto.estoque - (quantidadesSimuladas.get(produto.id) ?? 0),
    ),
  }))
}

export async function listarCompras(): Promise<Compra[]> {
  return [...compras]
}

export async function finalizarCompra(carrinho: Item[]): Promise<void> {
  if (carrinho.length === 0) {
    throw new Error('Seu carrinho está vazio.')
  }

  const produtos = await listarProdutos()
  const quantidadePorProduto = new Map<number, number>()

  for (const { produtoId, quantidade } of carrinho) {
    if (!Number.isSafeInteger(quantidade) || quantidade < 1) {
      throw new Error('A quantidade precisa ser um inteiro positivo.')
    }

    const anterior = quantidadePorProduto.get(produtoId) ?? 0
    quantidadePorProduto.set(produtoId, anterior + quantidade)
  }

  const itens = Array.from(quantidadePorProduto, ([produtoId, quantidade]) => {
    const produto = produtos.find(item => item.id === produtoId)

    if (!produto) {
      throw new Error(`Produto ${produtoId} não encontrado.`)
    }

    if (quantidade > produto.estoque) {
      throw new Error(`Estoque insuficiente para ${produto.nome}.`)
    }

    return {
      nome: produto.nome,
      quantidade,
      subtotal: produto.precoCentavos * quantidade,
    }
  })

  for (const [produtoId, quantidade] of quantidadePorProduto) {
    const anterior = quantidadesSimuladas.get(produtoId) ?? 0
    quantidadesSimuladas.set(produtoId, anterior + quantidade)
  }

  compras.unshift({
    id: compras.length + 1,
    data: new Date().toISOString(),
    total: itens.reduce((soma, item) => soma + item.subtotal, 0),
    itens,
  })
}