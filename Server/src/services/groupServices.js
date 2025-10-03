import db from '../models/index'

const getGroup = async () => {
    try {
        let data = await db.Group.findAll({
            order: [['name', 'ASC']]
        })

        if (data) {
            return {
                EM: 'Get all group success',
                EC: 1,
                DT: data
            }
        }
        else
            return {
                EM: 'Get all group failed',
                EC: 0,
                DT: []
            }

    } catch (error) {
        console.log('Error at getGroup in groupServices: ', error)
        return {
            EM: 'ERROR from service',
            EC: -1,
            DT: []
        }
    }
}

module.exports = { getGroup }