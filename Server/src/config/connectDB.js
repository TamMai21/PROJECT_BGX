import { Sequelize } from "sequelize";

const sequelize = new Sequelize(
    process.env.DB_DATABASE_NAME || process.env.DB_NAME || 'DatabaseParking2',
    process.env.DB_USERNAME || process.env.DB_USER || 'admin',
    process.env.DB_PASSWORD || process.env.DB_PASS || 'adminpassword123',
    {
        host: process.env.DB_HOST || '127.0.0.1',
        dialect: 'mariadb',
        port: Number(process.env.DB_PORT) || 3307
    }
);

const connection = async () => {
    try {
        await sequelize.authenticate();
        console.log('Connection to mariadb has been established successfully.');
    } catch (error) {
        console.log('Connection to mariadb failed.', error.message);
    }
};

export default connection;