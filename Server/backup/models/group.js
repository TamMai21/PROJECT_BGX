'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Group extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Group.hasMany(models.User) 
      Group.belongsToMany(models.Role, {through: 'Group_Role', foreignKey: 'groupId'})
    }
  }
  Group.init({
    name: DataTypes.STRING,
    description: DataTypes.STRING,
  }, {
    sequelize,
    modelName: 'Group',
  });
  return Group;
};

// tạo model bằng lệnh trong git bash: npx sequelize-cli model:genereate --name Group --attribute firstName:string,lastname:string,email:string
//Group là tên bảng, firstName, lastName, email là các thuộc tính của bảng