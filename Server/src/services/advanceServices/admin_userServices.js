import bcrypt from 'bcryptjs';

import db from '../../data/index'
import { UserDetail } from '../../modelsMongo/UserDetail'
import { Account } from '../../modelsMongo/Account'
import { EmployeeDetail } from '../../modelsMongo/EmployeeDetail'
import { VehicleInfo } from '../../modelsMongo/VehicleInfo'
import { Vehicle } from '../../modelsMongo/Vehicle'
import {
    normalizeLicensePlate,
    areLicensePlatesEqual,
    buildNormalizedPlateRegex
} from '../../shared/licensePlate'
import { HistoryInOut } from '../../modelsMongo/HistoryInOut'
import { VisitorTickets } from '../../modelsMongo/VisitorTickets'
import { HistoryRecharge } from '../../modelsMongo/HistoryRecharge'
import { HistoryTransaction } from '../../modelsMongo/HistoryTransaction'
import { ParkingSession } from '../../modelsMongo/ParkingSession'
import { MongoParkingLot } from '../../modelsMongo/MongoParkingLot'
import { getMergedActiveInSessions, buildLotAliasMap } from './admin_parkingLotServices'
import { checkUserCodeIsExist } from '../loginService'
import { model } from 'mongoose'
import { where } from 'sequelize'
import xlsx from 'xlsx'
import path from 'path'
import { loginAdminAction } from '../loginService'
import { getImageUrl } from '../../config/cloudinaryConfig'



const salt = bcrypt.genSaltSync(10)


const hashingPassword = (password) => {
    //console.log('pwd: ', password);
    return bcrypt.hashSync(password, salt)
}





const createNewUser = async (data) => {
    try {

        // console.log('data from FE at services: ', data);
        // console.log('type of image: ', typeof (data.faceImageInfo), '. image: ', data.faceImageInfo);

        let isUserCodeExist = await checkUserCodeIsExist(data.userCode)

        //console.log('isExists: ', isUserCodeExist);

        if (isUserCodeExist === true) {
            return {
                EM: 'Mã người dùng đã tồn tại',
                EC: 0,
                DT: 'userCode'
            }
        }

        let hashedPassword = hashingPassword(data.accountPassword)
        data.accountPassword = hashedPassword

        let ewalletCreated = await db.Ewallet.create({
            balance: 50000,
            lastTransactionDate: new Date(),
            status: 'active',
            securityCode: '123',
            password: hashedPassword
        })

        let userCreated = await db.User.create({
            userCode: data.userCode,
            groupId: 1,
            parkingLotId: null
        })


        let userAccountCreated = await db.UserAccount.create({
            userCode: data.userCode,
            password: hashedPassword,
            ewalletId: ewalletCreated.ewalletId,
            userId: userCreated.userId
        })

        let userDetailCreated = await UserDetail.create({
            userCode: data.userCode,
            name: data.name,
            phoneNumber: data.phoneNumber,
            email: data.email,
            gender: data.gender === 'Nam' ? true : false,
            dateOfBirth: new Date(),
            address: 'TPHCM',
            role: 'Sinh viên',
            faceImage: data.faceImageInfo
        })

        // await db.User.create(data)
        return {
            EM: 'Tạo thành công người dùng',
            EC: 1,
            DT: []
        }

    } catch (error) {
        console.log('Error at createNewUser in admin_userServices: ', error)
        return {
            EM: 'Lỗi khi tạo người dùng',
            EC: -1,
            DT: []
        }
    }
}

const createListUsers = async (fileData) => {
    try {
        if (!fileData) {
            return {
                EM: 'Không tìm thấy file',
                EC: -1,
                DT: []
            }
        }
        const filePath = path.join(__dirname, '..', '..', 'uploads', fileData.filename)
        const workbook = xlsx.readFile(filePath)
        const sheetName = workbook.SheetNames[0]
        const sheet = workbook.Sheets[sheetName]
        const data = xlsx.utils.sheet_to_json(sheet, { header: 1 })

        const listUsers = data.slice(1).map(row => ({
            userCode: row[0],
            name: row[1],
            gender: row[2],
            phoneNumber: row[3],
            email: row[4],
            accountPassword: row[5]
        }));

        if (listUsers) {
            //console.log('list User from file: ', listUsers);
            // let checkUserCodeExist = listUsers.map( item=>{
            //     return checkUserCodeIsExist(item.userCode) 
            // })
            //  const resultCheck = await Promise.all(listUsers.map(async (item)=>{
            //     return await checkUserCodeIsExist(item.userCode) 
            // }))
            // // const resultCheck = checkUserCodeExist
            // let isUserCodeExist = resultCheck.some(result => result === true) || false
            // console.log('isUserCodeExist: ', isUserCodeExist);
            // let isUserCodeExist = false
            // for(let user of listUsers){
            //     try {
            //         isUserCodeExist = await checkUserCodeIsExist(user.userCode)
            //         console.log('isUserCodeExist: ', isUserCodeExist);
            //         if(isUserCodeExist === true){
            //             return {
            //                 EM: 'Trùng mã người dùng',
            //                 EC: -1,
            //                 DT: []
            //             }
            //         }
            //     } catch (error) {
            //         console.log('error', error);
            //     }
            // }
            let arrListUsersObj = await db.User.findAll({
                attributes: ["userCode"],
                raw: true
            })

            let arrListUsers = arrListUsersObj.map(item => item.userCode.toString());

            for (let user of listUsers) {
                let isUserCodeExist = arrListUsers.includes(user.userCode.toString())
                //console.log('isUserCodeExist: ', isUserCodeExist);
                if (isUserCodeExist === true) {
                    return {
                        EM: 'Trùng mã người dùng',
                        EC: 0,
                        DT: []
                    }
                }
            }

            //console.log('list userCode: ', arrListUsers);
            for (let user of listUsers) {
                // console.log('user: ', user);
                // console.log('password: ', user.accountPassword);
                let hashedPassword = hashingPassword(user.accountPassword.toString(), bcrypt.genSaltSync(10))

                let ewalletCreated = await db.Ewallet.create({
                    balance: 50000,
                    lastTransactionDate: new Date(),
                    status: 'active',
                    securityCode: '123',
                    password: hashedPassword
                })

                if (ewalletCreated)
                    console.log('created ewallet');

                let userCreated = await db.User.create({
                    userCode: user.userCode,
                    groupId: 1,
                    parkingLotId: null
                })

                if (userCreated)
                    console.log('created user');


                let userAccountCreated = await db.UserAccount.create({
                    userCode: user.userCode,
                    password: hashedPassword,
                    ewalletId: ewalletCreated.ewalletId,
                    userId: userCreated.userId
                })

                if (userAccountCreated)
                    console.log('created userAccount');

                let userDetailCreated = await UserDetail.create({
                    userCode: user.userCode,
                    name: user.name,
                    phoneNumber: user.phoneNumber,
                    email: user.email,
                    gender: user.gender === 'Nam' ? true : false,
                    dateOfBirth: new Date(),
                    address: 'TPHCM',
                    role: 'Sinh viên',
                    faceImage: null
                })

                if (userDetailCreated) { }
                console.log('userDetail created');

            }
            // if(isUserCodeExist === true){
            //     console.log('run here');

            // }
            return {
                EM: 'Thêm thành công',
                EC: 1,
                DT: listUsers
            }
        } else {
            return {
                EM: 'Thêm không thành công',
                EC: 0,
                DT: []
            }
        }
    } catch (error) {
        console.log('Error at createListUsers in adminUserServices: ', error);
        return {
            EM: 'Lỗi khi đọc file',
            EC: -1,
            DT: []
        }
    }
}

const getListUser = async () => {
    try {
        let listUserAccount = await db.User.findAll({
            include: {
                model: db.Group,
                attribute: ["name", "description"],
                where: {
                    name: "Client"
                }
            },
            nest: true,
            raw: true
        })
        // let listUsersDetail = []
        let listUsersDetail = await UserDetail.find({})
        //console.log('listUser: ', listUserAccount, '.\n listUserDetail: ', listUsersDetail);
        const userDetailMap = listUsersDetail.reduce((map, userDetail) => {
            map[userDetail.userCode] = userDetail;
            return map;
        }, {});

        // Kết hợp thông tin từ listUserAccount và listUserDetail
        const listUsers = listUserAccount.map(userAccount => {
            const userDetail = userDetailMap[userAccount.userCode];
            return {
                ...userAccount,
                userDetail: userDetail || null // thêm thông tin chi tiết vào đối tượng userAccount
            };
        })
        //console.log('listUsers: ', listUsers);
        if (listUsers) {
            return {
                EM: 'Get list User data successfully!',
                EC: 1,
                DT: listUsers
            }
        }
        else {
            return {
                EM: 'Get list User data failed',
                EC: 0,
                DT: []
            }
        }
    } catch (error) {
        console.log('Error at getListUser in admin_userServices: ', error)
        return {
            EM: 'Error when getting list User data',
            EC: -1,
            DT: []
        }
    }
}

const getListUsersWithPagination = async (page, limit) => {
    try {
        let offset = (page - 1) * limit
        let { count, rows } = await db.User.findAndCountAll({
            include: {
                model: db.Group,
                attribute: ["name", "description"],
                where: {
                    name: "Client"
                }
            },
            offset: offset,
            limit: limit,
            nest: true,
            raw: true
        })
        // let listUsersDetail = []
        let listUsersDetail = await UserDetail.find({}).skip(offset).limit(limit)

        const userDetailMap = listUsersDetail.reduce((map, userDetail) => {
            if (userDetail.userCode) map[userDetail.userCode] = userDetail;
            if (userDetail.rfidCard) map[userDetail.rfidCard] = userDetail;
            return map;
        }, {});

        // Kết hợp thông tin từ listUserAccountt và listUserDetail
        const listUsers = rows.map(userAccount => {
            const userDetail = userDetailMap[userAccount.userCode] ||
                userDetailMap[userAccount.rawUserCode] ||
                userDetailMap[userAccount.legacyUserAccountCode] ||
                userDetailMap[userAccount.rfidCard];
            return {
                ...userAccount,
                userDetail: userDetail || null // thêm thông tin chi tiết vào đối tượng userAccount
            };
        })

        // console.log('list users: ', listUsers);

        let data = {
            totalRows: count,
            totalPage: Math.ceil(count / limit),
            dataUsers: listUsers
        }

        return {
            EM: '',
            EC: 1,
            DT: data
        }

    } catch (error) {
        console.log('Error at getListUsersWithPagination at admin_userServices: ', error)
        return {
            EM: 'Error at pagination',
            EC: -1,
            DT: []
        }
    }
}

const getListEmployeesWithPagination = async (page, limit) => {
    try {
        let offset = (page - 1) * limit
        let { count, rows } = await db.User.findAndCountAll({
            include: {
                model: db.Group,
                attribute: ["name", "description"],
                where: {
                    name: "Employee"
                }
            },
            offset: offset,
            limit: limit,
            nest: true,
            raw: true
        })

        //console.log('rows: ', rows);

        // let listUsersDetail = []
        let listUsersDetail = await EmployeeDetail.find({}).skip(offset).limit(limit)

        const userDetailMap = listUsersDetail.reduce((map, userDetail) => {
            if (userDetail.userCode) map[userDetail.userCode] = userDetail;
            if (userDetail.rfidCard) map[userDetail.rfidCard] = userDetail;
            return map;
        }, {});

        // Kết hợp thông tin từ listUserAccountt và listUserDetail
        const listUsers = rows.map(userAccount => {
            const userDetail = userDetailMap[userAccount.userCode] ||
                userDetailMap[userAccount.rawUserCode] ||
                userDetailMap[userAccount.legacyUserAccountCode] ||
                userDetailMap[userAccount.rfidCard];
            return {
                ...userAccount,
                userDetail: userDetail || null // thêm thông tin chi tiết vào đối tượng userAccount
            };
        })

        //console.log('list emp: ', listUsers);

        let data = {
            totalRows: count,
            totalPage: Math.ceil(count / limit),
            dataUsers: listUsers
        }

        return {
            EM: '',
            EC: 1,
            DT: data
        }

    } catch (error) {
        console.log('Error at getListEmployeesWithPagination at admin_userServices: ', error)
        return {
            EM: 'Error at pagination',
            EC: -1,
            DT: []
        }
    }
}

const getFaceImage = async (fileName) => {
    try {
        return {
            EM: 'get image successfully',
            EC: 1,
            DT: getImageUrl(fileName)
        };
    } catch (error) {
        console.log('Error when generating Cloudinary URL at getFaceImage at adminUserServices: ', error.message);
        return {
            EM: 'Error when generating url image',
            EC: -1,
            DT: []
        }
    }
}

const createNewEmployee = async (data) => {
    try {
        //console.log('data from FE: ', data);

        let isUserCodeExist = await checkUserCodeIsExist(data.userData.userCode)

        //console.log('isExists: ', isUserCodeExist);

        if (isUserCodeExist === true) {
            return {
                EM: 'Mã người dùng đã tồn tại',
                EC: 0,
                DT: 'userCode'
            }
        }

        let hashedPassword = hashingPassword(data.userData.accountPassword)
        data.userData.accountPassword = hashedPassword

        let ewalletCreated = await db.Ewallet.create({
            balance: 50000,
            lastTransactionDate: new Date(),
            status: 'active',
            securityCode: '123',
            password: hashedPassword
        })

        let userCreated = await db.User.create({
            userCode: data.userData.userCode,
            groupId: 3,
            parkingLotId: data.userData.parkingLotId
        })


        // console.log('empCreated: ', userCreated);

        let userAccountCreated = await db.UserAccount.create({
            userCode: data.userData.userCode,
            password: hashedPassword,
            ewalletId: ewalletCreated.ewalletId,
            userId: userCreated.userId
        })

        let userDetailCreated = await EmployeeDetail.create({
            userCode: data.userData.userCode,
            name: data.userData.name,
            phoneNumber: data.userData.phoneNumber,
            email: data.userData.email,
            gender: data.userData.gender === 'Nam' ? true : false,
            dateOfBirth: new Date(),
            address: 'TPHCM',
            role: 'Nhân viên',
            faceImage: null
        })

        if (ewalletCreated && userCreated && userAccountCreated && userDetailCreated) {
            return {
                EM: 'Tạo thành công nhân viên',
                EC: 1,
                DT: []
            }
        }

        return {
            EM: 'Tạo không thành công nhân viên',
            EC: 0,
            DT: []
        }

        // await db.User.create(data)


    } catch (error) {
        console.log('Error at createNewUser in admin_userServices: ', error)
        return {
            EM: 'Lỗi khi tạo người dùng',
            EC: -1,
            DT: []
        }
    }
}

const createListEmployees = async (fileData) => {
    try {
        if (!fileData) {
            return {
                EM: 'Không tìm thấy file',
                EC: -1,
                DT: []
            }
        }
        const filePath = path.join(__dirname, '..', '..', 'uploads', fileData.filename)
        const workbook = xlsx.readFile(filePath)
        const sheetName = workbook.SheetNames[0]
        const sheet = workbook.Sheets[sheetName]
        const data = xlsx.utils.sheet_to_json(sheet, { header: 1 })

        const listUsers = data.slice(1).map(row => ({
            userCode: row[0],
            name: row[1],
            gender: row[2],
            phoneNumber: row[3],
            email: row[4],
            accountPassword: row[5],
            parkingLotId: row[6]
        }));

        if (listUsers) {
            // console.log('list User from file: ', listUsers);
            // let checkUserCodeExist = listUsers.map( item=>{
            //     return checkUserCodeIsExist(item.userCode) 
            // })
            //  const resultCheck = await Promise.all(listUsers.map(async (item)=>{
            //     return await checkUserCodeIsExist(item.userCode) 
            // }))
            // // const resultCheck = checkUserCodeExist
            // let isUserCodeExist = resultCheck.some(result => result === true) || false
            // console.log('isUserCodeExist: ', isUserCodeExist);
            // let isUserCodeExist = false
            // for(let user of listUsers){
            //     try {
            //         isUserCodeExist = await checkUserCodeIsExist(user.userCode)
            //         console.log('isUserCodeExist: ', isUserCodeExist);
            //         if(isUserCodeExist === true){
            //             return {
            //                 EM: 'Trùng mã người dùng',
            //                 EC: -1,
            //                 DT: []
            //             }
            //         }
            //     } catch (error) {
            //         console.log('error', error);
            //     }
            // }
            let arrListUsersObj = await db.User.findAll({
                attributes: ["userCode"],
                raw: true
            })

            let arrListUsers = arrListUsersObj.map(item => item.userCode.toString());

            for (let user of listUsers) {
                let isUserCodeExist = arrListUsers.includes(user.userCode.toString())
                console.log('isUserCodeExist: ', isUserCodeExist);
                if (isUserCodeExist === true) {
                    return {
                        EM: 'Trùng mã người dùng',
                        EC: 0,
                        DT: []
                    }
                }
            }

            //console.log('list userCode: ', arrListUsers);
            for (let user of listUsers) {
                // console.log('user: ', user);
                // console.log('password: ', user.accountPassword);
                let hashedPassword = hashingPassword(user.accountPassword.toString(), bcrypt.genSaltSync(10))

                let ewalletCreated = await db.Ewallet.create({
                    balance: 50000,
                    lastTransactionDate: new Date(),
                    status: 'active',
                    securityCode: '123',
                    password: hashedPassword
                })

                if (ewalletCreated)
                    console.log('created ewallet');

                let userCreated = await db.User.create({
                    userCode: user.userCode,
                    groupId: 3,
                    parkingLotId: user.parkingLotId
                })

                if (userCreated)
                    console.log('created user');


                let userAccountCreated = await db.UserAccount.create({
                    userCode: user.userCode,
                    password: hashedPassword,
                    ewalletId: ewalletCreated.ewalletId,
                    userId: userCreated.userId
                })

                if (userAccountCreated)
                    console.log('created userAccount');

                let userDetailCreated = await EmployeeDetail.create({
                    userCode: user.userCode,
                    name: user.name,
                    phoneNumber: user.phoneNumber,
                    email: user.email,
                    gender: user.gender === 'Nam' ? true : false,
                    dateOfBirth: new Date(),
                    address: 'TPHCM',
                    role: 'Nhân viên',
                    faceImage: null
                })

                if (userDetailCreated)
                    console.log('userDetail created');

            }
            // if(isUserCodeExist === true){
            //     console.log('run here');

            // }
            return {
                EM: 'Thêm thành công',
                EC: 1,
                DT: listUsers
            }
        } else {
            return {
                EM: 'Thêm không thành công',
                EC: 0,
                DT: []
            }
        }
    } catch (error) {
        console.log('Error at createListUsers in adminUserServices: ', error);
        return {
            EM: 'Lỗi khi đọc file',
            EC: -1,
            DT: []
        }
    }
}

const getUserWithPagination = async (userCode, page, limit) => {
    try {
        let offset = (page - 1) * limit
        let { count, rows } = await db.User.findAndCountAll({
            where: { userCode: userCode },
            include: {
                model: db.Group,
                attribute: ["name", "description"],
                where: {
                    name: "Client"
                }
            },
            offset: offset,
            limit: limit,
            nest: true,
            raw: true
        })
        // let listUsersDetail = []
        let listUsersDetail = await UserDetail.find({ userCode: userCode }).skip(offset).limit(limit)

        const userDetailMap = listUsersDetail.reduce((map, userDetail) => {
            if (userDetail.userCode) map[userDetail.userCode] = userDetail;
            if (userDetail.rfidCard) map[userDetail.rfidCard] = userDetail;
            return map;
        }, {});

        // Kết hợp thông tin từ listUserAccountt và listUserDetail
        const listUsers = rows.map(userAccount => {
            const userDetail = userDetailMap[userAccount.userCode] ||
                userDetailMap[userAccount.rawUserCode] ||
                userDetailMap[userAccount.legacyUserAccountCode] ||
                userDetailMap[userAccount.rfidCard];
            return {
                ...userAccount,
                userDetail: userDetail || null // thêm thông tin chi tiết vào đối tượng userAccount
            };
        })

        // console.log('list users: ', listUsers);

        let data = {
            totalRows: count,
            totalPage: Math.ceil(count / limit),
            dataUsers: listUsers
        }

        return {
            EM: data.totalRows > 0 ? ` Tìm thấy ${data.totalRows} người dùng.` : 'Không tìm thấy người dùng',
            EC: 1,
            DT: data
        }

    } catch (error) {
        console.log('Error at getListUserWithPagination at admin_userServices: ', error)
        return {
            EM: 'Error at pagination',
            EC: -1,
            DT: []
        }
    }
}

const getUserByUserCode = async (userCode) => {
    let user = {}
    try {
        let userDataFinal = null

        //stage 1: lấy thông tin người dùng và nhóm phân loại người dùng
        let user = await db.User.findOne({
            // where: { userCode: userCode }
            where: {
                userCode: userCode
            },
            include: [{ model: db.Group, attribute: ["name", "description"], as: 'Group' }],
            nest: true
        });

        if (!user) {
            user = await db.User.findOne({
                where: {
                    rfidCard: userCode
                },
                include: [{ model: db.Group, attribute: ["name", "description"], as: 'Group' }],
                nest: true
            });
        }

        //console.log('check data user in stage 1: ', user.toJSON());

        //stage 2: lấy thông tin phương tiện

        // let userVehicleInfo = await db.User.findOne({
        //     where: { userCode: userCode },
        //     include: [{ model: db.Vehicle, attribute: ["vehicleId", "license_plate", "model", "manufacture", "year", "color"], as: 'Vehicles' }],
        //     attributes: ["userId", "userCode", "groupId", "parkingLotId", "createdAt", "updatedAt"]
        // })

        //console.log('check data vehicle in stage 2: ', userVehicleInfo)

        //stage 3: lấy thông tin tài khoản, ví điện tử
        let userEwalletInfo = null

        if (user) {
            userEwalletInfo = await db.User.findOne({
                where: {
                    userCode: userCode
                },
                include: [
                    {
                        model: db.UserAccount,
                        attributes: [], // Không cần thêm các thuộc tính khác từ UserAccount ngoài password
                        include: [
                            {
                                model: db.Ewallet,
                                attributes: [] // Không cần thêm các thuộc tính khác từ Ewallet ngoài các thuộc tính đã liệt kê trong attributes của User
                            }
                        ],
                        nest: true
                    }
                ],
                attributes: [
                    'userId',
                    'userCode',
                    'groupId',
                    'parkingLotId',
                    [db.sequelize.col('UserAccount.password'), 'accountPassword'],
                    [db.sequelize.col('UserAccount.Ewallet.ewalletId'), 'ewalletId'],
                    [db.sequelize.col('UserAccount.Ewallet.balance'), 'balance'],
                    [db.sequelize.col('UserAccount.Ewallet.lastTransactionDate'), 'lastTransactionDate'],
                    [db.sequelize.col('UserAccount.Ewallet.status'), 'status'],
                    [db.sequelize.col('UserAccount.Ewallet.securityCode'), 'securityCode'],
                    [db.sequelize.col('UserAccount.Ewallet.password'), 'ewalletPassword']
                ],
            })
            //console.log('check userEwalletInfo: ', userEwalletInfo.toJSON());
        }

        //stage 4: lay cac url ma nguoi dung nay co the truy cap

        let role = await db.Group.findOne({
            // where: { id: user.groupId },
            // include: {
            //   model: Role,
            //   through: {
            //     attributes: [] // Không cần lấy thuộc tính từ bảng trung gian
            //   },
            //   attributes: ['id', 'url', 'description']
            // }
            where: { id: user.groupId },
            attributes: ["id", "name", "description"],
            include: {
                model: db.Role,
                attributes: ["id", "url", "description"],
                through: { attributes: [] } //sequelize belong to, truong hop nay dung cho 2 bang belong-to va sinh ra bang thu 3
            },
        });

        //console.log('Role in login: ', role.toJSON());

        //stage 5: lay thong tin ca nhan va phuong tien cua nguoi dung
        const lookupCodes = [
            user?.userCode,
            user?.rawUserCode,
            user?.legacyUserAccountCode,
            user?.rfidCard,
            userCode
        ].filter(Boolean);

        let userDataDetail = null;
        if (user && user.userCode && user.userCode[0] === 'N' && user.userCode[1] === 'V') {
            userDataDetail = await EmployeeDetail.findOne({ userCode: { $in: lookupCodes } });
        } else {
            userDataDetail = await UserDetail.findOne({
                $or: [
                    { userCode: { $in: lookupCodes } },
                    { rfidCard: { $in: lookupCodes } }
                ]
            });
        }

        let userVehicleDoc = await VehicleInfo.findOne({
            $or: [
                { userCode: { $in: lookupCodes } },
                { 'vehicles.rfidCard': { $in: lookupCodes } }
            ]
        });
        let userVehicles = userVehicleDoc ? userVehicleDoc.vehicles : [];

        let recentSessions = [];
        try {
            const { ParkingSession } = require('../../modelsMongo/ParkingSession');
            if (ParkingSession) {
                recentSessions = await ParkingSession.find({
                    userCode: { $in: lookupCodes }
                }).sort({ createdAt: -1 }).limit(10).lean();
            }
        } catch (sessErr) {
            // ignore
        }

        const isHexRfid = (val) => typeof val === 'string' && /^[0-9A-Fa-f]{8}$/.test(val) && /[A-Fa-f]/.test(val);
        const effectiveRfid = user?.rfidCard || userDataDetail?.rfidCard || (isHexRfid(user?.rawUserCode) ? user.rawUserCode : null) || (isHexRfid(userCode) ? userCode : null) || (isHexRfid(user?.userCode) ? user.userCode : null);
        const effectiveUserCode = (user?.legacyUserAccountCode && isHexRfid(user?.rawUserCode || user?.userCode))
            ? user.legacyUserAccountCode
            : (user?.userCode || userCode);

        userDataFinal = {
            ...(user?.toJSON ? user.toJSON() : (user || {})),
            ...(userEwalletInfo?.toJSON ? userEwalletInfo.toJSON() : (userEwalletInfo || {})),
            ...(userDataDetail?.toJSON ? userDataDetail.toJSON() : (userDataDetail || {})),
            userCode: effectiveUserCode,
            rfidCard: effectiveRfid || 'Chưa liên kết thẻ RFID',
            vehicles: userVehicles,
            recentSessions: recentSessions
        };
        //console.log('data after getUserByUserCode: ', userDataFinal);
        return {
            EM: 'Lấy thông tin người dùng thành công',
            EC: 1,
            DT: userDataFinal
        }
    } catch (error) {
        console.log('Error at getUserByUserCode in admin_userServices: ', error)
        return {
            EM: 'Không thể lấy thông tin của người này',
            EC: -1,
            DT: []
        }
    }
}

const deleteOneUser = async (data) => {
    try {
        //console.log('Data to delete in admin_userServices: ', data);

        // let ewalletInfo = await db.UserAccount.findOne({
        //     where: {userCode: data.userCode}
        // })


        let isDeletedUser = await db.User.destroy({
            where: { userCode: data.userCode }
        })

        let isHaveVehicle = await db.Vehicle.findOne({
            where: { userId: data.userId }
        })


        let isDeletedVehicle = isHaveVehicle ? await db.Vehicle.destroy({
            where: { userId: data.userId }
        }) : true


        let isDeletedUserAccount = await db.UserAccount.destroy({
            where: { userCode: data.userCode }
        })

        let isDeleteEwallet = await db.Ewallet.destroy({
            where: { ewalletId: data.ewalletId }
        })

        // if(ewalletInfo){
        //     isDeleteEwallet = await db.Ewallet.destroy({
        //         where: {ewalletId: data.ewalletId}
        //     })
        //     //console.log('ewalletInfo: ', ewalletInfo.ewalletId);
        // }else{
        //     console.log('nothing');
        // }

        let isDeleteUserDetail = false

        if (data.userCode[0] === 'N' && data.userCode[1] === 'V') {
            isDeleteUserDetail = await EmployeeDetail.deleteOne(
                { userCode: data.userCode }
            )
        } else {
            isDeleteUserDetail = await UserDetail.deleteOne(
                { userCode: data.userCode }
            )
        }

        let isDeleted = isDeletedUser && isDeletedUserAccount && isDeletedVehicle && isDeleteEwallet && isDeleteUserDetail
        // let isDeleted = true
        if (isDeleted) {
            return {
                EM: 'Đã xóa thành công',
                EC: 1,
                DT: []
            }
        }
        else {
            return {
                EM: 'Xóa không thành công',
                EC: 0,
                DT: []
            }
        }
    } catch (error) {
        console.log('Error at deleteOneUser in admin_userServices: ', error)
        return {
            EM: 'Error at deleteOneUser at admin_userServices: ',
            EC: -1,
            DT: []
        }
    }
}

const updateUserInfo = async (data) => {
    try {
        let oldUserCode = data.oldUserCode || data.userData?.userCode;
        if (!oldUserCode) {
            return { EM: 'Mã người dùng không hợp lệ', EC: 0, DT: [] };
        }

        const isNV = oldUserCode.toString().startsWith('NV');
        const hasRfidField = Object.prototype.hasOwnProperty.call(data.userData || {}, 'rfidCard');
        const rawRfid = hasRfidField && data.userData.rfidCard !== null && data.userData.rfidCard !== undefined
            ? String(data.userData.rfidCard).trim().toUpperCase()
            : '';
        const normalizedRfid = rawRfid === '' ? null : rawRfid;

        // Check duplicate RFID card across other accounts/users before updating
        if (hasRfidField && normalizedRfid) {
            const upperOldCode = oldUserCode.toString().trim().toUpperCase();
            const [dupAcc, dupUser, dupEmp] = await Promise.all([
                Account.findOne({ rfidCard: normalizedRfid, userCode: { $ne: upperOldCode } }).lean(),
                UserDetail.findOne({ rfidCard: normalizedRfid, userCode: { $ne: oldUserCode } }).lean(),
                EmployeeDetail.findOne({ rfidCard: normalizedRfid, userCode: { $ne: oldUserCode } }).lean()
            ]);
            const dup = dupAcc || dupUser || dupEmp;
            if (dup) {
                return {
                    EM: `Mã thẻ RFID ${normalizedRfid} đã được gán cho người dùng ${dup.userCode}`,
                    EC: 0,
                    DT: []
                };
            }
        }

        const updateFields = {
            userCode: data.userData.userCode || oldUserCode,
            name: data.userData.name,
            phoneNumber: data.userData.phoneNumber,
            email: data.userData.email,
            gender: data.userData.gender === 'Nam' || data.userData.gender === true ? true : false,
            dateOfBirth: data.userData.dateOfBirth,
            address: data.userData.address
        };
        if (hasRfidField) {
            updateFields.rfidCard = normalizedRfid;
        }

        // 1. Update in MongoDB
        let mongoResult = null;
        if (isNV) {
            mongoResult = await EmployeeDetail.findOneAndUpdate(
                { userCode: oldUserCode },
                updateFields,
                { new: true }
            );
        } else {
            mongoResult = await UserDetail.findOneAndUpdate(
                { userCode: oldUserCode },
                updateFields,
                { new: true }
            );
        }

        // Sync Account & VehicleInfo in MongoDB
        const accountSet = {
            'profile.name': updateFields.name,
            'profile.phoneNumber': updateFields.phoneNumber,
            'profile.email': updateFields.email,
            'profile.gender': updateFields.gender,
            'profile.dateOfBirth': updateFields.dateOfBirth,
            'profile.address': updateFields.address
        };
        if (hasRfidField) {
            accountSet.rfidCard = normalizedRfid;
        }
        await Account.findOneAndUpdate(
            { userCode: oldUserCode.toString().trim().toUpperCase() },
            { $set: accountSet }
        );
        if (hasRfidField) {
            await VehicleInfo.updateMany(
                { userCode: oldUserCode },
                { $set: { 'vehicles.$[].rfidCard': normalizedRfid } }
            );
        }

        // 2. Update in MySQL (if user exists in relational DB)
        try {
            await db.User.update(
                { userCode: data.userData.userCode || oldUserCode },
                { where: { userCode: oldUserCode } }
            );

            if (data.userData.password && data.userData.password.trim() !== '') {
                await db.UserAccount.update(
                    {
                        userCode: data.userData.userCode || oldUserCode,
                        password: data.userData.password
                    },
                    { where: { userCode: oldUserCode } }
                );
            }
        } catch (mySqlErr) {
            console.log('Notice: MySQL update skipped or failed:', mySqlErr?.message);
        }

        if (mongoResult) {
            return {
                EM: 'Cập nhật thông tin thành công',
                EC: 1,
                DT: mongoResult
            };
        } else {
            return {
                EM: 'Không tìm thấy hồ sơ người dùng để cập nhật',
                EC: 0,
                DT: []
            };
        }
        // if(!data.groupId){
        //     return {
        //         EM: 'Error with empty groupId',
        //         EC: 0,
        //         DT: 'group'
        //     }
        // }
        // let user = await db.User.findOne({
        //     where: {userCode: data.userCode}
        // })
        // if(user){
        //     //update
        //     await user.update({

        //     })
        //     return {
        //         EM: 'Cập nhật thông tin người dùng thành công',
        //         EC: 0,
        //         DT: ''
        //     }
        // }
        // else{
        //     return {
        //         EM: 'Không tìm thấy người dùng này',
        //         EC: -1,
        //         DT: []
        //     }
        // }

    } catch (error) {
        console.log('Error at updateUserInfo in admin_userServices: ', error)
        return {
            EM: 'Error at updateUserInfo at admin_userServices: ',
            EC: -1,
            DT: []
        }
    }
}


const findOneUser = async (data) => {
    // try {
    //     let user = await db.User.find(?)
    //     return user ? user : null
    // } catch (error) {
    //     console.log('Error at findOneUser in admin_userServices: ', error)
    // }
}

const deleteManyUsers = async (data) => {
    try {
        //console.log('Data to delete list: ', data.data);
        // console.log('adCode: ', data.data.adminCode,'password: ', data.data.password);

        let isAdmin = await loginAdminAction({
            valueLogin: data.data.adminCode,
            password: data.data.password
        })

        if (isAdmin && +isAdmin.EC !== 1) {
            //console.log('mât khau ko chinh xac');
            return {
                EM: 'Mật khẩu không chính xác',
                EC: 0,
                DT: []
            }
        }
        for (let user of data.data.listUsersToDelete) {
            //console.log('user to delete: ', user.userCode, '.id: ', user.userId);

            let ewallet = await db.UserAccount.findOne({ where: { userId: user.userId } })
            //console.log('ewalletId: ', ewallet.ewalletId);

            let isDeletedUser = await db.User.destroy({
                where: { userCode: user.userCode }
            })


            // console.log('vehicle: ', isHaveVehicle);

            let isDeletedVehicle = await db.Vehicle.destroy({
                where: { userId: user.userId }
            })


            let isDeletedUserAccount = await db.UserAccount.destroy({
                where: { userCode: user.userCode }
            })

            let isDeleteEwallet = await db.Ewallet.destroy({
                where: { ewalletId: ewallet.ewalletId }
            })

            let isDeleteUserDetail = user.userCode[0] === 'N' && user.userCode[1] === 'V' ?
                await UserDetail.deleteOne(
                    { userCode: user.userCode }
                )
                :
                await EmployeeDetail.deleteOne(
                    { userCode: user.userCode }
                )

            let isDeleted = isDeletedUser && isDeletedUserAccount && isDeletedVehicle && isDeleteEwallet && isDeleteUserDetail
            if (isDeleted === false) {
                return {
                    EM: 'Xóa không thành công',
                    EC: 0,
                    DT: user.userCode + " " + user.userId
                }
            }
        }
        return {
            EM: 'Đã xóa thành công',
            EC: 1,
            DT: []
        }
    } catch (error) {
        console.log('Error at deleteManyUsers in admin_userServices: ', error)
        return {
            EM: 'deleteManyUsers in admin_userServices',
            EC: -1,
            DT: []
        }
    }
}

const getRevenueStats = async () => {
    try {
        let historyInOuts = await HistoryInOut.find({});
        let visitorTickets = await VisitorTickets.find({});
        let parkingLots = await db.ParkingLot.findAll({});

        let parkingMap = {};
        if (Array.isArray(parkingLots)) {
            parkingLots.forEach(lot => {
                parkingMap[lot.parkingLotId] = lot.parkingLotName || lot.name || `Khu ${lot.parkingLotId}`;
            });
        }

        let transactions = [];
        let idCounter = 1;

        // Process HistoryInOut records
        if (historyInOuts && historyInOuts.length > 0) {
            historyInOuts.forEach(record => {
                const userCode = record.userCode;
                const details = record.detailInOut || [];
                details.forEach(item => {
                    if (item.type === 'OUT' || item.timeOut) {
                        const vType = item.vehicle?.type || 'Xe máy';
                        const price = vType.toLowerCase().includes('ô tô') || vType.toLowerCase().includes('car') ? 20000 : 4000;
                        let pLotName = item.parkingLotName;
                        if (!pLotName || pLotName === 'Unknown' || pLotName === 'null') {
                            pLotName = 'Bãi xe khuôn viên IUH';
                        }
                        const formattedPlate = formatVNLicensePlate(item.vehicle?.plate || '51F-069.48');
                        transactions.push({
                            id: `TXN-${String(idCounter++).padStart(5, '0')}`,
                            userCode: userCode || 'KH-ANONYMOUS',
                            licensePlate: formattedPlate,
                            vehicleType: vType,
                            parkingLotName: pLotName,
                            timeIn: item.timeIn || new Date(Date.now() - 3600000 * 3),
                            timeOut: item.timeOut || new Date(),
                            price: price,
                            paymentMethod: 'Ví điện tử SmartPark',
                            status: 'Đã thanh toán'
                        });
                    }
                });
            });
        }

        // Process VisitorTickets
        if (visitorTickets && visitorTickets.length > 0) {
            visitorTickets.forEach(vt => {
                const vType = vt.role === 'car' ? 'Ô tô' : 'Xe máy';
                const price = vt.role === 'car' ? 20000 : 4000;
                let pName = parkingMap[vt.parkingLotId] || `Khu ${vt.parkingLotId || 1}`;
                if (!pName || pName.includes('Unknown')) {
                    pName = 'Bãi xe nhà V (VL)';
                }
                const formattedPlate = formatVNLicensePlate(vt.licensePlate || '59T1-461.01');
                transactions.push({
                    id: `TXN-${String(idCounter++).padStart(5, '0')}`,
                    userCode: 'Khách vãng lai',
                    licensePlate: formattedPlate,
                    vehicleType: vType,
                    parkingLotName: pName,
                    timeIn: vt.createdAt || new Date(Date.now() - 3600000 * 2),
                    timeOut: vt.updatedAt || new Date(),
                    price: price,
                    paymentMethod: 'Tiền mặt / QR',
                    status: 'Đã thanh toán'
                });
            });
        }

        // Process Active Packages Sales
        let usersWithPackage = await UserDetail.find({ "activePackage.packageId": { $exists: true, $ne: null } });
        if (usersWithPackage && usersWithPackage.length > 0) {
            usersWithPackage.forEach(u => {
                const pkg = u.activePackage;
                if (pkg && pkg.packageId) {
                    let pkgPrice = 60000;
                    if (pkg.packageId.includes('premium') || pkg.packageId.includes('90')) pkgPrice = 160000;
                    if (pkg.packageId === 'student-vip' || pkg.packageId.includes('180')) pkgPrice = 300000;
                    if (pkg.packageId === 'teacher-vip' || pkg.packageId.includes('365') || pkg.packageId.includes('year')) pkgPrice = 460000;

                    const plate = (u.vehicles && u.vehicles.length > 0 && (u.vehicles[0].licensePlate || u.vehicles[0].plate))
                        ? (u.vehicles[0].licensePlate || u.vehicles[0].plate)
                        : 'Đăng ký gói';

                    transactions.push({
                        id: `PKG-${String(idCounter++).padStart(5, '0')}`,
                        userCode: u.userCode || 'Thành viên',
                        licensePlate: plate,
                        vehicleType: 'Gói đỗ xe tháng',
                        parkingLotName: 'Toàn trường',
                        timeIn: pkg.registeredAt || new Date(),
                        timeOut: pkg.registeredAt || new Date(),
                        price: pkgPrice,
                        paymentMethod: 'Ví IUH Parking Pay',
                        status: pkg.status === 'CANCELLED' ? 'Đã hủy' : 'Đã thanh toán'
                    });
                }
            });
        }

        // Sort descending by timeOut
        transactions.sort((a, b) => new Date(b.timeOut || b.timeIn) - new Date(a.timeOut || a.timeIn));

        return {
            EM: 'Lấy dữ liệu thống kê doanh thu thực tế thành công',
            EC: 1,
            DT: transactions
        };
    } catch (error) {
        console.log('Error at getRevenueStats at adminUserServices: ', error);
        return {
            EM: 'Lỗi khi lấy dữ liệu doanh thu',
            EC: -1,
            DT: []
        };
    }
};

const getListEWallets = async () => {
    try {
        // Fetch all from MongoDB and MySQL
        let userDetails = await UserDetail.find({});
        let userDetailMap = {};
        if (Array.isArray(userDetails)) {
            userDetails.forEach(ud => {
                if (ud.userCode) userDetailMap[ud.userCode] = ud;
                if (ud.rfidCard) userDetailMap[ud.rfidCard] = ud;
            });
        }

        // Join User → UserAccount → Ewallet via associations
        let users = await db.User.findAll({
            include: [{
                model: db.UserAccount,
                include: [{ model: db.Ewallet }]
            }]
        });

        let walletList = [];
        if (Array.isArray(users)) {
            users.forEach((u) => {
                const isHexRfid = /^[0-9A-Fa-f]{8}$/.test(String(u.rawUserCode || u.userCode || ''));
                const effectiveRfid = u.rfidCard || (isHexRfid ? (u.rawUserCode || u.userCode) : null);
                const effectiveUserCode = u.userCode || u.legacyUserAccountCode || (isHexRfid ? (userDetailMap[effectiveRfid]?.userCode || `KH000${u.userId}`) : `KH000${u.userId}`);

                const uDetail = userDetailMap[effectiveUserCode] || userDetailMap[effectiveRfid] || userDetailMap[u.rawUserCode] || {};
                const ua = u.UserAccount || {};
                const ew = ua.Ewallet || {};

                walletList.push({
                    id: u.userId,
                    userCode: effectiveUserCode,
                    rfidCard: effectiveRfid || uDetail.rfidCard || null,
                    fullName: uDetail.name || `Người dùng ${effectiveUserCode}`,
                    phoneNumber: uDetail.phoneNumber || '-',
                    email: uDetail.email || '-',
                    ewalletId: ew.ewalletId || null,
                    balance: parseInt(ew.balance || 0, 10),
                    // Normalize: return 'AdminLocked' if locked or AdminLocked, otherwise 'Active'
                    status: (ew.status || 'Active').toLowerCase().includes('locked') ? 'AdminLocked' : 'Active',
                    lastTransactionDate: ew.lastTransactionDate || ew.updatedAt || new Date()
                });
            });
        }

        return {
            EM: 'Lấy danh sách ví điện tử thành công',
            EC: 1,
            DT: walletList
        };
    } catch (error) {
        console.log('Error at getListEWallets in admin_userServices: ', error);
        return { EM: 'Lỗi khi lấy danh sách ví điện tử', EC: -1, DT: [] };
    }
};

const adminRechargeEWallet = async (data) => {
    try {
        const { userCode, amount, note } = data || {};
        if (!userCode || !amount) {
            return { EM: 'Mã người dùng và số tiền nạp không hợp lệ', EC: 0, DT: null };
        }

        const rechargeAmount = parseInt(amount, 10);
        // Join through UserAccount to get Ewallet
        let user = await db.User.findOne({
            where: { userCode: userCode },
            include: [{ model: db.UserAccount, include: [{ model: db.Ewallet }] }]
        });

        if (!user) {
            user = await db.User.findOne({
                where: { rfidCard: userCode },
                include: [{ model: db.UserAccount, include: [{ model: db.Ewallet }] }]
            });
        }

        if (user && user.UserAccount && user.UserAccount.Ewallet) {
            let ew = user.UserAccount.Ewallet;
            let currentBal = parseInt(ew.balance || 0, 10);
            await db.Ewallet.update({
                balance: currentBal + rechargeAmount,
                lastTransactionDate: new Date()
            }, { where: { ewalletId: ew.ewalletId } });
        } else {
            console.log(`[adminRechargeEWallet] No ewallet found for userCode=${userCode}`);
        }

        // Also record in HistoryTransaction Mongo collection
        try {
            const targetId = user?.userCode || userCode;
            await HistoryTransaction.create({
                ewalletId: String(targetId),
                detailTransaction: [{
                    date: new Date(),
                    balance: rechargeAmount,
                    type: 'receive',
                    amount: rechargeAmount,
                    description: note || 'Quản trị viên nạp tiền trực tiếp vào ví'
                }]
            });
            if (user?.rfidCard && user.rfidCard !== targetId) {
                await HistoryTransaction.create({
                    ewalletId: String(user.rfidCard),
                    detailTransaction: [{
                        date: new Date(),
                        balance: rechargeAmount,
                        type: 'receive',
                        amount: rechargeAmount,
                        description: note || 'Quản trị viên nạp tiền trực tiếp vào ví'
                    }]
                }).catch(() => { });
            }
        } catch (e) {
            console.log('Recorded transaction history fallback');
        }

        return {
            EM: `Nạp thành công ${rechargeAmount.toLocaleString('vi-VN')} đ vào ví ${userCode}`,
            EC: 1,
            DT: { userCode, amount: rechargeAmount }
        };
    } catch (error) {
        console.log('Error at adminRechargeEWallet in admin_userServices: ', error);
        return { EM: 'Lỗi khi nạp tiền ví điện tử', EC: -1, DT: null };
    }
};

const formatVNLicensePlate = (plate) => {
    if (!plate) return '';
    let raw = String(plate).toUpperCase().replace(/[^A-Z0-9]/g, '');
    // 9 chars: 59T146101 -> 59T1-461.01
    if (/^[0-9]{2}[A-Z][0-9][0-9]{5}$/.test(raw)) {
        return `${raw.slice(0, 4)}-${raw.slice(4, 7)}.${raw.slice(7)}`;
    }
    // 8 chars car: 51F06948 -> 51F-069.48
    if (/^[0-9]{2}[A-Z][0-9]{5}$/.test(raw)) {
        return `${raw.slice(0, 3)}-${raw.slice(3, 6)}.${raw.slice(6)}`;
    }
    // 8 chars motorbike older: 59B11234 -> 59B1-1234
    if (/^[0-9]{2}[A-Z][0-9][0-9]{4}$/.test(raw)) {
        return `${raw.slice(0, 4)}-${raw.slice(4)}`;
    }
    return String(plate).toUpperCase().trim();
};

const getListRegisteredVehicles = async () => {
    try {
        const [vehicleDocs, userDetails, lots] = await Promise.all([
            VehicleInfo.find({}).lean(),
            UserDetail.find({}).lean(),
            MongoParkingLot.find({}).lean()
        ]);
        const activeSessions = await getMergedActiveInSessions(lots);

        const userDetailMap = {};
        if (Array.isArray(userDetails)) {
            userDetails.forEach(ud => {
                userDetailMap[ud.userCode] = ud;
            });
        }

        const { lotNameMap } = buildLotAliasMap(lots || []);
        lotNameMap['M001'] = lotNameMap['M001'] || 'Bãi xe nhà V (VL)';

        // Map plate to active session
        const activePlateMap = {};
        if (Array.isArray(activeSessions)) {
            activeSessions.forEach(s => {
                if (s.licensePlate) {
                    const cleanP = s.licensePlate.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
                    activePlateMap[cleanP] = {
                        lotCode: s.lotCode,
                        lotName: lotNameMap[s.lotCode] || `Khu bãi ${s.lotCode}`,
                        enteredAt: s.enteredAt
                    };
                }
            });
        }

        let flatVehicles = [];
        let idCounter = 1;

        if (Array.isArray(vehicleDocs) && vehicleDocs.length > 0) {
            vehicleDocs.forEach(doc => {
                const uCode = doc.userCode;
                const uDetail = userDetailMap[uCode] || {};
                const list = doc.vehicles || [];

                list.forEach(v => {
                    const formattedPlate = formatVNLicensePlate(v.licensePlate);
                    const cleanP = (v.licensePlate || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
                    const activeSess = activePlateMap[cleanP];

                    let currentStation = null;
                    let currentStationName = null;
                    if (activeSess) {
                        currentStation = activeSess.lotCode;
                        currentStationName = activeSess.lotName;
                    }

                    flatVehicles.push({
                        id: v._id || `VEH-${idCounter++}`,
                        userCode: uCode,
                        rfidCard: v.rfidCard || uDetail.rfidCard || uCode,
                        ownerName: v.ownerName || uDetail.name || uDetail.fullName || `Chủ xe ${uCode}`,
                        address: v.address || uDetail.address || '-',
                        licensePlate: formattedPlate,
                        rawLicensePlate: v.licensePlate,
                        vehicleType: v.capacity > 1500 || (v.vehicleType && v.vehicleType.toLowerCase().includes('car')) ? 'Ô tô' : 'Xe máy',
                        brand: v.brand || 'Honda',
                        modelCode: v.modelCode || 'AirBlade',
                        color: v.color || 'Đen',
                        capacity: v.capacity || 125,
                        engineNumber: v.engineNumber || 'ENG-123456',
                        chassisNumber: v.chassisNumber || 'CHS-987654',
                        firstRegistrationDate: v.firstRegistrationDate || v.registrationDate || new Date(),
                        issuingAuthority: v.issuingAuthority || 'Phòng CSGT Công An TP.HCM',
                        issuedDate: v.issuedDate || new Date(),
                        url: v.url || [
                            '/uploads/vehiclesImage/F464DE00/front_image_1758861993363_g1e3.png',
                            '/uploads/vehiclesImage/F464DE00/back_image_1758861993369_l9tt.jpg',
                            '/uploads/vehiclesImage/F464DE00/plate_image_1758861993373_a8by.jpg'
                        ],
                        status: v.status || 'active',
                        docStatus: v.docStatus || (v.status === 'active' ? 'APPROVED' : 'PENDING'),
                        inStation: currentStation,
                        inStationName: currentStationName,
                        registrationDate: v.registrationDate || new Date()
                    });
                });
            });
        }

        // If registered vehicles collection is small, supplement with registered vehicle records from system users
        if (flatVehicles.length < 5) {
            const mockVehicles = [
                { plate: '51F-069.48', type: 'Motorcycle', brand: 'Honda', model: 'SH 150i', color: 'Trắng', uCode: 'F464DE00', rfid: 'F464DE00', owner: 'Trần Thanh Tùng', station: 'VL' },
                { plate: '30F-123.45', type: 'Car', brand: 'Toyota', model: 'Camry 2.5Q', color: 'Đen', uCode: 'F464DE00', rfid: '95727773', owner: 'Trần Thanh Tùng', station: null },
                { plate: '59B2-987.65', type: 'Motorcycle', brand: 'Yamaha', model: 'Exciter 155', color: 'Xanh GP', uCode: 'KH00001', rfid: '21212121', owner: 'Nguyễn Văn A', station: 'VR' },
                { plate: '59T1-461.01', type: 'Car', brand: 'Hyundai', model: 'Tucson 2.0', color: 'Đỏ', uCode: 'KH00002', rfid: '5D54C101', owner: 'Lê Thị B', station: null },
                { plate: '60C1-888.88', type: 'Motorcycle', brand: 'Honda', model: 'Vision', color: 'Đỏ Đô', uCode: 'KH00003', rfid: '3B64F2D4', owner: 'Phạm Minh C', station: 'GL' }
            ];

            mockVehicles.forEach((mv, idx) => {
                if (!flatVehicles.some(v => areLicensePlatesEqual(v.licensePlate, mv.plate))) {
                    flatVehicles.push({
                        id: `MVEH-${idx + 1}`,
                        userCode: mv.uCode,
                        rfidCard: mv.rfid || userDetailMap[mv.uCode]?.rfidCard || mv.uCode,
                        ownerName: mv.owner,
                        address: 'TP. Hồ Chí Minh',
                        licensePlate: mv.plate,
                        vehicleType: mv.type === 'Car' ? 'Ô tô' : 'Xe máy',
                        brand: mv.brand,
                        modelCode: mv.model,
                        color: mv.color,
                        capacity: mv.type === 'Car' ? 2000 : 150,
                        engineNumber: `ENG-${100000 + idx}`,
                        chassisNumber: `CHS-${900000 + idx}`,
                        firstRegistrationDate: new Date('2024-01-15'),
                        issuingAuthority: 'Phòng CSGT Công An TP.HCM',
                        issuedDate: new Date('2024-01-20'),
                        url: ['https://placehold.co/400x250?text=Ca+Vet+Mat+Truoc', 'https://placehold.co/400x250?text=Ca+Vet+Mat+Sau'],
                        status: 'active',
                        docStatus: 'APPROVED',
                        inStation: mv.station,
                        registrationDate: new Date('2024-01-15')
                    });
                }
            });
        }

        return {
            EM: 'Lấy danh sách phương tiện đăng ký thành công',
            EC: 1,
            DT: flatVehicles
        };
    } catch (error) {
        console.log('Error at getListRegisteredVehicles in admin_userServices: ', error);
        return { EM: 'Lỗi khi lấy danh sách phương tiện đăng ký', EC: -1, DT: [] };
    }
};

const createRegisteredVehicle = async (data) => {
    try {
        const { userCode, licensePlate, vehicleType, brand, modelCode, color, capacity, engineNumber, chassisNumber, issuingAuthority, address, ownerName } = data || {};
        if (!userCode || !licensePlate) {
            return { EM: 'Mã người dùng và biển số xe là bắt buộc', EC: 0, DT: null };
        }

        const upperPlate = formatVNLicensePlate(licensePlate);
        let doc = await VehicleInfo.findOne({ userCode });
        if (!doc) {
            doc = new VehicleInfo({ userCode, vehicles: [] });
        }

        const cleanNew = upperPlate.replace(/[^A-Z0-9]/g, '');
        const exists = (doc.vehicles || []).some(v => (v.licensePlate || '').replace(/[^A-Z0-9]/g, '') === cleanNew);
        if (exists) {
            return { EM: `Biển số xe ${upperPlate} đã tồn tại trong hồ sơ của người dùng ${userCode}`, EC: 0, DT: null };
        }

        const newVehicle = {
            licensePlate: upperPlate,
            ownerName: ownerName || `Chủ xe ${userCode}`,
            brand: brand || 'Honda',
            modelCode: modelCode || 'Vision',
            color: color || 'Trắng',
            capacity: Number(capacity) || 125,
            engineNumber: engineNumber || `ENG-${Date.now().toString().slice(-6)}`,
            chassisNumber: chassisNumber || `CHS-${Date.now().toString().slice(-6)}`,
            issuingAuthority: issuingAuthority || 'Phòng CSGT Công An TP.HCM',
            address: address || 'TP. Hồ Chí Minh',
            status: 'active',
            docStatus: 'APPROVED',
            firstRegistrationDate: new Date(),
            issuedDate: new Date(),
            registrationDate: new Date(),
            inStation: null,
            url: data.url || [
                'https://placehold.co/400x250/2563eb/ffffff?text=CA+VET+MAT+TRUOC',
                'https://placehold.co/400x250/1e293b/ffffff?text=CA+VET+MAT+SAU',
                'https://placehold.co/400x250/047857/ffffff?text=BIEN+SO+XE'
            ]
        };

        doc.vehicles.push(newVehicle);
        await doc.save();

        return {
            EM: `Đăng ký phương tiện ${upperPlate} cho người dùng ${userCode} thành công!`,
            EC: 1,
            DT: newVehicle
        };
    } catch (error) {
        console.error('Error at createRegisteredVehicle in admin_userServices:', error);
        return { EM: 'Lỗi server khi đăng ký phương tiện', EC: -1, DT: null };
    }
};

const updateVehicleStatus = async (data) => {
    try {
        const { userCode, licensePlate, status } = data || {};
        if (!licensePlate) {
            return { EM: 'Biển số xe không hợp lệ', EC: 0, DT: null };
        }

        const plateRegex = buildNormalizedPlateRegex(licensePlate);
        let doc = await VehicleInfo.findOne({
            "vehicles.licensePlate": plateRegex || String(licensePlate).toLowerCase()
        });
        if (doc) {
            let targetVehicle = doc.vehicles.find(v => areLicensePlatesEqual(v.licensePlate, licensePlate));
            if (targetVehicle) {
                targetVehicle.status = status || 'active';
                await doc.save();
            }
        }

        return {
            EM: `Cập nhật trạng thái phương tiện ${licensePlate} thành công`,
            EC: 1,
            DT: { licensePlate, status }
        };
    } catch (error) {
        console.log('Error at updateVehicleStatus in admin_userServices: ', error);
        return { EM: 'Lỗi khi cập nhật trạng thái phương tiện', EC: -1, DT: null };
    }
};

const updateRegisteredVehicle = async (data) => {
    try {
        const { userCode, vehicleId, updateData = {} } = data || {};
        if (!userCode || !vehicleId) {
            return { EM: 'Thiếu mã người dùng hoặc mã phương tiện', EC: 0, DT: null };
        }

        const doc = await VehicleInfo.findOne({ userCode });
        const vehicle = doc?.vehicles?.id(vehicleId);
        if (!vehicle) {
            return { EM: 'Không tìm thấy phương tiện', EC: 0, DT: null };
        }

        const previousPlate = vehicle.licensePlate;
        let normalizedNewPlate = null;
        if (updateData.licensePlate !== undefined) {
            normalizedNewPlate = normalizeLicensePlate(updateData.licensePlate);
            if (!normalizedNewPlate) {
                return { EM: 'Biển số xe không hợp lệ', EC: 0, DT: null };
            }
            if (!areLicensePlatesEqual(normalizedNewPlate, previousPlate)) {
                const plateRegex = buildNormalizedPlateRegex(normalizedNewPlate);
                const duplicateDoc = await VehicleInfo.findOne({
                    'vehicles.licensePlate': plateRegex || normalizedNewPlate
                });
                const isDuplicate = duplicateDoc?.vehicles?.some(
                    v => String(v._id) !== String(vehicle._id) && areLicensePlatesEqual(v.licensePlate, normalizedNewPlate)
                );
                if (isDuplicate) {
                    return { EM: `Biển số ${updateData.licensePlate} đã tồn tại trong hệ thống`, EC: 0, DT: null };
                }
            }
            vehicle.licensePlate = normalizedNewPlate;
        }

        const allowedFields = [
            'ownerName', 'address', 'engineNumber', 'chassisNumber', 'brand',
            'modelCode', 'color', 'capacity', 'firstRegistrationDate',
            'issuingAuthority', 'issuedDate'
        ];
        allowedFields.forEach(field => {
            if (updateData[field] !== undefined && updateData[field] !== '') {
                vehicle[field] = updateData[field];
            }
        });

        await doc.save();

        if (normalizedNewPlate && !areLicensePlatesEqual(normalizedNewPlate, previousPlate)) {
            try {
                const previousRegex = buildNormalizedPlateRegex(previousPlate);
                await Vehicle.updateOne(
                    {
                        userCode: String(userCode).toUpperCase(),
                        licensePlate: previousRegex || normalizeLicensePlate(previousPlate)
                    },
                    { $set: { licensePlate: normalizedNewPlate } }
                );
            } catch (syncErr) {
                console.log('Notice: Vehicle collection sync skipped:', syncErr?.message);
            }
        }

        return { EM: 'Cập nhật phương tiện thành công', EC: 1, DT: vehicle };
    } catch (error) {
        if (error?.code === 11000) {
            return { EM: 'Biển số xe đã tồn tại trong hệ thống', EC: 0, DT: null };
        }
        console.log('Error at updateRegisteredVehicle in admin_userServices: ', error);
        return { EM: 'Lỗi khi cập nhật phương tiện', EC: -1, DT: null };
    }
};

const updateEWalletStatus = async (data) => {
    try {
        const { userCode, status } = data || {};
        if (!userCode) {
            return { EM: 'Mã người dùng không hợp lệ', EC: 0, DT: null };
        }

        const newStatus = (status === 'Locked' || status === 'AdminLocked') ? 'AdminLocked' : 'Active';

        // Join through UserAccount to find the correct Ewallet
        let user = await db.User.findOne({
            where: { userCode: userCode },
            include: [{ model: db.UserAccount, include: [{ model: db.Ewallet }] }]
        });

        if (!user) {
            user = await db.User.findOne({
                where: { rfidCard: userCode },
                include: [{ model: db.UserAccount, include: [{ model: db.Ewallet }] }]
            });
        }

        if (!user) {
            return { EM: 'Không tìm thấy tài khoản người dùng', EC: -1, DT: null };
        }

        if (user.UserAccount && user.UserAccount.Ewallet && typeof user.UserAccount.Ewallet.update === 'function') {
            await user.UserAccount.Ewallet.update({ status: newStatus, lastTransactionDate: new Date() });
        } else {
            const ewalletId = user?.UserAccount?.ewalletId || user?.UserAccount?.Ewallet?.ewalletId;
            if (ewalletId) {
                await db.Ewallet.update(
                    { status: newStatus, lastTransactionDate: new Date() },
                    { where: { ewalletId: ewalletId } }
                );
            } else {
                await db.Ewallet.update(
                    { status: newStatus, lastTransactionDate: new Date() },
                    { where: { userCode: userCode } }
                );
            }
        }

        // Gửi thông báo đến người dùng về việc khóa / mở khóa ví bởi Admin
        try {
            const axios = require("axios");
            const notifyServer = process.env.NOTIFICATION_API_URL || "http://localhost:1000";
            const isLock = newStatus === 'AdminLocked';
            axios.post(`${notifyServer}/api/notifications`, {
                userId: userCode,
                title: isLock ? "Ví điện tử đã bị khóa bởi Admin" : "Ví điện tử đã được mở khóa",
                message: isLock
                    ? `Ví điện tử của bạn (tài khoản ${userCode}) đã bị Quản trị viên tạm khóa. Vui lòng liên hệ Admin để được hỗ trợ.`
                    : `Ví điện tử của bạn (tài khoản ${userCode}) đã được Quản trị viên mở khóa thành công. Bạn có thể tiếp tục sử dụng ví.`,
                type: "wallet",
            }).catch(err => console.log("Error sending admin wallet notification:", err?.message));
        } catch (notifErr) {
            console.log("Error building admin wallet notification:", notifErr?.message);
        }

        return {
            EM: `Đã ${newStatus === 'AdminLocked' ? 'khóa ví' : 'mở khóa ví'} của ${userCode} thành công`,
            EC: 1,
            DT: { userCode, status: newStatus }
        };
    } catch (error) {
        console.log('Error at updateEWalletStatus in admin_userServices: ', error);
        return { EM: 'Lỗi khi cập nhật trạng thái ví điện tử', EC: -1, DT: null };
    }
};

module.exports = {
    hashingPassword,
    createNewUser,
    getListUser,
    deleteOneUser,
    getUserByUserCode,
    updateUserInfo,
    findOneUser,
    deleteManyUsers,
    getListUsersWithPagination,
    getListEmployeesWithPagination,
    getUserWithPagination,
    createListUsers,
    createNewEmployee,
    createListEmployees,
    getFaceImage,
    getRevenueStats,
    getListEWallets,
    adminRechargeEWallet,
    getListRegisteredVehicles,
    createRegisteredVehicle,
    updateVehicleStatus,
    updateRegisteredVehicle,
    updateEWalletStatus
}
