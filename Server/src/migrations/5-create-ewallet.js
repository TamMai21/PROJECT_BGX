'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Ewallet', {
      ewalletId: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.BIGINT
      },
      balance: {
        type: Sequelize.BIGINT
      },
      lastTransactionDate: {
        type: Sequelize.DATE
      },
      status: {
        type: Sequelize.STRING
      },
      securityCode: {
        type: Sequelize.STRING
      },
      password: {
        type: Sequelize.STRING
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    } );
    // {
    //   after: 'sequelize_meta'
    // }
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Ewallet');
  }
};