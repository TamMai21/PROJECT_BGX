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
     await queryInterface.bulkInsert('Ewallet', [  //tên table trong db
      { //dùng bulkInsert này để hardcode trực tiếp vào db nhiều dòng
       balance: 10000000,
       lastTransactionDate: new Date(),
       status: 'active',
       securityCode: '123',
       password: '12345',
       createdAt: new Date(),
       updatedAt: new Date()
     },
     {
      balance: 20000000,
      lastTransactionDate: new Date(),
      status: 'active',
      securityCode: '456',
      password: '45678',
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
