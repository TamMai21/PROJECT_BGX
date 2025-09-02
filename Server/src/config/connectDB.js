import { Sequelize } from "sequelize";

const sequelize = new Sequelize('DatabaseParking2', 'admin', 'adminpassword123', {
    host: 'localhost', //localhost neu dang viet, mariadb-server neu up len production
    dialect: 'mariadb',
    port: 3307  //3307 neu dang viet, 3306 neu len production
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