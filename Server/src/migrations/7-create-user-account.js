'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('UserAccount', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.BIGINT
      },
      userCode: {
        type: Sequelize.STRING,
        unique: true
      },
      password: {
        type: Sequelize.STRING
      },
      ewalletId: {
        type: Sequelize.BIGINT,
        references: {
          model: 'Ewallet', // Tên bảng mà khóa ngoại tham chiếu tới
          key: 'ewalletId'  // Tên cột trong bảng tham chiếu
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      userId: {
        type: Sequelize.BIGINT,
        references: {
          model: 'User', // Tên bảng mà khóa ngoại tham chiếu tới
          key: 'userId'  // Tên cột trong bảng tham chiếu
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
    // , {after: 'Group'}
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('UserAccount');
  }
};