import { test, before, after, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import pg from 'pg'

const database = 'remopt_test_' + randomUUID().replaceAll('-', '')
let admin, sequelize, server, Produto, Pedido, ItemPedido, url
let disponivel, esgotado, ultima
let created = false

before(async () => {
  const connection = new URL(process.env.DATABASE_URL)
  admin = new pg.Client({ connectionString: connection.href })
  await admin.connect()
  await admin.query('CREATE DATABASE ' + database)
  created = true
  connection.pathname = '/' + database
  connection.search = ''
  process.env.DATABASE_URL = connection.href

  // Os modelos abrem a conexão ao serem importados.
  const { app } = await import('./dist/server.js')
  const config = await import('./dist/config/database.js')
  sequelize = config.sequelize
  assert.equal(sequelize.getDatabaseName(), database)
  await sequelize.sync()
  Produto = sequelize.models.Produto
  Pedido = sequelize.models.Pedido
  ItemPedido = sequelize.models.ItemPedido

  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  url = 'http://127.0.0.1:' + server.address().port
})

after(async () => {
  try {
    if (server?.listening) {
      await new Promise(resolve => server.close(resolve))
    }
    await sequelize?.close()
    if (created) await admin.query('DROP DATABASE ' + database)
  } finally {
    await admin?.end()
  }
})

beforeEach(async () => {
  await ItemPedido.destroy({ where: {} })
  await Pedido.destroy({ where: {} })
  await Produto.destroy({ where: {} })
  disponivel = await Produto.create({ nome: 'Futebol', precoCentavos: 10, estoque: 5 })
  esgotado = await Produto.create({ nome: 'Vôlei', precoCentavos: 50, estoque: 0 })
  ultima = await Produto.create({ nome: 'Boliche', precoCentavos: 20, estoque: 1 })
})

function item(produto, quantidade = 1) {
  return { produtoId: produto.id, quantidade }
}

async function comprar(items) {
  const resposta = await fetch(url + '/pedidos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
    signal: AbortSignal.timeout(10000),
  })
  return { status: resposta.status, dados: await resposta.json() }
}

async function verificarRecusa() {
  assert.equal(await Pedido.count(), 0)
  assert.equal(await ItemPedido.count(), 0)
  assert.equal((await disponivel.reload()).estoque, 5)
  assert.equal((await esgotado.reload()).estoque, 0)
  assert.equal((await ultima.reload()).estoque, 1)
}

test('usa preços do banco, soma em centavos e registra os itens no histórico', async () => {
  const { status, dados } = await comprar([{ ...item(disponivel), precoCentavos: 999 }, item(ultima)])
  assert.equal(status, 201)
  assert.equal(dados.totalCentavos, 30)
  assert.equal((await disponivel.reload()).estoque, 4)
  assert.equal((await ultima.reload()).estoque, 0)
  await disponivel.update({ precoCentavos: 500 })
  const resposta = await fetch(url + '/pedidos')
  assert.equal(resposta.status, 200)
  const historico = await resposta.json()
  assert.equal(historico.length, 1)
  const pedido = historico[0]
  assert.equal(pedido.id, dados.id)
  assert.ok(Number.isFinite(Date.parse(pedido.data)))
  assert.equal(pedido.totalCentavos, 30)
  assert.equal(pedido.itens.length, 2)
  const linha = pedido.itens.find(i => i.produtoId === disponivel.id)
  assert.equal(linha.produto.nome, 'Futebol')
  assert.equal(linha.precoUnitarioCentavos, 10)
  assert.equal(linha.quantidade, 1)
})

test('desfaz o desconto do primeiro item quando o segundo está esgotado', async () => {
  const { status, dados } = await comprar([item(disponivel, 2), item(esgotado)])
  assert.equal(status, 409)
  assert.match(dados.error, /Vôlei/)
  await verificarRecusa()
})

test('recusa carrinho vazio e quantidades inválidas', async () => {
  for (const items of [[], [null], [item(disponivel, 0)], [item(disponivel, -1)],
    [item(disponivel, 1.5)], [item(disponivel, '2')]]) {
    assert.equal((await comprar(items)).status, 400, JSON.stringify(items))
  }
  await verificarRecusa()
})

test('produto inexistente cancela o pedido inteiro', async () => {
  const resultado = await comprar([item(disponivel), { produtoId: ultima.id + 1, quantidade: 1 }])
  assert.equal(resultado.status, 404)
  await verificarRecusa()
})

test('soma quantidades repetidas antes de validar o estoque', async () => {
  const resultado = await comprar([item(disponivel, 3), item(disponivel, 3)])
  assert.equal(resultado.status, 409)
  await verificarRecusa()
})

test('apenas uma das duas compras simultâneas leva a última bola', async () => {
  const resultados = await Promise.all([comprar([item(ultima)]), comprar([item(ultima)])])
  assert.deepEqual(resultados.map(r => r.status).sort(), [201, 409])
  assert.equal((await ultima.reload()).estoque, 0)
  assert.equal(await Pedido.count(), 1)
  assert.equal(await ItemPedido.count(), 1)
})
