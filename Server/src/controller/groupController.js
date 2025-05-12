import groupServices from '../services/groupServices'

const readGroupAction = async (req, res)=>{
    try {
        let data = await groupServices.getGroup()
        return res.status(200).json({
            EM: data.EM,
            EC: data.EC,
            DT: data.DT
        })
    } catch (error) {
        console.log('Error at readGroupAction in groupController: ', error)
        return res.status(500).json({
            EM: 'Error from server',
            EC: -1,
            DT: ''
        })
    }
}

module.exports = {readGroupAction}