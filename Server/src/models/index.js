'use strict';
require('dotenv').config()

const fs = require('fs');
const path = require('path');
const Sequelize = require('sequelize');
const process = require('process');
const basename = path.basename(__filename);
const env = process.env.NODE_ENV || 'development';
// const config = require(__dirname + '/config/config.json')[env];
const fileConfig = require(path.join(__dirname, '..', 'config', 'databaseConfig.js'))[env];
const config = {
  ...fileConfig,
  host: process.env.DB_HOST || fileConfig.host,
  port: Number(process.env.DB_PORT || fileConfig.port),
  database: process.env.DB_DATABASE_NAME || fileConfig.database,
  username: process.env.DB_USERNAME || fileConfig.username,
  password: process.env.DB_PASSWORD || fileConfig.password,
};

// console.log("Current environment:", env);
// console.log("Loaded config:", config);


const db = {};

let sequelize;
if (config.use_env_variable) {
  sequelize = new Sequelize(process.env[config.use_env_variable], config);
} else {
  sequelize = new Sequelize(config.database, config.username, config.password, config);
}

fs
  .readdirSync(__dirname)
  .filter(file => {
    return (
      file.indexOf('.') !== 0 &&
      file !== basename &&
      file.endsWith('.js') &&
      !file.endsWith('.test.js')
    );
  })
  .forEach(file => {
    // const model = require(path.join(__dirname, file));
    //   (sequelize, Sequelize.DataTypes);
    const model = require(path.join(__dirname, file))(sequelize, Sequelize.DataTypes);
    db[model.name] = model;
  });

Object.keys(db).forEach(modelName => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

console.log(">>>>>>>>>>>>>> Models Loaded:", Object.keys(db));

db.sequelize = sequelize;
db.Sequelize = Sequelize;


module.exports = db;
