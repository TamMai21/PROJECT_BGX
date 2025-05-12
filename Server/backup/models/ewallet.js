'use strict';
const {
  Model,
  STRING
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
      // Ewallet.belongsTo(models.ParkingLot)
      // Ewallet.belongsTo(models.ElectricWallet)
      // Ewallet.belongsTo(models.Vehicle)
      // Ewallet.belongsToMany(models.Project, {through: 'Project_User'}) 
    }
  }
  Ewallet.init({
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true
    },
    balance: {
      type: DataTypes.BIGINT,
    },
    currency: {
      type: DataTypes.STRING
    },
    last_transaction_date: {
      type: DataTypes.DATE
    },
    status: {
      type: DataTypes.STRING
    },
    security_code: {
      type: DataTypes.STRING
    },
    password: {
      type: DataTypes.STRING
    }
    // accountId: {
    //   type: DataTypes.STRING,

    // }
  }, {
    sequelize,
    modelName: 'Ewallet',
  });
  return Ewallet;
};

// tạo model bằng lệnh trong git bash: npx sequelize-cli model:genereate --name Ewallet --attribute firstName:string,lastname:string,email:string
//Ewallet là tên bảng, firstName, lastName, email là các thuộc tính của bảng