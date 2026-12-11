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

type PedidoAPI = {
  id: number
  data: string
  totalCentavos: number
  itens: {
    quantidade: number
    precoUnitarioCentavos: number
    produto: {
      nome: string
    }
  }[]
}
export async function listarProdutos(): Promise<Produto[]> {
  const resposta = await fetch('/api/produtos', { cache: 'no-store' })

  if (!resposta.ok) {
    throw new Error('Não foi possível carregar os produtos.')
  }

  return resposta.json()
}

export async function listarCompras(): Promise<Compra[]> {
  const resposta = await fetch('/api/pedidos', {
    cache: 'no-store',
  })

  if (!resposta.ok) {
    throw new Error('Não foi possível carregar os pedidos.')
  }

  const pedidos: PedidoAPI[] = await resposta.json()

  return pedidos.map(pedido => ({
    id: pedido.id,
    data: pedido.data,
    total: pedido.totalCentavos,
    itens: pedido.itens.map(item => ({
      nome: item.produto.nome,
      quantidade: item.quantidade,
      subtotal: item.quantidade * item.precoUnitarioCentavos,
    })),
  }))
}

export class ErroPedido extends Error {
  constructor(public readonly status: number, mensagem: string) {
    super(mensagem)
  }
}

export async function finalizarCompra(carrinho: Item[]): Promise<void> {
  const resposta = await fetch('/api/pedidos', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ items: carrinho }),
  })

  if (!resposta.ok) {
  const erro = await resposta.json().catch(() => null)

  throw new ErroPedido(
    resposta.status,
    erro?.error ?? 'Não foi possível finalizar o pedido.',
  )
}
}