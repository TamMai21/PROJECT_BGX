import db from '../models/index'
import bcrypt from 'bcrypt'
import { UserDetail } from '../modelsMongo/UserDetail'
import { EmployeeDetail } from '../modelsMongo/EmployeeDetail'
import { User } from '../models/User'
import { UserAccount } from '../models/User_Account'
import { model } from 'mongoose'
import { Op } from 'sequelize'
import moment from 'moment'


const salt = bcrypt.genSaltSync(10)

const hashingPassword = (password) => {
    return bcrypt.hashSync(password, salt)
}

const getUserDetail = async (userCode) => {
    let user = {}
    let userDetail = null
    let userData = null
    try {
        user = await db.User.findOne({
            where: { userCode: userCode }
        })
        if (user) {
            userDetail = await UserDetail.findOne({ userCode: user.userCode })
        }
        if (userDetail)
            userData = { ...user, ...userDetail }
        return userData
    } catch (error) {
        console.log('Error at getUserDetail in userServices: ', error)
    }
}

const updateUserInfo = async (userCode, data) => {
    try {
        //console.log('Data from controller: userCode: ', userCode, '. Data: ', data);

        let updateData = {
            phoneNumber: data.phoneNumber,
            email: data.email
        }
        let dataUserDetail = (userCode[0] === 'N' && userCode[1] === 'V') ?
            await EmployeeDetail.findOne({
                userCode: userCode
            })
            :
            await UserDetail.findOne({
                userCode: userCode
            })
        let accountDetail = await db.User.findOne({
            where: { userCode: userCode },
            include: [
                {
                    model: db.UserAccount,
                    attributes: ["password"],
                }
            ],
        })



        if (accountDetail && accountDetail.UserAccount) {
            //console.log('data data: ', accountDetail.toJSON());
            let result = (userCode[0] === 'N' && userCode[1] === 'V') ?
                await EmployeeDetail.findOneAndUpdate(
                    { userCode: userCode },
                    { $set: updateData },
                    { new: true }
                )
                :
                await UserDetail.findOneAndUpdate(
                    { userCode: userCode },
                    { $set: updateData },
                    { new: true }
                )

            if (result && accountDetail) {
                return {
                    EM: 'Cập nhật thông tin thành công',
                    EC: 1,
                    DT: []
                }
            } else {
                return {
                    EM: 'Cập nhật thông tin không thành công.',
                    EC: 0,
                    DT: []
                }
            }
        }
    } catch (error) {
        console.log('Error at updateUserInfo in userServices: ', error)
        return {
            EM: 'Cập nhật thông tin không thành công.',
            EC: -1,
            DT: []
        }
    }
}

const updatePasswordUser = async (data) => {
    try {
        //console.log('oldPdataassword: ', data.data);
        let dataUserDetail = await UserDetail.findOne({
            userCode: data.data.userCode
        })
        let accountDetail = await db.User.findOne({
            where: { userCode: data.data.userCode },
            include: [
                {
                    model: db.UserAccount,
                    attributes: ["password"],
                }
            ],
        })
        if (accountDetail && accountDetail.UserAccount) {
            // console.log('old password data: ', accountDetail.toJSON());
            //bcrypt.compareSync(hashingPassword(data.data.oldPassword), accountDetail.UserAccount.password)
            if (bcrypt.compareSync(data.data.oldPassword, accountDetail.UserAccount.password) === false) {
                return {
                    EM: 'Mật khẩu cũ không chính xác',
                    EC: 0,
                    DT: []
                }
            }
            // if(bcrypt.compareSync(data.data.password, accountDetail.UserAccount.password) === true){
            //     return {
            //         EM: 'Mật khẩu mới trùng mật khẩu cũ',
            //         EC: 0,
            //         DT: []
            //     }
            // }
            let result = await db.UserAccount.update(
                { password: hashingPassword(data.data.password) },
                { where: { userId: accountDetail.userId } }
            );
            if (result && result[0] === 0) {
                return {
                    EM: 'Lỗi không xác định',
                    EC: 0,
                    DT: []
                }
            }
            return {
                EM: 'Cập nhật mật khẩu thành công',
                EC: 1,
                DT: []
            }
        }

        return {
            EM: 'Cập nhật mật khẩu không thành công',
            EC: 0,
            DT: []
        }
    } catch (error) {
        console.log('Error at updatePasswordUser: ', error);
        return {
            EM: 'Cập nhật mật khẩu thất bại',
            EC: -1,
            DT: []
        }
    }
}

const userDeposit = async () => {
    try {
        //nap tien o day...
    } catch (error) {
        console.log('Error at userDeposit in userServices: ', error)
    }
}

const userPay = async () => {
    try {
        //thanh toan phi gui xe
    } catch (error) {
        console.log('Error at userPay in userServices: ', error)
    }
}

const findTicketInPeriodOfTime = async (data) => {
    try {
        //console.log('data from findTicketInPeriodOfTime: ', data);
        let userDetail = data.data.user.userData
        //console.log('userDetail: ', userDetail);
        //console.log('dataParkingLot: ', data.data.parkingLotFilter, data.data.user.userData, data.data.dateFromFilter, data.data.dateToFilter);
        let userWithParkingLot = await db.User.findOne({
            where: {
                userCode: userDetail.userData.userCode, // Khi có thông tin đăng nhập thì sửa lại thông tin của nhân viên
            },
            include: {
                model: db.ParkingLot,
                as: "ParkingLot", // Đảm bảo alias là 'ParkingLot' như định nghĩa trong mối quan hệ
            },
        });

        let vehicleData = await db.Vehicle.findAll({
            where: { userId: userDetail.userData.userId }
        })

        // // //console.log('vehicle: ', vehicleData);
        // // vehicleData.map((item, index) => {
        // //     console.log('vehicle: ', item.toJSON());
        // // })

        let vehicleIdList = vehicleData.map(vehicle => vehicle.vehicleId)
        // console.log('listVehicleId: ', vehicleIdList);

        if (!userWithParkingLot || !vehicleData) {
            return {
                EM: "User not found",
                EC: -1,
                DT: "",
            };
        }

        let allTicketDB = (data.data.dateToFilter && data.data.dateFromFilter) ?
            await db.ParkingLot_Vehicle.findAll({
                where: {
                    vehicleId: vehicleIdList,
                    parkingLotId: data.data.parkingLotFilter,
                    createdAt: { [Op.gte]: moment(data.data.dateFromFilter).startOf('day').toDate() },
                    updatedAt: { [Op.lte]: moment(data.data.dateToFilter).endOf('day').toDate() }
                },
                include: [
                    {
                        model: db.Vehicle,
                        as: "Vehicle",
                        include: {
                            model: db.User,
                            as: "User",
                            attributes: ["userCode"],
                            // where: {
                            //     userId: data.userId
                            // },
                        },
                    },
                    {
                        model: db.ParkingLot,
                        as: "ParkingLot"
                    }
                ],
                order: [
                    ['createdAt', 'DESC'] // Sắp xếp giảm dần theo trường createdAt
                ]
            })
            :
            await db.ParkingLot_Vehicle.findAll({
                where: {
                    vehicleId: vehicleIdList,
                    parkingLotId: data.data.parkingLotFilter,
                    // createdAt: { [Op.gte]: data.data.dateFromFilter },
                    // updatedAt: { [Op.lte]: data.data.dateToFilter }
                },
                include: [
                    {
                        model: db.Vehicle,
                        as: "Vehicle",
                        include: {
                            model: db.User,
                            as: "User",
                            attributes: ["userCode"],
                            // where: {
                            //     userId: data.userId
                            // },
                        },
                    },
                    {
                        model: db.ParkingLot,
                        as: "ParkingLot"
                    }
                ],
                order: [
                    ['createdAt', 'DESC'] // Sắp xếp giảm dần theo trường createdAt
                ]
            })

        allTicketDB.map((item, index) => {
            console.log(index, 'ticket: ', item.toJSON());
        })

        if (!allTicketDB) {
            return {
                EM: 'not got',
                EC: 0,
                DT: []
            }
        }

        return {
            EM: 'Lọc thành công',
            EC: 1,
            DT: allTicketDB
        }
    } catch (error) {
        console.log('Error at findTicketInPeriodOfTime in userServices: ', error);
        return {
            EM: 'Không thể lấy lịch sử ra vào',
            EC: -1,
            DT: []
        }
    }
}

const getListParkingLots = async () => {
    try {
        let listparkinglots = await db.ParkingLot.findAll({})
        if (listparkinglots && listparkinglots.length > 0) {
            return {
                EM: 'Got list parkingLot',
                EC: 1,
                DT: listparkinglots
            }
        } else {
            return {
                EM: 'Cannot get list parkingLot',
                EC: 0,
                DT: []
            }
        }
    } catch (error) {
        console.log('Error at getListParkingLots at adminParkingLotsServices: ', error);
        return {
            EM: 'Error at getListParkingLots at adminParkingLotsServices ',
            EC: -1,
            DT: []
        }
    }
}

const getAllTicketUser = async (data) => {
    try {
        //console.log('data in services: ', data);
        let userWithParkingLot = await db.User.findOne({
            where: {
                userCode: data.userCode, // Khi có thông tin đăng nhập thì sửa lại thông tin của nhân viên
            },
            include: {
                model: db.ParkingLot,
                as: "ParkingLot", // Đảm bảo alias là 'ParkingLot' như định nghĩa trong mối quan hệ
            },

        });

        let vehicleData = await db.Vehicle.findAll({
            where: { userId: data.userId }
        })

        // //console.log('vehicle: ', vehicleData);
        // vehicleData.map((item, index) => {
        //     console.log('vehicle: ', item.toJSON());
        // })

        let vehicleIdList = vehicleData.map(vehicle => vehicle.vehicleId)
        console.log('listVehicleId: ', vehicleIdList);

        if (!userWithParkingLot || !vehicleData) {
            return {
                EM: "User not found",
                EC: -1,
                DT: "",
            };
        }

        let allTicketDB = await db.ParkingLot_Vehicle.findAll({
            where: { vehicleId: vehicleIdList },
            include: [
                {
                    model: db.Vehicle,
                    as: "Vehicle",
                    include: {
                        model: db.User,
                        as: "User",
                        attributes: ["userCode"],
                        // where: {
                        //     userId: data.userId
                        // },
                    },
                },
                {
                    model: db.ParkingLot,
                    as: "ParkingLot"
                }
            ],
            order: [
                ['createdAt', 'DESC'] // Sắp xếp giảm dần theo trường createdAt
            ]
        });

        allTicketDB.map((item, index) => {
            //console.log(index, 'ticket: ', item.toJSON());
        })

        if (!allTicketDB) {
            return {
                EM: 'not got',
                EC: 0,
                DT: []
            }
        }

        return {
            EM: 'got',
            EC: 1,
            DT: allTicketDB
        }

    } catch (error) {
        console.log('Error at getAllTicketUser in userServices: ', error);
        return {
            EM: 'Error at getAllTicketUser in userServices',
            EC: -1,
            DT: []
        }
    }
}


// Cập nhật số tiền cho tài khoản user
const updateEwalletUser = async (data) => {
    const t = await db.sequelize.transaction(); // Tạo transaction mới

    try {
        console.log("data in services: ", data);
        let userEwalletId = data.userEwalletId;
        let amount = data.amount;

        // Tìm kiếm thông tin ví của người dùng
        let userEwallet = await db.Ewallet.findOne({
            where: { ewalletId: userEwalletId },
            transaction: t, // Truyền transaction vào để đảm bảo hoạt động trong phạm vi transaction
        });

        if (!userEwallet) {
            await t.rollback(); // Rollback transaction nếu không tìm thấy user
            return {
                EM: "User not found",
                EC: -1,
                DT: [],
            };
        }

        // Chuyển đổi thành số nguyên
        amount = parseInt(amount);
        let newBalance = userEwallet.balance + amount;

        // Cập nhật số dư của người dùng
        let result = await db.Ewallet.update(
            { balance: newBalance },
            { where: { ewalletId: userEwalletId }, transaction: t }
        );

        // Kiểm tra kết quả cập nhật
        if (result && result[0] === 0) {
            await t.rollback(); // Rollback transaction nếu không cập nhật được
            return {
                EM: "Update balance failed",
                EC: 0,
                DT: newBalance,
            };
        }

        // Commit transaction nếu không có lỗi
        await t.commit();
        return {
            EM: "Update balance successfully",
            EC: 1,
            DT: [],
        };
    } catch (error) {
        await t.rollback(); // Rollback transaction nếu có lỗi trong quá trình thực hiện
        console.error("Error updating ewallet user: ", error);
        return {
            EM: "Internal server error",
            EC: 0,
            DT: [],
        };
    }
};



module.exports = {
    getUserDetail,
    updateUserInfo,
    updatePasswordUser,
    userDeposit,
    userPay,
    findTicketInPeriodOfTime,
    getListParkingLots,
    getAllTicketUser,
    updateEwalletUser,
}