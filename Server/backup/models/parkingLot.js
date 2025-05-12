'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class ParkingLot extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      ParkingLot.hasMany(models.User)
      ParkingLot.belongsToMany(models.Vehicle, {through: 'ParkingLot_Vehicle', foreignKey: 'parkingLotId'})
    }
  }
  ParkingLot.init({
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true
    },
    capacity: DataTypes.INTEGER,
    parkingLotName: DataTypes.STRING,
    status: DataTypes.STRING,
  }, {
    sequelize,
    modelName: 'ParkingLot',
  });
  return ParkingLot;
};

// tạo model bằng lệnh trong git bash: npx sequelize-cli model:genereate --name Role --attribute firstName:string,lastname:string,email:string
//Role là tên bảng, firstName, lastName, email là các thuộc tính của bảng