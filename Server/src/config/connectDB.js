import { Sequelize } from "sequelize";

const sequelize = new Sequelize(
    process.env.DB_DATABASE_NAME || 'DatabaseParking2',
    process.env.DB_USERNAME || 'admin',
    process.env.DB_PASSWORD || 'adminpassword123',
    {
        host: process.env.DB_HOST || 'mariadb-server',
        dialect: 'mariadb',
        port: process.env.DB_PORT || 3306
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