'use strict';
const {
  Model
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
      UserAccount.belongsTo(models.User, { foreignKey: 'userId' })
      UserAccount.belongsTo(models.Ewallet, { foreignKey: 'ewalletId' })
    }
  }
  UserAccount.init({
    userCode: DataTypes.STRING,
    password: DataTypes.STRING,
    ewalletId: DataTypes.BIGINT,
    ewalletId: {
      type: DataTypes.BIGINT,
      references: {
        model: 'Ewallet', // Tên bảng mà khóa ngoại tham chiếu tới
        key: 'ewalletId'  // Tên cột trong bảng tham chiếu
      }
    },
    userId: {
      type: DataTypes.BIGINT,
      references: {
        model: 'User', // Tên bảng mà khóa ngoại tham chiếu tới
        key: 'userId'  // Tên cột trong bảng tham chiếu
      }
    }
  }, {
    sequelize,
    modelName: 'UserAccount',
  });
  return UserAccount;
};