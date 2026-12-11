# REMOPT Esportes

![Next.js](https://img.shields.io/badge/Next.js-15-151515?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24-326B37?logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791?logo=postgresql&logoColor=white)
![Docker Compose](https://img.shields.io/badge/Docker-Compose-1469C9?logo=docker&logoColor=white)

Loja de materiais esportivos desenvolvida para o teste técnico de estágio em desenvolvimento web da REMOPT. O usuário pode buscar produtos, montar a sacola, finalizar a compra e consultar os pedidos anteriores.

**O que acontece se duas pessoas tentarem comprar a última bola?** A API confirma um pedido e informa à outra pessoa qual produto esgotou. Se a compra recusada incluía outros itens, o banco desfaz todos os descontos de estoque daquele pedido.

[Execução](#execucao) · [Demonstração](#demonstracao) · [Testes](#testes) · [API](#api) · [Arquitetura](#arquitetura) · [Decisões técnicas](#decisoes) · [Autoria e uso de IA](#autoria)

<a id="execucao"></a>

## 🚀 Como executar

Com o Docker e o Docker Compose disponíveis, execute o comando abaixo na raiz do repositório, onde está o [compose.yaml](compose.yaml).

```bash
docker compose up --build
```

O Compose instala as dependências nas imagens, inicia o PostgreSQL e aguarda o banco ficar pronto para iniciar a API. O Sequelize cria as tabelas e, se o catálogo estiver vazio, o [script de carga inicial](backend/src/seeders/produtos.ts) insere dez produtos. As configurações necessárias para o ambiente local já estão no Compose.

Quando a API estiver pronta, abra a loja.

| Serviço | Endereço local | O que conferir |
| --- | --- | --- |
| Loja | [localhost:3000](http://localhost:3000) | Abas **Produtos** e **Pedidos** |
| API | [localhost:3001/health](http://localhost:3001/health) | Resposta `{"status":"ok"}` |
| Catálogo | [localhost:3001/produtos](http://localhost:3001/produtos) | Preços e estoque atual |
| Histórico | [localhost:3001/pedidos](http://localhost:3001/pedidos) | Pedidos mais recentes primeiro |

O PostgreSQL usa a porta local `5432`. Para encerrar os serviços, execute `docker compose down` em outro terminal na raiz. O volume `postgres-data` preserva o estoque e o histórico entre execuções.

<a id="demonstracao"></a>

## 🏀 Demonstração

### Fazer uma compra

1. Na aba **Produtos**, busque por `futebol`. A busca considera o nome e a descrição.
2. Adicione duas unidades de **Bola de Futebol**. Com o preço inicial de R$ 89,90, a sacola mostra R$ 179,80. Use os controles de quantidade ou **Remover** para revisar o pedido.
3. Clique em **Finalizar pedido**. Após a confirmação, a sacola esvazia e o catálogo exibe duas unidades a menos.
4. Abra **Pedidos** e confira a data, os itens, os subtotais e o total. Recarregue a página e volte à aba para verificar a persistência.

### Disputar a última unidade

Na carga inicial, a **Bola de Boliche** tem uma unidade e a **Bola de Futevôlei** já aparece esgotada. Para este cenário, use qualquer produto que ainda tenha exatamente uma unidade.

1. Abra a loja em duas abas e adicione a última unidade à sacola de ambas.
2. Finalize o pedido na primeira aba. Na segunda, tente finalizar sem recarregar a página.
3. A segunda aba recebe `409 Conflict`, identifica o produto indisponível e atualiza o catálogo. A sacola permanece aberta para revisão e o botão de finalizar fica desabilitado até o ajuste.

Esse roteiro reproduz uma compra com o estoque desatualizado na tela. O teste automatizado de concorrência envia duas requisições em paralelo para a mesma unidade.

<a id="testes"></a>

## 🧪 Testes de integração

Com os serviços em execução, rode o comando abaixo em um segundo terminal na raiz do projeto.

```bash
docker compose run --rm backend npm test
```

A [suíte de integração](backend/pedidos.test.mjs) usa `node:test` e faz requisições HTTP à aplicação Express. Cada execução cria um banco PostgreSQL temporário, prepara os produtos antes de cada caso e remove o banco ao terminar. O resultado esperado é **6 testes aprovados**.

| Cenário | O que o teste verifica |
| --- | --- |
| Compra válida | A API usa os preços do banco, soma 10 e 20 centavos, baixa o estoque e preserva o preço da compra no histórico após uma mudança no catálogo. |
| Falta de estoque | O segundo item está esgotado. O primeiro recupera o estoque original e o banco fica sem registros parciais do pedido. |
| Dados inválidos | Carrinho vazio, item nulo e quantidades zero, negativas, fracionárias ou em texto retornam `400`. |
| Produto inexistente | Um ID ausente retorna `404` e cancela o pedido inteiro. |
| Produto repetido | Duas linhas de três unidades ultrapassam o estoque de cinco e geram `409`. |
| Compras simultâneas | Duas tentativas geram um `201` e um `409`. O estoque termina em zero, com um pedido e um item gravados. |

<a id="api"></a>

## 🔌 API REST

**URL base** · `http://localhost:3001`

**Formato** · `application/json`

**Valores monetários** · inteiros em centavos

| Método | Rota | Entrada | Resposta de sucesso |
| --- | --- | --- | --- |
| `GET` | `/health` | Sem parâmetros | `200` · Estado da API |
| `GET` | `/produtos` | Sem parâmetros | `200` · Produtos em ordem de ID, com nome, descrição, preço e estoque |
| `POST` | `/pedidos` | Lista `items` com `produtoId` e `quantidade` | `201` · Pedido criado, data, total e itens com preço unitário |
| `GET` | `/pedidos` | Sem parâmetros | `200` · Histórico com os itens e o nome de cada produto |

### Criar um pedido

Envie o corpo abaixo para `POST /pedidos` com o cabeçalho `Content-Type: application/json`. Os IDs e as quantidades devem ser números inteiros positivos. Consulte `GET /produtos` para conferir os IDs e o estoque da sua instalação.

```json
{
  "items": [
    { "produtoId": 1, "quantidade": 2 }
  ]
}
```

<details>
<summary><strong>Exemplo de resposta · 201 Created</strong></summary>

```json
{
  "id": 1,
  "totalCentavos": 17980,
  "data": "2026-12-11T12:00:00.000Z",
  "items": [
    {
      "id": 1,
      "pedidoId": 1,
      "produtoId": 1,
      "quantidade": 2,
      "precoUnitarioCentavos": 8990
    }
  ]
}
```

</details>

<details>
<summary><strong>O mesmo pedido no histórico · GET /pedidos</strong></summary>

A criação usa a chave `items`. O histórico usa `itens`, nome da associação do Sequelize, e inclui `produto.nome`.

```json
[
  {
    "id": 1,
    "totalCentavos": 17980,
    "data": "2026-12-11T12:00:00.000Z",
    "itens": [
      {
        "id": 1,
        "pedidoId": 1,
        "produtoId": 1,
        "quantidade": 2,
        "precoUnitarioCentavos": 8990,
        "produto": { "nome": "Bola de Futebol" }
      }
    ]
  }
]
```

</details>

### Quando o pedido é recusado

| Código | Motivo | Como corrigir |
| --- | --- | --- |
| `400 Bad Request` | Lista vazia, item malformado, ID ou quantidade inválidos | Revisar o corpo da requisição |
| `404 Not Found` | O produto solicitado não existe | Conferir os IDs no catálogo |
| `409 Conflict` | O estoque atual é insuficiente | Reduzir a quantidade ou remover o produto |

A API informa o motivo no campo `error`. Esta é a resposta para uma tentativa de comprar a bola de boliche depois da venda da última unidade.

```json
{ "error": "Estoque insuficiente para Bola de Boliche." }
```

<a id="arquitetura"></a>

## 🏗️ Arquitetura

O Docker Compose organiza a aplicação em três serviços. O navegador usa caminhos relativos, como `/api/pedidos`. O [Next.js](frontend/next.config.mjs) encaminha essas chamadas para o endereço interno `http://backend:3001` na rede do Compose.

```mermaid
sequenceDiagram
    participant U as Navegador
    participant F as Next.js
    participant A as Express
    participant B as PostgreSQL
    U->>F: POST /api/pedidos
    F->>A: POST /pedidos
    A->>B: Abre a transação
    loop Por ID até o primeiro conflito ou o fim da lista
        A->>B: Busca e bloqueia a linha do produto
        B-->>A: Estoque e preço atuais
        opt Estoque suficiente
            A->>B: Desconta a quantidade solicitada
        end
    end
    alt Todos os itens disponíveis
        A->>B: Grava pedido e itens e confirma a transação
        A-->>F: 201 Created
        F-->>U: Confirmação
    else Estoque insuficiente
        A->>B: Desfaz a transação
        A-->>F: 409 Conflict
        F-->>U: Mensagem com o produto em falta
    end
```

### Onde encontrar cada parte

| Camada | Tecnologias | Arquivos principais |
| --- | --- | --- |
| Interface | Next.js 15, React 19, TypeScript e Material UI 7 | [Catálogo, sacola e histórico](frontend/app/page.tsx) · [Estilos](frontend/app/estilo.css) |
| Integração | Fetch API e Next.js | [Requisições e tipos](frontend/lib/mercado.ts) · [Encaminhamento](frontend/next.config.mjs) |
| Backend | Node.js 24, TypeScript, Express 5 e Sequelize 6 | [Rotas e transação de compra](backend/src/server.ts) · [Conexão](backend/src/config/database.ts) |
| Banco de dados | PostgreSQL 17 | [Produto](backend/src/models/produto.ts) · [Pedido](backend/src/models/pedido.ts) · [Item do pedido](backend/src/models/itempedido.ts) |
| Ambiente | Docker e Docker Compose | [Compose](compose.yaml) · [Imagem do backend](backend/Dockerfile) · [Imagem do frontend](frontend/Dockerfile) |

<a id="decisoes"></a>

## Decisões técnicas

**Controle de estoque.** Adicionar um produto à sacola altera o estado local do React. Na finalização, a API consulta o produto com `lock: true` dentro de uma transação. Se outro pedido já bloqueou aquela linha, a segunda operação aguarda e verifica o estoque depois que a primeira termina.

**Ordem dos bloqueios.** A API soma as quantidades de IDs repetidos com um `Map` e ordena os IDs antes de buscar os produtos. Assim, duas compras com os mesmos itens em ordens diferentes adquirem os bloqueios na mesma sequência, reduzindo o risco de um impasse entre transações.

**Compra integral.** A baixa de estoque e a gravação de `orders` e `order_items` pertencem à mesma transação. Se um item falha, o Sequelize executa o *rollback* antes de a API devolver o erro. Isso inclui descontos feitos nos produtos anteriores.

**Preços e histórico.** A API calcula o total com os preços de `products` e registra o preço de cada unidade em `order_items`. A tela calcula os subtotais do histórico com esse valor registrado. Os cálculos usam centavos inteiros e a interface formata o resultado em reais.

### Limitações e próximos passos

- A sacola existe em memória e é perdida ao recarregar a página. Uma melhoria seria persistir a seleção localmente e conferir o estoque ao restaurá-la.
- O histórico é compartilhado entre os visitantes. Para oferecer um histórico pessoal, seria preciso associar os pedidos a usuários autenticados.
- A suíte atual cobre a API. Eu acrescentaria um teste de interface com duas abas para verificar automaticamente a mensagem de conflito e a atualização da sacola.

<a id="autoria"></a>

## Autoria e uso de IA

**Arthur Augusto Silva Conceição** · Engenharia de Software, PUC Minas

Usei ChatGPT e GitHub Copilot para estudar a estrutura do projeto, implementar a interface e integrar as chamadas à API. Também usei IA para revisar a lógica de concorrência, gerar os testes de integração e preparar esta documentação.

Conferi as rotas no Postman, testei a compra da última unidade em duas abas e verifiquei o histórico após recarregar a loja. Executei os seis testes de integração pelo Docker e todos passaram.

A organização deste README segue o [modelo do Prof. João Paulo Aramuni](https://github.com/joaopauloaramuni/desenvolvimento-e-integracao-de-aplicacoes-web/blob/main/TEMPLATES/template_README.md).
