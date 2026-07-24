import { Sequelize } from "sequelize";

const sequelize = new Sequelize('DatabaseParking2', 'admin', 'adminpassword123', {
    host: 'database-bgx.c12uw2go2if8.ap-southeast-1.rds.amazonaws.com',
    dialect: 'mariadb',
    port: 3306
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