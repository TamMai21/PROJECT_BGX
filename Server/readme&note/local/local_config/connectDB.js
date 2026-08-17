import { Sequelize } from "sequelize";

const sequelize = new Sequelize('DatabaseParking2', 'admin', 'adminpassword123', {
    host: 'localhost', // localhost for local development, mariadb-server for docker
    dialect: 'mariadb',
    port: 3307 // 3307 for local development, 3306 for docker
})

const connection = async () => {
    try {
        await sequelize.authenticate()
        console.log('Connection to mariadb has been established successfully.')
    } catch (error) {
        console.log('Connection to mariadb failed.', error)
    }
}

export default connection