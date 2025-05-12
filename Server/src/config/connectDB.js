import { Sequelize } from "sequelize";

const sequelize = new Sequelize('DatabaseParking2', 'root', 'password12345', {
    host: 'localhost',
    dialect: 'mariadb',
    port: 3307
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