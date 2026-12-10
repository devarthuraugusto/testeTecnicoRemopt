import express, {Request, Response } from "express";

const app = express();
const port = Number(process.env.PORT) || 3001;

app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({ status: "ok" });
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});