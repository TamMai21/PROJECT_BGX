'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('ParkingLot', {
      parkingLotId: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.BIGINT
      },
      capacity: {
        type: Sequelize.INTEGER
      },
      parkingLotName: {
        type: Sequelize.STRING
      },
      status: {
        type: Sequelize.STRING
      },
      description: {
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
    //   after: 'Ewallet'
    // }
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('ParkingLot');
  }
};