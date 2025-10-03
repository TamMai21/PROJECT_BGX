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
     await queryInterface.bulkInsert('User', [  //tên table trong db
      { //dùng bulkInsert này để hardcode trực tiếp vào db nhiều dòng
       userCode: '20000000',
       groupId: 1,
       parkingLotId: null,
       createdAt: new Date(),
       updatedAt: new Date()
     },
     {
      userCode: '20000001',
      groupId: 1,
      parkingLotId: 1,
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
