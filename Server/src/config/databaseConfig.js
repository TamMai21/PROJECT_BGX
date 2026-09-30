require('dotenv').config();

const shared = {
  username: process.env.DB_USERNAME || process.env.DB_USER || 'admin',
  password: process.env.DB_PASSWORD || process.env.DB_PASS || '',
  database: process.env.DB_DATABASE_NAME || process.env.DB_NAME || 'DatabaseParking2',
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3307),
  dialect: 'mariadb',
  logging: false,
  define: {
    freezeTableName: true,
  },
};

module.exports = {
  development: shared,
  test: shared,
  production: shared,
};
