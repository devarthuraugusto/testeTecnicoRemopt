import { Produto } from "../models/produto.js";

export async function popularProdutos(){
    const count = await Produto.count();
    if (count === 0) {
        await Produto.bulkCreate([
            { nome: "Bola de Futebol", descricao: "Bola de futebol de campo", precoCentavos: 8990, estoque: 160 },
            { nome: "Bola de Basquete", descricao: "Bola de basquete", precoCentavos: 9990, estoque: 85 },
            { nome: "Bola de Vôlei", descricao: "Bola de vôlei", precoCentavos: 7990, estoque: 23 },
            { nome: "Bola de Futebol Americano", descricao: "Bola de futebol americano", precoCentavos: 18000, estoque: 15 },
            { nome: "Bola de Ping Pong", descricao: "Bola de ping pong", precoCentavos: 1000, estoque: 300 },
            { nome: "Bola de Tênis", descricao: "Bola de tênis", precoCentavos: 4490, estoque: 75 },
            { nome: "Bola de Baseball", descricao: "Bola de baseball", precoCentavos: 5990, estoque: 12 },
            { nome: "Bola de Boliche", descricao: "Bola de boliche", precoCentavos: 20000, estoque: 1 },
            { nome: "Bola de Futevôlei", descricao: "Bola de futevôlei", precoCentavos: 11990, estoque: 0},
            { nome: "Bola de Futsal", descricao: "Bola de futsal", precoCentavos: 7490, estoque: 2 },
            ]);
            console.log("Produtos populados com sucesso.");
        } else {
            console.log("Produtos já estão populados.");
        }
    };
