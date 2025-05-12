'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Ewallet extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Ewallet.belongsTo(models.User, { through: 'UserAccount', foreignKey: 'ewalletId' })
    }
  }
  Ewallet.init({
    ewalletId: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true
    },
    balance: DataTypes.BIGINT,
    lastTransactionDate: DataTypes.DATE,
    status: DataTypes.STRING,
    securityCode: DataTypes.STRING,
    password: DataTypes.STRING
  }, {
    sequelize,
    modelName: 'Ewallet',
  });
  return Ewallet;
};