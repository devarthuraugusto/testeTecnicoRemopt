export type Produto = {
  id: number
  nome: string
  descricao: string | null
  precoCentavos: number
  estoque: number
}
export type Item = { produtoId: number; quantidade: number }
export type Compra = { id: number; data: string; total: number; itens: { nome: string; quantidade: number; subtotal: number }[] }

const produtos: Produto[] = [
  { id: 1, nome: 'Bola de Futebol', descricao: 'Bola de futebol de campo', precoCentavos: 8990, estoque: 160 },
  { id: 2, nome: 'Bola de Basquete', descricao: 'Bola de basquete', precoCentavos: 9990, estoque: 85 },
  { id: 3, nome: 'Bola de Vôlei', descricao: 'Bola de vôlei', precoCentavos: 7990, estoque: 23 },
  { id: 4, nome: 'Bola de Futebol Americano', descricao: 'Bola de futebol americano', precoCentavos: 18000, estoque: 15 },
  { id: 5, nome: 'Bola de Ping Pong', descricao: 'Bola de ping pong', precoCentavos: 1000, estoque: 300 },
  { id: 6, nome: 'Bola de Tênis', descricao: 'Bola de tênis', precoCentavos: 4490, estoque: 75 },
  { id: 7, nome: 'Bola de Baseball', descricao: 'Bola de baseball', precoCentavos: 5990, estoque: 12 },
  { id: 8, nome: 'Bola de Boliche', descricao: 'Bola de boliche', precoCentavos: 20000, estoque: 1 },
  { id: 9, nome: 'Bola de Futevôlei', descricao: 'Bola de futevôlei', precoCentavos: 11990, estoque: 0 },
  { id: 10, nome: 'Bola de Futsal', descricao: 'Bola de futsal', precoCentavos: 7490, estoque: 2 }
]
const compras: Compra[] = []

export async function listarProdutos() {
  return produtos.map(produto => ({ ...produto }))
}

export async function listarCompras() {
  return [...compras]
}

export async function finalizarCompra(carrinho: Item[]) {
  if (!carrinho.length) throw new Error('Seu carrinho está vazio.')
  const linhas = carrinho.map(({ produtoId, quantidade }) => {
    const produto = produtos.find(p => p.id === produtoId)
    if (!produto || !Number.isInteger(quantidade) || quantidade < 1 || quantidade > produto.estoque)
      throw new Error('Quantidade indisponível para ' + (produto?.nome ?? 'este produto') + '.')
    return { produto, quantidade }
  })
  const itens = linhas.map(({ produto, quantidade }) => ({
    nome: produto.nome, quantidade, subtotal: produto.precoCentavos * quantidade
  }))
  for (const { produto, quantidade } of linhas) produto.estoque -= quantidade
  compras.unshift({ id: compras.length + 1, data: new Date().toISOString(),
    total: itens.reduce((soma, item) => soma + item.subtotal, 0), itens })
}
