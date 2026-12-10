import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";
import { Pedido } from "./pedido.js";

export class ItemPedido extends Model {
  declare id: number;
  declare pedidoId: number;
  declare produtoId: number;
  declare quantidade: number;
  declare precoUnitarioCentavos: number;
}

ItemPedido.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    pedidoId: {
      type: DataTypes.INTEGER,
      references: { model: Pedido, key: "id" },
      allowNull: false,
    },
    produtoId: {
      type: DataTypes.INTEGER,
      references: { model: "products", key: "id" },
      allowNull: false,
    },
    quantidade: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 1 }
    },
    precoUnitarioCentavos: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 1 }
    },
  },
  {
    sequelize,
    tableName: "order_items",
    timestamps: false,
  },
);