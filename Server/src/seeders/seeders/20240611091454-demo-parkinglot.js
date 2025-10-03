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
     await queryInterface.bulkInsert('ParkingLot', [  //tên table trong db
      { //dùng bulkInsert này để hardcode trực tiếp vào db nhiều dòng
       capacity: 500,
       parkingLotName: 'V1',
       status: 'good',
       description: 'Khu giu xe ben trai nha V',
       createdAt: new Date(),
       updatedAt: new Date()
     },
     {
      capacity: 500,
      parkingLotName: 'V2',
      status: 'bad',
      description: 'Khu giu xe ben phai nha V',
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
