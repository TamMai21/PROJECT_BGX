'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('User', {
      userId: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.BIGINT
      },
      userCode: {
        type: Sequelize.STRING,
        unique: true,
        allowNull: false
      },
      groupId: {
        type: Sequelize.BIGINT,
        allowNull: true,
        references: {
          model: 'Group', // Tên bảng mà khóa ngoại tham chiếu tới
          key: 'id'  // Tên cột trong bảng tham chiếu
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      parkingLotId: {
        type: Sequelize.BIGINT,
        references: {
          model: 'ParkingLot', // Tên bảng mà khóa ngoại tham chiếu tới
          key: 'parkingLotId'  // Tên cột trong bảng tham chiếu
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });
    // {
    //   after: 'Group'
    // }
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('User');
  }
};