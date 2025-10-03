'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class ParkingLot_Vehicle extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }
  ParkingLot_Vehicle.init({
    parkingLotId: DataTypes.INTEGER,
    vehicleId: DataTypes.INTEGER
  }, {
    sequelize,
    modelName: 'ParkingLot_Vehicle',
  });
  return ParkingLot_Vehicle;
};

// tạo model bằng lệnh trong git bash: npx sequelize-cli model:genereate --name Role --attribute firstName:string,lastname:string,email:string
//Role là tên bảng, firstName, lastName, email là các thuộc tính của bảng