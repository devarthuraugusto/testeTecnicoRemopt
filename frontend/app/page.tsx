'use client'

import { useEffect, useState } from 'react'
import { Alert, Button, TextField } from '@mui/material'
import {
  finalizarCompra,
  listarCompras,
  listarProdutos,
  ErroPedido,
  type Compra,
  type Produto,
} from '../lib/mercado'

const moeda = (centavos: number) =>
  (centavos / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })

const figuras: Record<number, string> = {
  1: '⚽',
  2: '🏀',
  3: '🏐',
  4: '🏈',
  5: '🏓',
  6: '🎾',
  7: '⚾',
  8: '🎳',
  9: '⚽',
  10: '⚽',
}

export default function LojaEsportiva() {
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [compras, setCompras] = useState<Compra[]>([])
  const [carrinho, setCarrinho] = useState<Record<number, number>>({})
  const [busca, setBusca] = useState('')
  const [historico, setHistorico] = useState(false)
  const [ocupado, setOcupado] = useState(true)
  const [aviso, setAviso] = useState('')
  const [erro, setErro] = useState('')

  async function atualizar() {
    const [lista, pedidos] = await Promise.all([
      listarProdutos(),
      listarCompras(),
    ])
    setProdutos(lista)
    setCompras(pedidos)
  }

  useEffect(() => {
    atualizar()
      .catch(() => setErro('Falha ao carregar o mercado.'))
      .finally(() => setOcupado(false))
  }, [])

  function alterar(produto: Produto, delta: number) {
    setAviso('')
    setCarrinho(atual => ({
      ...atual,
      [produto.id]: Math.min(
        produto.estoque,
        Math.max(0, (atual[produto.id] || 0) + delta),
      ),
    }))
  }

  const itens = produtos.filter(produto => carrinho[produto.id] > 0)
  const estoqueInsuficiente = itens.some(produto => carrinho[produto.id] > produto.estoque)
  const total = itens.reduce(
    (soma, produto) =>
      soma + produto.precoCentavos * carrinho[produto.id],
    0,
  )

  async function comprar() {
    setOcupado(true)
    setErro('')

    try {
      await finalizarCompra(
        itens.map(produto => ({
          produtoId: produto.id,
          quantidade: carrinho[produto.id],
        })),
      )
      setCarrinho({})
      setAviso('Pedido confirmado!')
      await atualizar()
    } catch (e) {
      setErro(
        e instanceof Error ? e.message : 'Falha ao finalizar a compra.',
      )

      if (e instanceof ErroPedido && e.status === 409) {
        try {
          const produtosAtualizados = await listarProdutos()
          setProdutos(produtosAtualizados)
        } catch {
          setErro(
            `${e.message} Recarregue a página para atualizar o estoque.`,
          )
        }
      }
    } finally {
      setOcupado(false)
    }
  }

  function controle(produto: Produto) {
    return (
      <div className="controle">
        <button
          disabled={ocupado}
          aria-label={'Diminuir ' + produto.nome}
          onClick={() => alterar(produto, -1)}
        >
          −
        </button>
        <b>{carrinho[produto.id]}</b>
        <button
          aria-label={'Aumentar ' + produto.nome}
          disabled={ocupado || carrinho[produto.id] >= produto.estoque}
          onClick={() => alterar(produto, 1)}
        >
          +
        </button>
      </div>
    )
  }

  const termoBusca = busca.trim().toLocaleLowerCase()
  const visiveis = produtos.filter(produto =>
    `${produto.nome} ${produto.descricao ?? ''}`
      .toLocaleLowerCase()
      .includes(termoBusca),
  )

  return (
    <>
      <header>
        <a
          className="marca"
          href="#"
          aria-label="Remopt Esportes, início"
        >
          <span aria-hidden="true">R</span> REMOPT <small>ESPORTES</small>
        </a>
        <nav aria-label="Navegação principal">
          {['Produtos', 'Pedidos'].map((nome, indice) => (
            <button
              key={nome}
              aria-pressed={historico === Boolean(indice)}
              onClick={() => setHistorico(Boolean(indice))}
            >
              {nome}
            </button>
          ))}
        </nav>
      </header>

      <main>
        <section className="faixa">
          <div>
            <small>EQUIPAMENTOS PARA TODOS OS JOGOS</small>
            <h1>{historico ? 'Seus pedidos' : 'Entre em campo.'}</h1>
            <p>
              {historico
                ? 'Acompanhe suas compras de materiais esportivos.'
                : 'Bolas para treinar, competir e se divertir.'}
            </p>
          </div>
          <span aria-hidden="true">🏆</span>
        </section>

        {erro && <Alert severity="error">{erro}</Alert>}
        {aviso && <Alert severity="success">{aviso}</Alert>}

        {historico ? (
          <section className="historico">
            <h2>Histórico de pedidos</h2>
            {!compras.length && (
              <p>Nenhum pedido registrado.</p>
            )}
            {compras.map(compra => (
              <article className="pedido" key={compra.id}>
                <h3>
                  Compra #{compra.id} · {moeda(compra.total)}
                </h3>
                <time>
                  {new Date(compra.data).toLocaleString('pt-BR')}
                </time>
                {compra.itens.map(item => (
                  <p key={item.nome}>
                    {item.quantidade} × {item.nome} · {moeda(item.subtotal)}
                  </p>
                ))}
              </article>
            ))}
          </section>
        ) : (
          <div className="colunas">
            <section>
              <div className="filtros">
                <div>
                  <small className="sobretitulo">CATÁLOGO</small>
                  <h2>Materiais esportivos</h2>
                </div>
                <TextField
                  size="small"
                  label="Buscar material"
                  value={busca}
                  onChange={evento => setBusca(evento.target.value)}
                />
              </div>

              {!visiveis.length && (
                <p>
                  {ocupado
                    ? 'Carregando…'
                    : 'Nenhum produto encontrado.'}
                </p>
              )}

              <div className="grade">
                {visiveis.map(produto => (
                  <article className="card" key={produto.id}>
                    <div
                      className={'foto tom' + (produto.id % 4)}
                      aria-hidden="true"
                    >
                      <span>{figuras[produto.id] ?? '🏅'}</span>
                      <small>
                        {produto.estoque ? 'EM ESTOQUE' : 'ESGOTADO'}
                      </small>
                    </div>
                    <div className="dados">
                      <h3>{produto.nome}</h3>
                      <p className="descricao">{produto.descricao}</p>
                      <small
                        className={
                          produto.estoque ? 'disponivel' : 'indisponivel'
                        }
                      >
                        {produto.estoque
                          ? `${produto.estoque} disponíveis`
                          : 'Sem estoque'}
                      </small>
                      <strong>{moeda(produto.precoCentavos)}</strong>
                      {carrinho[produto.id] ? (
                        controle(produto)
                      ) : (
                        <Button
                          variant="outlined"
                          disabled={ocupado || !produto.estoque}
                          onClick={() => alterar(produto, 1)}
                        >
                          Adicionar
                        </Button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <aside>
              <small className="sobretitulo">SEU PEDIDO</small>
              <h2>Sua sacola</h2>
              {!itens.length && (
                <p>Adicione um material esportivo para começar.</p>
              )}
              {itens.map(produto => (
                <div className="linha" key={produto.id}>
                  <b>{produto.nome}</b>
                  <p>
                    {carrinho[produto.id]} × {moeda(produto.precoCentavos)} ={' '}
                    {moeda(carrinho[produto.id] * produto.precoCentavos)}
                  </p>
                  {controle(produto)}
                  {carrinho[produto.id] > produto.estoque && (
                    <p role="alert">Ajuste a quantidade. Estoque disponível: {produto.estoque}.</p>
                  )}
                  <button
                    disabled={ocupado}
                    onClick={() =>
                      alterar(produto, -carrinho[produto.id])
                    }
                  >
                    Remover
                  </button>
                </div>
              ))}
              <div className="total">
                Total <b>{moeda(total)}</b>
              </div>
              <Button
                fullWidth
                variant="contained"
                disabled={ocupado || !itens.length || estoqueInsuficiente}
                onClick={comprar}
              >
                Finalizar pedido
              </Button>
            </aside>
          </div>
        )}
      </main>
    </>
  )
}
