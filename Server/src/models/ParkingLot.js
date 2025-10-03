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
      ParkingLot.hasMany(models.User, { foreignKey: 'userId' })
      // ParkingLot.hasMany(models.Vehicle, {through: 'ParkingLot_Vehicle', foreignKey: 'parkingLotId'})
    }
  }
  ParkingLot.init({
    parkingLotId: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true
    },
    capacity: DataTypes.INTEGER,
    parkingLotName: DataTypes.STRING,
    status: DataTypes.STRING,
    description: DataTypes.STRING
  }, {
    sequelize,
    modelName: 'ParkingLot',
  });
  return ParkingLot;
};