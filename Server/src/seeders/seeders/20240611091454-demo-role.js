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
     await queryInterface.bulkInsert('Role', [  //tên table trong db
      { //dùng bulkInsert này để hardcode trực tiếp vào db nhiều dòng
       url: '/user/homepage',
       description: 'Trang chu',
       createdAt: new Date(),
       updatedAt: new Date()
     },
     {
      url: '/user/info',
      description: 'XEm thong tin ca nhan',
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
