'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    /**
     * Add seed commands here.
     *
     * Example:
     * await queryInterface.bulkInsert('People', [{
     *   name: 'John Doe',
     *   isBetaMember: false
     * }], {});
    */
     await queryInterface.bulkInsert('ParkingLot_Vehicle', [  //tên table trong db
      { //dùng bulkInsert này để hardcode trực tiếp vào db nhiều dòng
       parkingLotId: 1,
       vehicleId: 1,
       createdAt: new Date(),
       updatedAt: new Date()
     },
     {
      parkingLotId: 1,
      vehicleId: 2,
      createdAt: new Date(),
      updatedAt: new Date()
     }
    ], {});
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
  }
};
