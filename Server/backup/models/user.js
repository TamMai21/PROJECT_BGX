'use strict';
const {
  Model,
  STRING
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      User.hasOne(models.UserAccount)
      User.hasMany(models.Vehicle)
      User.belongsTo(models.Ewallet, {through: 'UserAccount', foreignKey: 'userId'})
      User.belongsTo(models.ParkingLot)
      //phanquyen
      User.belongsTo(models.Group) 

     
    }
  }
  User.init({
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true
    },
    userCode: {
      type: DataTypes.STRING,
    },
  }, {
    sequelize,
    modelName: 'User',
  });
  return User;
};

// tạo model bằng lệnh trong git bash: npx sequelize-cli model:genereate --name User --attribute firstName:string,lastname:string,email:string
//User là tên bảng, firstName, lastName, email là các thuộc tính của bảng