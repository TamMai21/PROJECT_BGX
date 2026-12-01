import db from '../../data/index'
import { Admin } from '../../modelsMongo/Admin'
import bcrypt from 'bcryptjs';


const salt = bcrypt.genSaltSync(10)

const hashingPassword = (password) => {
    return bcrypt.hashSync(password, salt)
}

const updateAdminInfo = async (data) => {
    try {
        //console.log('data to adminSelfservice: ', data.adminData.fullName);

        let updateData = {
            //adminCode: data.adminData.adminCode,
            name: data.adminData.fullName,
            cccdId: data.adminData.cccdId,
            phoneNumber: data.adminData.phoneNumber,
            email: data.adminData.email,
        }

        let oldData = await Admin.findOne({
            adminCode: data.adminData.oldAdminCode
        })

        let accountDetail = await db.User.findOne({
            userCode: data.adminData.oldAdminCode,
            include: [
                {
                    model: db.UserAccount,
                    attributes: ["password"],
                }
            ]
        })
        
        if (data.adminData.password && data.adminData.password.trim()) {
            let newPassword = hashingPassword(data.adminData.password)
            if (accountDetail && accountDetail.UserAccount) {
                await db.UserAccount.update(
                    { password: newPassword },
                    { where: { userCode: data.adminData.oldAdminCode } }
                );
            }
        }

        let result = await Admin.findOneAndUpdate(
            { adminCode: data.adminData.oldAdminCode },
            { $set: updateData },
            { new: true }
        )
        //console.log('run here');
        if (result && accountDetail) {
            // let oldData = await Admin.findOne({adminCode: data.adminData.adminCode})
            // let accountDetail = await db.User.findOne({
            //     userCode: data.adminData.adminCode,
            //     include: [
            //         { 
            //             model: db.UserAccount,
            //             attributes: ["password"],
            //         }
            //     ]
            // })
            // console.log('data after: ', oldData.toJSON(), 'account detail',accountDetail.toJSON());
            return {
                EM: 'Cập nhật thông tin thành công',
                EC: 1,
                DT: []
            }
        }
        else {
            return {
                EM: 'Cập nhật thông tin không thành công.',
                EC: 0,
                DT: []
            }
        }

    } catch (error) {
        console.log('Error at admin_selfServices: ', error);
        return {
            EM: 'Lỗi cập nhật',
            EC: -1,
            DT: []
        }
    }
}

module.exports = { updateAdminInfo }