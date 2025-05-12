'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Vehicle extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Vehicle.belongsTo(models.User)
      Vehicle.belongsTo(models.ParkingLot, {through: 'ParkingLot_Vehicle', foreignKey: 'vehicleId'})
    }
  }
  Vehicle.init({
    id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true
      },
    license_plate:{
        type: DataTypes.STRING,
    },
    model:{
        type: DataTypes.STRING,
    },
    manufacture:{
        type: DataTypes.STRING,
    },
    year:{
        type: DataTypes.DATE,
    },
    color:{
        type: DataTypes.STRING,
    }
  }, {
    sequelize,
    modelName: 'Vehicle',
  });
  return Vehicle;
};

// tạo model bằng lệnh trong git bash: npx sequelize-cli model:genereate --name Role --attribute firstName:string,lastname:string,email:string
//Role là tên bảng, firstName, lastName, email là các thuộc tính của bảng