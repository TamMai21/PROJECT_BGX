'use strict';
const {
  Model,
  STRING
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class UserAccount extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here

      UserAccount.belongsTo(models.User) 
      // UserAccount.belongsTo(models.ParkingLot)
      // UserAccount.belongsTo(models.ElectricWallet)
      // UserAccount.belongsTo(models.Vehicle)
      // UserAccount.belongsToMany(models.Project, {through: 'Project_User'}) 
    }
  }
  UserAccount.init({
    userCode: {
      type: DataTypes.STRING,
    },    
    password: {
      type: DataTypes.STRING,
    },
    // accountId: {
    //   type: DataTypes.STRING,
    // }
  }, {
    sequelize,
    modelName: 'UserAccount',
  });
  return UserAccount;
};

// tạo model bằng lệnh trong git bash: npx sequelize-cli model:genereate --name UserAccount --attribute firstName:string,lastname:string,email:string
//UserAccount là tên bảng, firstName, lastName, email là các thuộc tính của bảng