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
     await queryInterface.bulkInsert('Vehicle', [  //tên table trong db
      { //dùng bulkInsert này để hardcode trực tiếp vào db nhiều dòng
        license_plate: '59S - 99999',
        model: 'Maybach S680',
        manufacture: 'Mercedes - Benz',
        year: new Date(),
        color: 'Black, Silver',
        userId: 1,
        createdAt: new Date(),
        updatedAt: new Date()
     },
     {
      license_plate: 'BHY - 981',
      model: 'Phantom',
      manufacture: 'Rolls Royce',
      year: new Date(),
      color: 'Black',
      userId: 1,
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
