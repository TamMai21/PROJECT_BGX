'use strict';
const {
  Model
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
      User.hasOne(models.UserAccount, { foreignKey: 'userId' })
      // User.hasMany(models.Vehicle, {foreignKey: 'userId'})
      User.belongsTo(models.Ewallet, { through: 'UserAccount', foreignKey: 'userId' })
      User.belongsTo(models.ParkingLot, { foreignKey: 'parkingLotId' })
      //phanquyen
      User.belongsTo(models.Group)
    }
  }
  User.init({
    userId: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true
    },
    userCode: DataTypes.STRING,
    rfidCard: DataTypes.STRING,
    groupId: DataTypes.BIGINT,
    parkingLotId: {
      type: DataTypes.BIGINT,
      references: {
        model: 'ParkingLot', // Tên bảng mà khóa ngoại tham chiếu tới
        key: 'parkingLotId'  // Tên cột trong bảng tham chiếu
      }
    }
  }, {
    sequelize,
    modelName: 'User',
  });
  return User;
};