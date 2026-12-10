import express from "express";
import type { Request, Response } from "express";
import { sequelize } from "./config/database.js";

const app = express();
const port = Number(process.env.PORT) || 3001;

app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({ status: "ok" });
});

try {
  await sequelize.authenticate();
  app.listen(port, "0.0.0.0", () => {
    console.log(`API disponível na porta ${port} com PostgreSQL conectado.`);
  });
} catch (error) {
  console.error("Falha ao conectar ao PostgreSQL:", error);
  await sequelize.close();
  process.exitCode = 1;
}
