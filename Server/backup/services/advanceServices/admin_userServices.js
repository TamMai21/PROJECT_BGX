import bcrypt from 'bcryptjs';

import db from '../../models/index'

const salt = bcrypt.genSaltSync(10)

const hashingPassword = (password) => {
    return bcrypt.hashSync(password, salt)
}

const readFileUserData = (file) => {
    try {
        const dataFromFile = excelToJson({
            sourceFile: file,
            header: {
                rows: 1,
            },
            columnToKey: {
                "*": "{{columnHeader}}",
            },
        })
        fsExtra.remove(file)
        return dataFromFile
    } catch (error) {
        console.log('Error when reading excel file in admin_userServices: ', error)
    }
}

const createNewUser = async (userCode, password) => {
    let hashedPassword = hashingPassword(password)
    try {
        await db.User.create({
            userCode: userCode,
            password: password
        })
    } catch (error) {
        console.log('Error at createNewUser in admin_userServices: ', error)
    }
}

const getListUser = async () => {
    try {
        let listUser = []
        listUser = await db.User.findAll()
        return listUser
    } catch (error) {
        console.log('Error at getListUser in admin_userServices: ', error)
    }
}


const getUserByUserCode = async (userCode) => {
    let user = {}
    try {
        user = await db.User.findOne({
            where: { userCode: userCode }
        })
        return user
    } catch (error) {
        console.log('Error at getUserByUserCode in admin_userServices: ', error)
    }
}

const deleteOneUser = async (userCode) => {
    try {
        await db.User.destroy({
            where: { userCode: userCode }
        })
    } catch (error) {
        console.log('Error at deleteUser in admin_userServices: ', error)
    }
}

const updateUserInfo = async (userCode, data) => {
    try {
        await db.User.update({
            //data...
        },
            {
                where: { userCode: userCode }
            })
    } catch (error) {
        console.log('Error at updateUserInfo in admin_userServices: ', error)
    }
}


const findOneUser = async (data) => {
    try {
        // let user = await db.User.find(?)
        return user ? user : null
    } catch (error) {
        console.log('Error at findOneUser in admin_userServices: ', error)
    }
}

const deleteManyUsers = async (deleteDataUsers) => {
    try {
        deleteDataUsers.forEach((user) => {
            // if (await findOneUser(user.?)) {
            //     await db.User.destroy({
            //         // where: {?: ?}
            //     })
            // }
        })
    } catch (error) {
        console.log('Error at deleteManyUsers in admin_userServices: ', error)
    }
}

module.exports = {
    hashingPassword,
    readFileUserData,
    createNewUser,
    getListUser,
    deleteOneUser,
    getUserByUserCode,
    updateUserInfo,
    findOneUser,
    deleteManyUsers,
}