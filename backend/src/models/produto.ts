import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

export class Produto extends Model {
  declare id: number;
  declare nome: string;
  declare descricao: string | null;
  declare precoCentavos: number;
  declare estoque: number;
}

Produto.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    nome: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    descricao: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    precoCentavos: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate : {min : 1}
    },

    estoque: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {min : 0}
    },
  },
  {
    sequelize,
    tableName: "products",
    timestamps: false,
  },
);
