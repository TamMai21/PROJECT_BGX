'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Group_Role', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.BIGINT
      },
      groupId: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: 'Group', // Khóa ngoại tham chiếu đến bảng Group
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      roleId: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: 'Role', // Khóa ngoại tham chiếu đến bảng Role
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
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
    // , {after: 'User'}
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Group_Role');
  }
};