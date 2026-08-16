const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const User = require("./user.model");

const Todo = sequelize.define(
  "Todo",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: {
          msg: "title tidak boleh kosong",
        },
      },
    },
    description: {
      // field tambahan: catatan/detail todo, opsional
      type: DataTypes.TEXT,
      allowNull: true,
    },
    is_done: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    priority: {
      // field tambahan: prioritas todo
      type: DataTypes.ENUM("low", "medium", "high"),
      defaultValue: "medium",
      allowNull: false,
    },
    category: {
      // field tambahan: kategori bebas, mis. "kuliah", "kerja", "pribadi"
      type: DataTypes.STRING,
      defaultValue: "umum",
      allowNull: false,
    },
    due_date: {
      // field tambahan: tenggat waktu todo, opsional
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    tableName: "todos",
    timestamps: true,
  },
);

// relasi: satu user punya banyak todo
User.hasMany(Todo, { foreignKey: "user_id", onDelete: "CASCADE" });
Todo.belongsTo(User, { foreignKey: "user_id" });

module.exports = Todo;
