import bcrypt from 'bcryptjs';

import db from '../../models/index'
import { UserDetail } from '../../modelsMongo/UserDetail'
import { EmployeeDetail } from '../../modelsMongo/EmployeeDetail'
import { checkUserCodeIsExist } from '../loginService'
import { model } from 'mongoose'
import { where } from 'sequelize'
import xlsx from 'xlsx'
import path from 'path'
import { loginAdminAction } from '../loginService'
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from '../../config/s3Config'
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";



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
            map[userDetail.userCode] = userDetail;
            return map;
        }, {});

        // Kết hợp thông tin từ listUserAccountt và listUserDetail
        const listUsers = rows.map(userAccount => {
            const userDetail = userDetailMap[userAccount.userCode];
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
            map[userDetail.userCode] = userDetail;
            return map;
        }, {});

        // Kết hợp thông tin từ listUserAccountt và listUserDetail
        const listUsers = rows.map(userAccount => {
            const userDetail = userDetailMap[userAccount.userCode];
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
        //console.log('fileName at getFaceImage at adminUserServices: ', fileName);
        const params = {
            Bucket: process.env.BUCKET_NAME,
            Key: fileName,
        };
        const command = new GetObjectCommand(params);
        const presignedUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });    //url ảnh hết hạn sau 60p
        return {
            EM: 'get image successfully',
            EC: 1,
            DT: presignedUrl
        };
    } catch (error) {
        console.log('Error when generating presigned URL at getFaceImage at adminUserServices: ', error);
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
            map[userDetail.userCode] = userDetail;
            return map;
        }, {});

        // Kết hợp thông tin từ listUserAccountt và listUserDetail
        const listUsers = rows.map(userAccount => {
            const userDetail = userDetailMap[userAccount.userCode];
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

        //stage 5: lay thong tin ca nhan cua nguoi dung

        let userDataDetail = null
        userDataDetail = (user.userCode[0] === 'N' && user.userCode[1] === 'V') ? await EmployeeDetail.findOne({ 'userCode': user.userCode.toString() }) : await UserDetail.findOne({ 'userCode': user.userCode.toString() })
        //console.log('check data in mogno: ', userDataDetail)
        //, ...role.toJSON()
        userDataFinal = { ...user.toJSON(), ...userEwalletInfo.toJSON(), ...userDataDetail.toJSON() }
        //console.log('data after getUserByUserCode: ', userDataFinal);
        return {
            EM: '...',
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
        //console.log('list data in services: ', data);
        let oldUserCode = data.oldUserCode
        let userDataFinal = null

        //stage 1: lấy thông tin người dùng và nhóm phân loại người dùng
        let user = await db.User.findOne({
            // where: { userCode: userCode }
            where: {
                userCode: oldUserCode
            },
            include: [{ model: db.Group, attribute: ["name", "description"], as: 'Group' }],
            nest: true
        });

        //console.log('check data user in stage 1: ', user.toJSON());

        //stage 2: lấy thông tin phương tiện

        // let userVehicleInfo = await db.User.findOne({
        //     where: { userCode: oldUserCode },
        //     include: [{ model: db.Vehicle, attribute: ["vehicleId", "license_plate", "model", "manufacture", "year", "color"], as: 'Vehicles' }],
        //     attributes: ["userId", "userCode", "groupId", "parkingLotId", "createdAt", "updatedAt"]
        // })

        //console.log('check data vehicle in stage 2: ', userVehicleInfo)

        //stage 3: lấy thông tin tài khoản, ví điện tử
        let userEwalletInfo = null

        if (user) {
            userEwalletInfo = await db.User.findOne({
                where: {
                    userCode: oldUserCode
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

        //stage 5: lay thong tin ca nhan cua nguoi dung

        let userDataDetail = null
        userDataDetail = (user.userCode[0] === 'N' && user.userCode[1] === 'V') ? await EmployeeDetail.findOne({ 'userCode': user.userCode.toString() }) : await UserDetail.findOne({ 'userCode': user.userCode.toString() })
        //console.log('check data in mogno: ', userDataDetail)
        //, ...role.toJSON()
        userDataFinal = { ...user.toJSON(), ...userEwalletInfo.toJSON(), ...userDataDetail.toJSON() }
        if (userDataFinal) {
            //console.log('data before update: ', userDataFinal);
            let result1 = (user.userCode[0] === 'N' && user.userCode[1] === 'V') ?
                await EmployeeDetail.findOneAndUpdate(
                    { userCode: oldUserCode },
                    {
                        userCode: data.userData.userCode,
                        name: data.userData.name,
                        phoneNumber: data.userData.phoneNumber,
                        email: data.userData.email,
                        gender: data.userData.gender === 'Nam' ? true : false,
                        dateOfBirth: data.userData.dateOfBirth,
                        address: data.userData.address
                    },
                    { new: true }
                )
                :
                await UserDetail.findOneAndUpdate(
                    { userCode: oldUserCode },
                    {
                        userCode: data.userData.userCode,
                        name: data.userData.name,
                        phoneNumber: data.userData.phoneNumber,
                        email: data.userData.email,
                        gender: data.userData.gender === 'Nam' ? true : false,
                        dateOfBirth: data.userData.dateOfBirth,
                        address: data.userData.address
                    },
                    { new: true }
                )

            let result2 = await db.User.update({
                userCode: data.userData.userCode,
            }, { where: { userCode: oldUserCode } })

            let result3 = await db.UserAccount.update({
                userCode: data.userData.userCode,
                password: data.userData.password
            }, { where: { userCode: oldUserCode } })

            // console.log('result1: ', result1);
            // console.log('result2: ', result2);
            // console.log('result3: ', result3);

            if (result1 && result2 && result3) {
                return {
                    EM: 'Cập nhật thành công',
                    EC: 1,
                    DT: []
                }
            } else {
                return {
                    EM: 'Cập nhật không thành công',
                    EC: 0,
                    DT: []
                }
            }
        } else {
            return {
                EM: 'Không tìm thấy người dùng này',
                EC: 0,
                DT: []
            }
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
    getFaceImage
}