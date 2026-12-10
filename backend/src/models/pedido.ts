import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

export class Pedido extends Model {
  declare id: number;
  declare totalCentavos: number;
  declare data: Date;  
}

Pedido.init(
  {
    id: { 
        primaryKey: true,
        type: DataTypes.INTEGER,
        autoIncrement: true,
    },
    totalCentavos: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate : {min : 1}
    },
    data: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
  },
  {
    sequelize,
    tableName: "orders",
    timestamps: false,
  },
);