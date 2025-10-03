'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Group_Role extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }
  Group_Role.init({
    groupId: DataTypes.INTEGER,
    roleId: DataTypes.INTEGER
  }, {
    sequelize,
    modelName: 'Group_Role',
  });
  return Group_Role;
};

// tạo model bằng lệnh trong git bash: npx sequelize-cli model:genereate --name Group_Role --attribute firstName:string,lastname:string,email:string
//Group_Role là tên bảng, firstName, lastName, email là các thuộc tính của bảng