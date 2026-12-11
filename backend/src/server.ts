import express from "express";
import type { Request, Response } from "express";
import { sequelize } from "./config/database.js";
import { Pedido } from "./models/pedido.js";
import { ItemPedido } from "./models/itempedido.js";
import { popularProdutos } from "./seeders/produtos.js";
import { Produto } from "./models/produto.js";




const app = express();
app.use(express.json());
const port = Number(process.env.PORT) || 3001;

function ehUmIntPositivo(input: unknown): input is number {
  return typeof input === "number" && Number.isSafeInteger(input) && input > 0;
}


app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({ status: "ok" });
});

app.get("/produtos", async (_req: Request, res: Response) => {
    const produtos = await Produto.findAll({
        order: [["id", "ASC"]],
    });
    res.status(200).json(produtos);
});

app.post(
  "/pedidos",
  async (
    req: Request<object, unknown, { items?: unknown } | null>,
    res: Response,
  ) => {
    const items = req.body?.items;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Envie pelo menos um item no pedido." });
    }

    const quantidadePorProduto = new Map<number, number>();

    for (const item of items as unknown[]) {
      if (
        typeof item !== "object" ||
        item === null ||
        !("produtoId" in item) ||
        !ehUmIntPositivo(item.produtoId) ||
        !("quantidade" in item) ||
        !ehUmIntPositivo(item.quantidade)
      ) {
        return res.status(400).json({
          error: "Cada item deve ter um ID de produto e uma quantidade inteiros positivos.",
        });
      }

      const quantidadeAnterior = quantidadePorProduto.get(item.produtoId) ?? 0;
      quantidadePorProduto.set(item.produtoId, quantidadeAnterior + item.quantidade);
    }

    const produtosOrdenados = [...quantidadePorProduto].sort(
      ([idA], [idB]) => idA - idB,
    );

    const pedidoCriado = await sequelize.transaction(async (transacao) => {
      const itens: {
        produtoId: number;
        quantidade: number;
        precoUnitarioCentavos: number;
      }[] = [];
      let totalCentavos = 0;

      for (const [produtoId, quantidade] of produtosOrdenados) {
        const produto = await Produto.findByPk(produtoId, {
          transaction: transacao,
          lock: true,
        });

        if (!produto) {
          throw new Error(`Produto com ID ${produtoId} não encontrado.`);
        }

        if (produto.estoque < quantidade) {
          throw new Error(`Estoque insuficiente para o produto com ID ${produtoId}.`);
        }

        const novoEstoque = produto.estoque - quantidade;
        await produto.update(
          { estoque: novoEstoque },
          { transaction: transacao },
        );

        const precoUnitarioCentavos = produto.precoCentavos;
        itens.push({ produtoId, quantidade, precoUnitarioCentavos });
        totalCentavos += quantidade * precoUnitarioCentavos;
      }

      const pedido = await Pedido.create(
        { totalCentavos },
        { transaction: transacao },
      );

      const itensCriados = await ItemPedido.bulkCreate(
        itens.map((item) => ({ ...item, pedidoId: pedido.id })),
        { transaction: transacao, validate: true },
      );

      return { ...pedido.toJSON(), items: itensCriados };
    });

    return res.status(201).json(pedidoCriado);
  },
);


try {
  await sequelize.authenticate();
  await sequelize.sync();
  await popularProdutos(); //Isso aqui é pra popular os produtos no bd automaticamente
  app.listen(port, "0.0.0.0", () => {
    console.log(`API disponível na porta ${port} com PostgreSQL conectado.`);
  });
} catch (error) {
  console.error("Falha ao conectar ao PostgreSQL:", error);
  await sequelize.close();
  process.exitCode = 1;
    }

