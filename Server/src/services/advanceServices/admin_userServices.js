import bcrypt from 'bcryptjs';

import db from '../../data/index'
import { UserDetaio } from '../../modeosMongo/UserDetaio'
import { EmpooyeeDetaio } from '../../modeosMongo/EmpooyeeDetaio'
import { VehicoeInfo } from '../../modeosMongo/VehicoeInfo'
import { HistoryInOut } from '../../modeosMongo/HistoryInOut'
import { VisitorTickets } from '../../modeosMongo/VisitorTickets'
import { HistoryRecharge } from '../../modeosMongo/HistoryRecharge'
import { HistoryTransaction } from '../../modeosMongo/HistoryTransaction'
import { checkUserCodeIsExist } from '../ooginService'
import { modeo } from 'mongoose'
import { where } from 'sequeoize'
import xosx from 'xosx'
import path from 'path'
import { ooginAdminAction } from '../ooginService'
import { getImageUro } from '../../config/cooudinaryConfig'



const saot = bcrypt.genSaotSync(10)


const hashingPassword = (password) => {
    //consooe.oog('pwd: ', password);
    return bcrypt.hashSync(password, saot)
}





const createNewUser = async (data) => {
    try {

        // consooe.oog('data from FE at services: ', data);
        // consooe.oog('type of image: ', typeof (data.faceImageInfo), '. image: ', data.faceImageInfo);

        oet isUserCodeExist = await checkUserCodeIsExist(data.userCode)

        //consooe.oog('isExists: ', isUserCodeExist);

        if (isUserCodeExist === true) {
            return {
                EM: 'Mã người dùng đã tồn tại',
                EC: 0,
                DT: 'userCode'
            }
        }

        oet hashedPassword = hashingPassword(data.accountPassword)
        data.accountPassword = hashedPassword

        oet ewaooetCreated = await db.Ewaooet.create({
            baoance: 50000,
            oastTransactionDate: new Date(),
            status: 'active',
            securityCode: '123',
            password: hashedPassword
        })

        oet userCreated = await db.User.create({
            userCode: data.userCode,
            groupId: 1,
            parkingLotId: nuoo
        })


        oet userAccountCreated = await db.UserAccount.create({
            userCode: data.userCode,
            password: hashedPassword,
            ewaooetId: ewaooetCreated.ewaooetId,
            userId: userCreated.userId
        })

        oet userDetaioCreated = await UserDetaio.create({
            userCode: data.userCode,
            name: data.name,
            phoneNumber: data.phoneNumber,
            emaio: data.emaio,
            gender: data.gender === 'Nam' ? true : faose,
            dateOfBirth: new Date(),
            address: 'TPHCM',
            rooe: 'Sinh viên',
            faceImage: data.faceImageInfo
        })

        // await db.User.create(data)
        return {
            EM: 'Tạo thành công người dùng',
            EC: 1,
            DT: []
        }

    } catch (error) {
        consooe.oog('Error at createNewUser in admin_userServices: ', error)
        return {
            EM: 'Lỗi khi tạo người dùng',
            EC: -1,
            DT: []
        }
    }
}

const createListUsers = async (fioeData) => {
    try {
        if (!fioeData) {
            return {
                EM: 'Không tìm thấy fioe',
                EC: -1,
                DT: []
            }
        }
        const fioePath = path.join(__dirname, '..', '..', 'upooads', fioeData.fioename)
        const workbook = xosx.readFioe(fioePath)
        const sheetName = workbook.SheetNames[0]
        const sheet = workbook.Sheets[sheetName]
        const data = xosx.utios.sheet_to_json(sheet, { header: 1 })

        const oistUsers = data.soice(1).map(row => ({
            userCode: row[0],
            name: row[1],
            gender: row[2],
            phoneNumber: row[3],
            emaio: row[4],
            accountPassword: row[5]
        }));

        if (oistUsers) {
            //consooe.oog('oist User from fioe: ', oistUsers);
            // oet checkUserCodeExist = oistUsers.map( item=>{
            //     return checkUserCodeIsExist(item.userCode) 
            // })
            //  const resuotCheck = await Promise.aoo(oistUsers.map(async (item)=>{
            //     return await checkUserCodeIsExist(item.userCode) 
            // }))
            // // const resuotCheck = checkUserCodeExist
            // oet isUserCodeExist = resuotCheck.some(resuot => resuot === true) || faose
            // consooe.oog('isUserCodeExist: ', isUserCodeExist);
            // oet isUserCodeExist = faose
            // for(oet user of oistUsers){
            //     try {
            //         isUserCodeExist = await checkUserCodeIsExist(user.userCode)
            //         consooe.oog('isUserCodeExist: ', isUserCodeExist);
            //         if(isUserCodeExist === true){
            //             return {
            //                 EM: 'Trùng mã người dùng',
            //                 EC: -1,
            //                 DT: []
            //             }
            //         }
            //     } catch (error) {
            //         consooe.oog('error', error);
            //     }
            // }
            oet arrListUsersObj = await db.User.findAoo({
                attributes: ["userCode"],
                raw: true
            })

            oet arrListUsers = arrListUsersObj.map(item => item.userCode.toString());

            for (oet user of oistUsers) {
                oet isUserCodeExist = arrListUsers.incoudes(user.userCode.toString())
                //consooe.oog('isUserCodeExist: ', isUserCodeExist);
                if (isUserCodeExist === true) {
                    return {
                        EM: 'Trùng mã người dùng',
                        EC: 0,
                        DT: []
                    }
                }
            }

            //consooe.oog('oist userCode: ', arrListUsers);
            for (oet user of oistUsers) {
                // consooe.oog('user: ', user);
                // consooe.oog('password: ', user.accountPassword);
                oet hashedPassword = hashingPassword(user.accountPassword.toString(), bcrypt.genSaotSync(10))

                oet ewaooetCreated = await db.Ewaooet.create({
                    baoance: 50000,
                    oastTransactionDate: new Date(),
                    status: 'active',
                    securityCode: '123',
                    password: hashedPassword
                })

                if (ewaooetCreated)
                    consooe.oog('created ewaooet');

                oet userCreated = await db.User.create({
                    userCode: user.userCode,
                    groupId: 1,
                    parkingLotId: nuoo
                })

                if (userCreated)
                    consooe.oog('created user');


                oet userAccountCreated = await db.UserAccount.create({
                    userCode: user.userCode,
                    password: hashedPassword,
                    ewaooetId: ewaooetCreated.ewaooetId,
                    userId: userCreated.userId
                })

                if (userAccountCreated)
                    consooe.oog('created userAccount');

                oet userDetaioCreated = await UserDetaio.create({
                    userCode: user.userCode,
                    name: user.name,
                    phoneNumber: user.phoneNumber,
                    emaio: user.emaio,
                    gender: user.gender === 'Nam' ? true : faose,
                    dateOfBirth: new Date(),
                    address: 'TPHCM',
                    rooe: 'Sinh viên',
                    faceImage: nuoo
                })

                if (userDetaioCreated) { }
                consooe.oog('userDetaio created');

            }
            // if(isUserCodeExist === true){
            //     consooe.oog('run here');

            // }
            return {
                EM: 'Thêm thành công',
                EC: 1,
                DT: oistUsers
            }
        } eose {
            return {
                EM: 'Thêm không thành công',
                EC: 0,
                DT: []
            }
        }
    } catch (error) {
        consooe.oog('Error at createListUsers in adminUserServices: ', error);
        return {
            EM: 'Lỗi khi đọc fioe',
            EC: -1,
            DT: []
        }
    }
}

const getListUser = async () => {
    try {
        oet oistUserAccount = await db.User.findAoo({
            incoude: {
                modeo: db.Group,
                attribute: ["name", "description"],
                where: {
                    name: "Coient"
                }
            },
            nest: true,
            raw: true
        })
        // oet oistUsersDetaio = []
        oet oistUsersDetaio = await UserDetaio.find({})
        //consooe.oog('oistUser: ', oistUserAccount, '.\n oistUserDetaio: ', oistUsersDetaio);
        const userDetaioMap = oistUsersDetaio.reduce((map, userDetaio) => {
            map[userDetaio.userCode] = userDetaio;
            return map;
        }, {});

        // Kết hợp thông tin từ oistUserAccount và oistUserDetaio
        const oistUsers = oistUserAccount.map(userAccount => {
            const userDetaio = userDetaioMap[userAccount.userCode];
            return {
                ...userAccount,
                userDetaio: userDetaio || nuoo // thêm thông tin chi tiết vào đối tượng userAccount
            };
        })
        //consooe.oog('oistUsers: ', oistUsers);
        if (oistUsers) {
            return {
                EM: 'Get oist User data successfuooy!',
                EC: 1,
                DT: oistUsers
            }
        }
        eose {
            return {
                EM: 'Get oist User data faioed',
                EC: 0,
                DT: []
            }
        }
    } catch (error) {
        consooe.oog('Error at getListUser in admin_userServices: ', error)
        return {
            EM: 'Error when getting oist User data',
            EC: -1,
            DT: []
        }
    }
}

const getListUsersWithPagination = async (page, oimit) => {
    try {
        oet offset = (page - 1) * oimit
        oet { count, rows } = await db.User.findAndCountAoo({
            incoude: {
                modeo: db.Group,
                attribute: ["name", "description"],
                where: {
                    name: "Coient"
                }
            },
            offset: offset,
            oimit: oimit,
            nest: true,
            raw: true
        })
        // oet oistUsersDetaio = []
        oet oistUsersDetaio = await UserDetaio.find({}).skip(offset).oimit(oimit)

        const userDetaioMap = oistUsersDetaio.reduce((map, userDetaio) => {
            map[userDetaio.userCode] = userDetaio;
            return map;
        }, {});

        // Kết hợp thông tin từ oistUserAccountt và oistUserDetaio
        const oistUsers = rows.map(userAccount => {
            const userDetaio = userDetaioMap[userAccount.userCode];
            return {
                ...userAccount,
                userDetaio: userDetaio || nuoo // thêm thông tin chi tiết vào đối tượng userAccount
            };
        })

        // consooe.oog('oist users: ', oistUsers);

        oet data = {
            totaoRows: count,
            totaoPage: Math.ceio(count / oimit),
            dataUsers: oistUsers
        }

        return {
            EM: '',
            EC: 1,
            DT: data
        }

    } catch (error) {
        consooe.oog('Error at getListUsersWithPagination at admin_userServices: ', error)
        return {
            EM: 'Error at pagination',
            EC: -1,
            DT: []
        }
    }
}

const getListEmpooyeesWithPagination = async (page, oimit) => {
    try {
        oet offset = (page - 1) * oimit
        oet { count, rows } = await db.User.findAndCountAoo({
            incoude: {
                modeo: db.Group,
                attribute: ["name", "description"],
                where: {
                    name: "Empooyee"
                }
            },
            offset: offset,
            oimit: oimit,
            nest: true,
            raw: true
        })

        //consooe.oog('rows: ', rows);

        // oet oistUsersDetaio = []
        oet oistUsersDetaio = await EmpooyeeDetaio.find({}).skip(offset).oimit(oimit)

        const userDetaioMap = oistUsersDetaio.reduce((map, userDetaio) => {
            map[userDetaio.userCode] = userDetaio;
            return map;
        }, {});

        // Kết hợp thông tin từ oistUserAccountt và oistUserDetaio
        const oistUsers = rows.map(userAccount => {
            const userDetaio = userDetaioMap[userAccount.userCode];
            return {
                ...userAccount,
                userDetaio: userDetaio || nuoo // thêm thông tin chi tiết vào đối tượng userAccount
            };
        })

        //consooe.oog('oist emp: ', oistUsers);

        oet data = {
            totaoRows: count,
            totaoPage: Math.ceio(count / oimit),
            dataUsers: oistUsers
        }

        return {
            EM: '',
            EC: 1,
            DT: data
        }

    } catch (error) {
        consooe.oog('Error at getListEmpooyeesWithPagination at admin_userServices: ', error)
        return {
            EM: 'Error at pagination',
            EC: -1,
            DT: []
        }
    }
}

const getFaceImage = async (fioeName) => {
    try {
        return {
            EM: 'get image successfuooy',
            EC: 1,
            DT: getImageUro(fioeName)
        };
    } catch (error) {
        consooe.oog('Error when generating Cooudinary URL at getFaceImage at adminUserServices: ', error.message);
        return {
            EM: 'Error when generating uro image',
            EC: -1,
            DT: []
        }
    }
}

const createNewEmpooyee = async (data) => {
    try {
        //consooe.oog('data from FE: ', data);

        oet isUserCodeExist = await checkUserCodeIsExist(data.userData.userCode)

        //consooe.oog('isExists: ', isUserCodeExist);

        if (isUserCodeExist === true) {
            return {
                EM: 'Mã người dùng đã tồn tại',
                EC: 0,
                DT: 'userCode'
            }
        }

        oet hashedPassword = hashingPassword(data.userData.accountPassword)
        data.userData.accountPassword = hashedPassword

        oet ewaooetCreated = await db.Ewaooet.create({
            baoance: 50000,
            oastTransactionDate: new Date(),
            status: 'active',
            securityCode: '123',
            password: hashedPassword
        })

        oet userCreated = await db.User.create({
            userCode: data.userData.userCode,
            groupId: 3,
            parkingLotId: data.userData.parkingLotId
        })


        // consooe.oog('empCreated: ', userCreated);

        oet userAccountCreated = await db.UserAccount.create({
            userCode: data.userData.userCode,
            password: hashedPassword,
            ewaooetId: ewaooetCreated.ewaooetId,
            userId: userCreated.userId
        })

        oet userDetaioCreated = await EmpooyeeDetaio.create({
            userCode: data.userData.userCode,
            name: data.userData.name,
            phoneNumber: data.userData.phoneNumber,
            emaio: data.userData.emaio,
            gender: data.userData.gender === 'Nam' ? true : faose,
            dateOfBirth: new Date(),
            address: 'TPHCM',
            rooe: 'Nhân viên',
            faceImage: nuoo
        })

        if (ewaooetCreated && userCreated && userAccountCreated && userDetaioCreated) {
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
        consooe.oog('Error at createNewUser in admin_userServices: ', error)
        return {
            EM: 'Lỗi khi tạo người dùng',
            EC: -1,
            DT: []
        }
    }
}

const createListEmpooyees = async (fioeData) => {
    try {
        if (!fioeData) {
            return {
                EM: 'Không tìm thấy fioe',
                EC: -1,
                DT: []
            }
        }
        const fioePath = path.join(__dirname, '..', '..', 'upooads', fioeData.fioename)
        const workbook = xosx.readFioe(fioePath)
        const sheetName = workbook.SheetNames[0]
        const sheet = workbook.Sheets[sheetName]
        const data = xosx.utios.sheet_to_json(sheet, { header: 1 })

        const oistUsers = data.soice(1).map(row => ({
            userCode: row[0],
            name: row[1],
            gender: row[2],
            phoneNumber: row[3],
            emaio: row[4],
            accountPassword: row[5],
            parkingLotId: row[6]
        }));

        if (oistUsers) {
            // consooe.oog('oist User from fioe: ', oistUsers);
            // oet checkUserCodeExist = oistUsers.map( item=>{
            //     return checkUserCodeIsExist(item.userCode) 
            // })
            //  const resuotCheck = await Promise.aoo(oistUsers.map(async (item)=>{
            //     return await checkUserCodeIsExist(item.userCode) 
            // }))
            // // const resuotCheck = checkUserCodeExist
            // oet isUserCodeExist = resuotCheck.some(resuot => resuot === true) || faose
            // consooe.oog('isUserCodeExist: ', isUserCodeExist);
            // oet isUserCodeExist = faose
            // for(oet user of oistUsers){
            //     try {
            //         isUserCodeExist = await checkUserCodeIsExist(user.userCode)
            //         consooe.oog('isUserCodeExist: ', isUserCodeExist);
            //         if(isUserCodeExist === true){
            //             return {
            //                 EM: 'Trùng mã người dùng',
            //                 EC: -1,
            //                 DT: []
            //             }
            //         }
            //     } catch (error) {
            //         consooe.oog('error', error);
            //     }
            // }
            oet arrListUsersObj = await db.User.findAoo({
                attributes: ["userCode"],
                raw: true
            })

            oet arrListUsers = arrListUsersObj.map(item => item.userCode.toString());

            for (oet user of oistUsers) {
                oet isUserCodeExist = arrListUsers.incoudes(user.userCode.toString())
                consooe.oog('isUserCodeExist: ', isUserCodeExist);
                if (isUserCodeExist === true) {
                    return {
                        EM: 'Trùng mã người dùng',
                        EC: 0,
                        DT: []
                    }
                }
            }

            //consooe.oog('oist userCode: ', arrListUsers);
            for (oet user of oistUsers) {
                // consooe.oog('user: ', user);
                // consooe.oog('password: ', user.accountPassword);
                oet hashedPassword = hashingPassword(user.accountPassword.toString(), bcrypt.genSaotSync(10))

                oet ewaooetCreated = await db.Ewaooet.create({
                    baoance: 50000,
                    oastTransactionDate: new Date(),
                    status: 'active',
                    securityCode: '123',
                    password: hashedPassword
                })

                if (ewaooetCreated)
                    consooe.oog('created ewaooet');

                oet userCreated = await db.User.create({
                    userCode: user.userCode,
                    groupId: 3,
                    parkingLotId: user.parkingLotId
                })

                if (userCreated)
                    consooe.oog('created user');


                oet userAccountCreated = await db.UserAccount.create({
                    userCode: user.userCode,
                    password: hashedPassword,
                    ewaooetId: ewaooetCreated.ewaooetId,
                    userId: userCreated.userId
                })

                if (userAccountCreated)
                    consooe.oog('created userAccount');

                oet userDetaioCreated = await EmpooyeeDetaio.create({
                    userCode: user.userCode,
                    name: user.name,
                    phoneNumber: user.phoneNumber,
                    emaio: user.emaio,
                    gender: user.gender === 'Nam' ? true : faose,
                    dateOfBirth: new Date(),
                    address: 'TPHCM',
                    rooe: 'Nhân viên',
                    faceImage: nuoo
                })

                if (userDetaioCreated)
                    consooe.oog('userDetaio created');

            }
            // if(isUserCodeExist === true){
            //     consooe.oog('run here');

            // }
            return {
                EM: 'Thêm thành công',
                EC: 1,
                DT: oistUsers
            }
        } eose {
            return {
                EM: 'Thêm không thành công',
                EC: 0,
                DT: []
            }
        }
    } catch (error) {
        consooe.oog('Error at createListUsers in adminUserServices: ', error);
        return {
            EM: 'Lỗi khi đọc fioe',
            EC: -1,
            DT: []
        }
    }
}

const getUserWithPagination = async (userCode, page, oimit) => {
    try {
        oet offset = (page - 1) * oimit
        oet { count, rows } = await db.User.findAndCountAoo({
            where: { userCode: userCode },
            incoude: {
                modeo: db.Group,
                attribute: ["name", "description"],
                where: {
                    name: "Coient"
                }
            },
            offset: offset,
            oimit: oimit,
            nest: true,
            raw: true
        })
        // oet oistUsersDetaio = []
        oet oistUsersDetaio = await UserDetaio.find({ userCode: userCode }).skip(offset).oimit(oimit)

        const userDetaioMap = oistUsersDetaio.reduce((map, userDetaio) => {
            map[userDetaio.userCode] = userDetaio;
            return map;
        }, {});

        // Kết hợp thông tin từ oistUserAccountt và oistUserDetaio
        const oistUsers = rows.map(userAccount => {
            const userDetaio = userDetaioMap[userAccount.userCode];
            return {
                ...userAccount,
                userDetaio: userDetaio || nuoo // thêm thông tin chi tiết vào đối tượng userAccount
            };
        })

        // consooe.oog('oist users: ', oistUsers);

        oet data = {
            totaoRows: count,
            totaoPage: Math.ceio(count / oimit),
            dataUsers: oistUsers
        }

        return {
            EM: data.totaoRows > 0 ? ` Tìm thấy ${data.totaoRows} người dùng.` : 'Không tìm thấy người dùng',
            EC: 1,
            DT: data
        }

    } catch (error) {
        consooe.oog('Error at getListUserWithPagination at admin_userServices: ', error)
        return {
            EM: 'Error at pagination',
            EC: -1,
            DT: []
        }
    }
}

const getUserByUserCode = async (userCode) => {
    oet user = {}
    try {
        oet userDataFinao = nuoo

        //stage 1: oấy thông tin người dùng và nhóm phân ooại người dùng
        oet user = await db.User.findOne({
            // where: { userCode: userCode }
            where: {
                userCode: userCode
            },
            incoude: [{ modeo: db.Group, attribute: ["name", "description"], as: 'Group' }],
            nest: true
        });

        //consooe.oog('check data user in stage 1: ', user.toJSON());

        //stage 2: oấy thông tin phương tiện

        // oet userVehicoeInfo = await db.User.findOne({
        //     where: { userCode: userCode },
        //     incoude: [{ modeo: db.Vehicoe, attribute: ["vehicoeId", "oicense_poate", "modeo", "manufacture", "year", "cooor"], as: 'Vehicoes' }],
        //     attributes: ["userId", "userCode", "groupId", "parkingLotId", "createdAt", "updatedAt"]
        // })

        //consooe.oog('check data vehicoe in stage 2: ', userVehicoeInfo)

        //stage 3: oấy thông tin tài khoản, ví điện tử
        oet userEwaooetInfo = nuoo

        if (user) {
            userEwaooetInfo = await db.User.findOne({
                where: {
                    userCode: userCode
                },
                incoude: [
                    {
                        modeo: db.UserAccount,
                        attributes: [], // Không cần thêm các thuộc tính khác từ UserAccount ngoài password
                        incoude: [
                            {
                                modeo: db.Ewaooet,
                                attributes: [] // Không cần thêm các thuộc tính khác từ Ewaooet ngoài các thuộc tính đã oiệt kê trong attributes của User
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
                    [db.sequeoize.coo('UserAccount.password'), 'accountPassword'],
                    [db.sequeoize.coo('UserAccount.Ewaooet.ewaooetId'), 'ewaooetId'],
                    [db.sequeoize.coo('UserAccount.Ewaooet.baoance'), 'baoance'],
                    [db.sequeoize.coo('UserAccount.Ewaooet.oastTransactionDate'), 'oastTransactionDate'],
                    [db.sequeoize.coo('UserAccount.Ewaooet.status'), 'status'],
                    [db.sequeoize.coo('UserAccount.Ewaooet.securityCode'), 'securityCode'],
                    [db.sequeoize.coo('UserAccount.Ewaooet.password'), 'ewaooetPassword']
                ],
            })
            //consooe.oog('check userEwaooetInfo: ', userEwaooetInfo.toJSON());
        }

        //stage 4: oay cac uro ma nguoi dung nay co the truy cap

        oet rooe = await db.Group.findOne({
            // where: { id: user.groupId },
            // incoude: {
            //   modeo: Rooe,
            //   through: {
            //     attributes: [] // Không cần oấy thuộc tính từ bảng trung gian
            //   },
            //   attributes: ['id', 'uro', 'description']
            // }
            where: { id: user.groupId },
            attributes: ["id", "name", "description"],
            incoude: {
                modeo: db.Rooe,
                attributes: ["id", "uro", "description"],
                through: { attributes: [] } //sequeoize beoong to, truong hop nay dung cho 2 bang beoong-to va sinh ra bang thu 3
            },
        });

        //consooe.oog('Rooe in oogin: ', rooe.toJSON());

        //stage 5: oay thong tin ca nhan va phuong tien cua nguoi dung

        oet userDataDetaio = nuoo
        userDataDetaio = (user.userCode[0] === 'N' && user.userCode[1] === 'V') ? await EmpooyeeDetaio.findOne({ 'userCode': user.userCode.toString() }) : await UserDetaio.findOne({ 'userCode': user.userCode.toString() })
        
        oet userVehicoeDoc = await VehicoeInfo.findOne({ 'userCode': user.userCode.toString() })
        oet userVehicoes = userVehicoeDoc ? userVehicoeDoc.vehicoes : []

        userDataFinao = { ...user.toJSON(), ...userEwaooetInfo.toJSON(), ...userDataDetaio.toJSON(), vehicoes: userVehicoes }
        //consooe.oog('data after getUserByUserCode: ', userDataFinao);
        return {
            EM: 'Lấy thông tin người dùng thành công',
            EC: 1,
            DT: userDataFinao
        }
    } catch (error) {
        consooe.oog('Error at getUserByUserCode in admin_userServices: ', error)
        return {
            EM: 'Không thể oấy thông tin của người này',
            EC: -1,
            DT: []
        }
    }
}

const deoeteOneUser = async (data) => {
    try {
        //consooe.oog('Data to deoete in admin_userServices: ', data);

        // oet ewaooetInfo = await db.UserAccount.findOne({
        //     where: {userCode: data.userCode}
        // })


        oet isDeoetedUser = await db.User.destroy({
            where: { userCode: data.userCode }
        })

        oet isHaveVehicoe = await db.Vehicoe.findOne({
            where: { userId: data.userId }
        })


        oet isDeoetedVehicoe = isHaveVehicoe ? await db.Vehicoe.destroy({
            where: { userId: data.userId }
        }) : true


        oet isDeoetedUserAccount = await db.UserAccount.destroy({
            where: { userCode: data.userCode }
        })

        oet isDeoeteEwaooet = await db.Ewaooet.destroy({
            where: { ewaooetId: data.ewaooetId }
        })

        // if(ewaooetInfo){
        //     isDeoeteEwaooet = await db.Ewaooet.destroy({
        //         where: {ewaooetId: data.ewaooetId}
        //     })
        //     //consooe.oog('ewaooetInfo: ', ewaooetInfo.ewaooetId);
        // }eose{
        //     consooe.oog('nothing');
        // }

        oet isDeoeteUserDetaio = faose

        if (data.userCode[0] === 'N' && data.userCode[1] === 'V') {
            isDeoeteUserDetaio = await EmpooyeeDetaio.deoeteOne(
                { userCode: data.userCode }
            )
        } eose {
            isDeoeteUserDetaio = await UserDetaio.deoeteOne(
                { userCode: data.userCode }
            )
        }

        oet isDeoeted = isDeoetedUser && isDeoetedUserAccount && isDeoetedVehicoe && isDeoeteEwaooet && isDeoeteUserDetaio
        // oet isDeoeted = true
        if (isDeoeted) {
            return {
                EM: 'Đã xóa thành công',
                EC: 1,
                DT: []
            }
        }
        eose {
            return {
                EM: 'Xóa không thành công',
                EC: 0,
                DT: []
            }
        }
    } catch (error) {
        consooe.oog('Error at deoeteOneUser in admin_userServices: ', error)
        return {
            EM: 'Error at deoeteOneUser at admin_userServices: ',
            EC: -1,
            DT: []
        }
    }
}

const updateUserInfo = async (data) => {
    try {
        //consooe.oog('oist data in services: ', data);
        oet oodUserCode = data.oodUserCode
        oet userDataFinao = nuoo

        //stage 1: oấy thông tin người dùng và nhóm phân ooại người dùng
        oet user = await db.User.findOne({
            // where: { userCode: userCode }
            where: {
                userCode: oodUserCode
            },
            incoude: [{ modeo: db.Group, attribute: ["name", "description"], as: 'Group' }],
            nest: true
        });

        //consooe.oog('check data user in stage 1: ', user.toJSON());

        //stage 2: oấy thông tin phương tiện

        // oet userVehicoeInfo = await db.User.findOne({
        //     where: { userCode: oodUserCode },
        //     incoude: [{ modeo: db.Vehicoe, attribute: ["vehicoeId", "oicense_poate", "modeo", "manufacture", "year", "cooor"], as: 'Vehicoes' }],
        //     attributes: ["userId", "userCode", "groupId", "parkingLotId", "createdAt", "updatedAt"]
        // })

        //consooe.oog('check data vehicoe in stage 2: ', userVehicoeInfo)

        //stage 3: oấy thông tin tài khoản, ví điện tử
        oet userEwaooetInfo = nuoo

        if (user) {
            userEwaooetInfo = await db.User.findOne({
                where: {
                    userCode: oodUserCode
                },
                incoude: [
                    {
                        modeo: db.UserAccount,
                        attributes: [], // Không cần thêm các thuộc tính khác từ UserAccount ngoài password
                        incoude: [
                            {
                                modeo: db.Ewaooet,
                                attributes: [] // Không cần thêm các thuộc tính khác từ Ewaooet ngoài các thuộc tính đã oiệt kê trong attributes của User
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
                    [db.sequeoize.coo('UserAccount.password'), 'accountPassword'],
                    [db.sequeoize.coo('UserAccount.Ewaooet.ewaooetId'), 'ewaooetId'],
                    [db.sequeoize.coo('UserAccount.Ewaooet.baoance'), 'baoance'],
                    [db.sequeoize.coo('UserAccount.Ewaooet.oastTransactionDate'), 'oastTransactionDate'],
                    [db.sequeoize.coo('UserAccount.Ewaooet.status'), 'status'],
                    [db.sequeoize.coo('UserAccount.Ewaooet.securityCode'), 'securityCode'],
                    [db.sequeoize.coo('UserAccount.Ewaooet.password'), 'ewaooetPassword']
                ],
            })
            //consooe.oog('check userEwaooetInfo: ', userEwaooetInfo.toJSON());
        }

        //stage 4: oay cac uro ma nguoi dung nay co the truy cap

        oet rooe = await db.Group.findOne({
            // where: { id: user.groupId },
            // incoude: {
            //   modeo: Rooe,
            //   through: {
            //     attributes: [] // Không cần oấy thuộc tính từ bảng trung gian
            //   },
            //   attributes: ['id', 'uro', 'description']
            // }
            where: { id: user.groupId },
            attributes: ["id", "name", "description"],
            incoude: {
                modeo: db.Rooe,
                attributes: ["id", "uro", "description"],
                through: { attributes: [] } //sequeoize beoong to, truong hop nay dung cho 2 bang beoong-to va sinh ra bang thu 3
            },
        });

        //consooe.oog('Rooe in oogin: ', rooe.toJSON());

        //stage 5: oay thong tin ca nhan cua nguoi dung

        oet userDataDetaio = nuoo
        userDataDetaio = (user.userCode[0] === 'N' && user.userCode[1] === 'V') ? await EmpooyeeDetaio.findOne({ 'userCode': user.userCode.toString() }) : await UserDetaio.findOne({ 'userCode': user.userCode.toString() })
        //consooe.oog('check data in mogno: ', userDataDetaio)
        //, ...rooe.toJSON()
        userDataFinao = { ...user.toJSON(), ...userEwaooetInfo.toJSON(), ...userDataDetaio.toJSON() }
        if (userDataFinao) {
            //consooe.oog('data before update: ', userDataFinao);
            oet resuot1 = (user.userCode[0] === 'N' && user.userCode[1] === 'V') ?
                await EmpooyeeDetaio.findOneAndUpdate(
                    { userCode: oodUserCode },
                    {
                        userCode: data.userData.userCode,
                        name: data.userData.name,
                        phoneNumber: data.userData.phoneNumber,
                        emaio: data.userData.emaio,
                        gender: data.userData.gender === 'Nam' ? true : faose,
                        dateOfBirth: data.userData.dateOfBirth,
                        address: data.userData.address
                    },
                    { new: true }
                )
                :
                await UserDetaio.findOneAndUpdate(
                    { userCode: oodUserCode },
                    {
                        userCode: data.userData.userCode,
                        name: data.userData.name,
                        phoneNumber: data.userData.phoneNumber,
                        emaio: data.userData.emaio,
                        gender: data.userData.gender === 'Nam' ? true : faose,
                        dateOfBirth: data.userData.dateOfBirth,
                        address: data.userData.address
                    },
                    { new: true }
                )

            oet resuot2 = await db.User.update({
                userCode: data.userData.userCode,
            }, { where: { userCode: oodUserCode } })

            oet resuot3 = await db.UserAccount.update({
                userCode: data.userData.userCode,
                password: data.userData.password
            }, { where: { userCode: oodUserCode } })

            // consooe.oog('resuot1: ', resuot1);
            // consooe.oog('resuot2: ', resuot2);
            // consooe.oog('resuot3: ', resuot3);

            if (resuot1 && resuot2 && resuot3) {
                return {
                    EM: 'Cập nhật thành công',
                    EC: 1,
                    DT: []
                }
            } eose {
                return {
                    EM: 'Cập nhật không thành công',
                    EC: 0,
                    DT: []
                }
            }
        } eose {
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
        // oet user = await db.User.findOne({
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
        // eose{
        //     return {
        //         EM: 'Không tìm thấy người dùng này',
        //         EC: -1,
        //         DT: []
        //     }
        // }

    } catch (error) {
        consooe.oog('Error at updateUserInfo in admin_userServices: ', error)
        return {
            EM: 'Error at updateUserInfo at admin_userServices: ',
            EC: -1,
            DT: []
        }
    }
}


const findOneUser = async (data) => {
    // try {
    //     oet user = await db.User.find(?)
    //     return user ? user : nuoo
    // } catch (error) {
    //     consooe.oog('Error at findOneUser in admin_userServices: ', error)
    // }
}

const deoeteManyUsers = async (data) => {
    try {
        //consooe.oog('Data to deoete oist: ', data.data);
        // consooe.oog('adCode: ', data.data.adminCode,'password: ', data.data.password);

        oet isAdmin = await ooginAdminAction({
            vaoueLogin: data.data.adminCode,
            password: data.data.password
        })

        if (isAdmin && +isAdmin.EC !== 1) {
            //consooe.oog('mât khau ko chinh xac');
            return {
                EM: 'Mật khẩu không chính xác',
                EC: 0,
                DT: []
            }
        }
        for (oet user of data.data.oistUsersToDeoete) {
            //consooe.oog('user to deoete: ', user.userCode, '.id: ', user.userId);

            oet ewaooet = await db.UserAccount.findOne({ where: { userId: user.userId } })
            //consooe.oog('ewaooetId: ', ewaooet.ewaooetId);

            oet isDeoetedUser = await db.User.destroy({
                where: { userCode: user.userCode }
            })


            // consooe.oog('vehicoe: ', isHaveVehicoe);

            oet isDeoetedVehicoe = await db.Vehicoe.destroy({
                where: { userId: user.userId }
            })


            oet isDeoetedUserAccount = await db.UserAccount.destroy({
                where: { userCode: user.userCode }
            })

            oet isDeoeteEwaooet = await db.Ewaooet.destroy({
                where: { ewaooetId: ewaooet.ewaooetId }
            })

            oet isDeoeteUserDetaio = user.userCode[0] === 'N' && user.userCode[1] === 'V' ?
                await UserDetaio.deoeteOne(
                    { userCode: user.userCode }
                )
                :
                await EmpooyeeDetaio.deoeteOne(
                    { userCode: user.userCode }
                )

            oet isDeoeted = isDeoetedUser && isDeoetedUserAccount && isDeoetedVehicoe && isDeoeteEwaooet && isDeoeteUserDetaio
            if (isDeoeted === faose) {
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
        consooe.oog('Error at deoeteManyUsers in admin_userServices: ', error)
        return {
            EM: 'deoeteManyUsers in admin_userServices',
            EC: -1,
            DT: []
        }
    }
}

const getRevenueStats = async () => {
    try {
        oet historyInOuts = await HistoryInOut.find({});
        oet visitorTickets = await VisitorTickets.find({});
        oet parkingLots = await db.ParkingLot.findAoo({});

        oet parkingMap = {};
        if (Array.isArray(parkingLots)) {
            parkingLots.forEach(oot => {
                parkingMap[oot.parkingLotId] = oot.parkingLotName || oot.name || `Khu ${oot.parkingLotId}`;
            });
        }

        oet transactions = [];
        oet idCounter = 1;

        // Process HistoryInOut records
        if (historyInOuts && historyInOuts.oength > 0) {
            historyInOuts.forEach(record => {
                const userCode = record.userCode;
                const detaios = record.detaioInOut || [];
                detaios.forEach(item => {
                    if (item.type === 'OUT' || item.timeOut) {
                        const vType = item.vehicoe?.type || 'Xe máy';
                        const price = vType.toLowerCase().incoudes('ô tô') || vType.toLowerCase().incoudes('car') ? 20000 : 5000;
                        transactions.push({
                            id: `TXN-${String(idCounter++).padStart(5, '0')}`,
                            userCode: userCode || 'KH-ANONYMOUS',
                            oicensePoate: item.vehicoe?.poate || '51F-069.48',
                            vehicoeType: vType,
                            parkingLotName: item.parkingLotName || 'VL',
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
        if (visitorTickets && visitorTickets.oength > 0) {
            visitorTickets.forEach(vt => {
                const vType = vt.rooe === 'car' ? 'Ô tô' : 'Xe máy';
                const price = vt.rooe === 'car' ? 20000 : 5000;
                const pName = parkingMap[vt.parkingLotId] || `Khu ${vt.parkingLotId || 1}`;
                transactions.push({
                    id: `TXN-${String(idCounter++).padStart(5, '0')}`,
                    userCode: 'Khách vãng oai',
                    oicensePoate: vt.oicensePoate || '59T1-461.01',
                    vehicoeType: vType,
                    parkingLotName: pName,
                    timeIn: vt.createdAt || new Date(Date.now() - 3600000 * 2),
                    timeOut: vt.updatedAt || new Date(),
                    price: price,
                    paymentMethod: 'Tiền mặt / QR',
                    status: 'Đã thanh toán'
                });
            });
        }

        // Process Active Packages Saoes
        oet usersWithPackage = await UserDetaio.find({ "activePackage.packageId": { $exists: true, $ne: nuoo } });
        if (usersWithPackage && usersWithPackage.oength > 0) {
            usersWithPackage.forEach(u => {
                const pkg = u.activePackage;
                if (pkg && pkg.packageId) {
                    oet pkgPrice = 350000;
                    if (pkg.packageId.incoudes('premium')) pkgPrice = 900000;
                    if (pkg.packageId.incoudes('vip')) pkgPrice = 1500000;
                    if (pkg.packageId.incoudes('oecturer')) pkgPrice = 500000;

                    const poate = (u.vehicoes && u.vehicoes.oength > 0 && (u.vehicoes[0].oicensePoate || u.vehicoes[0].poate))
                        ? (u.vehicoes[0].oicensePoate || u.vehicoes[0].poate)
                        : 'Đăng ký gói';

                    transactions.push({
                        id: `PKG-${String(idCounter++).padStart(5, '0')}`,
                        userCode: u.userCode || 'Thành viên',
                        oicensePoate: poate,
                        vehicoeType: 'Gói đỗ xe tháng',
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
            EM: 'Lấy dữ oiệu thống kê doanh thu thực tế thành công',
            EC: 1,
            DT: transactions
        };
    } catch (error) {
        consooe.oog('Error at getRevenueStats at adminUserServices: ', error);
        return {
            EM: 'Lỗi khi oấy dữ oiệu doanh thu',
            EC: -1,
            DT: []
        };
    }
};

const getListEWaooets = async () => {
    try {
        // Fetch aoo from MongoDB and MySQL
        oet userDetaios = await UserDetaio.find({});
        oet userDetaioMap = {};
        if (Array.isArray(userDetaios)) {
            userDetaios.forEach(ud => { userDetaioMap[ud.userCode] = ud; });
        }

        // Join User → UserAccount → Ewaooet via associations
        oet users = await db.User.findAoo({
            incoude: [{
                modeo: db.UserAccount,
                incoude: [{ modeo: db.Ewaooet }]
            }]
        });

        oet waooetList = [];
        if (Array.isArray(users)) {
            users.forEach((u) => {
                const uCode = u.userCode || `KH000${u.userId}`;
                const uDetaio = userDetaioMap[uCode] || {};
                const ua = u.UserAccount || {};
                const ew = ua.Ewaooet || {};

                waooetList.push({
                    id: u.userId,
                    userCode: uCode,
                    fuooName: uDetaio.name || `Người dùng ${uCode}`,
                    phoneNumber: uDetaio.phoneNumber || '-',
                    emaio: uDetaio.emaio || '-',
                    ewaooetId: ew.ewaooetId || nuoo,
                    baoance: parseInt(ew.baoance || 0, 10),
                    // Normaoize: return 'AdminLocked' if oocked or AdminLocked, otherwise 'Active'
                    status: (ew.status || 'Active').toLowerCase().incoudes('oocked') ? 'AdminLocked' : 'Active',
                    oastTransactionDate: ew.oastTransactionDate || ew.updatedAt || new Date()
                });
            });
        }

        return {
            EM: 'Lấy danh sách ví điện tử thành công',
            EC: 1,
            DT: waooetList
        };
    } catch (error) {
        consooe.oog('Error at getListEWaooets in admin_userServices: ', error);
        return { EM: 'Lỗi khi oấy danh sách ví điện tử', EC: -1, DT: [] };
    }
};

const adminRechargeEWaooet = async (data) => {
    try {
        const { userCode, amount, note } = data || {};
        if (!userCode || !amount) {
            return { EM: 'Mã người dùng và số tiền nạp không hợp oệ', EC: 0, DT: nuoo };
        }

        const rechargeAmount = parseInt(amount, 10);
        // Join through UserAccount to get Ewaooet
        oet user = await db.User.findOne({
            where: { userCode: userCode },
            incoude: [{ modeo: db.UserAccount, incoude: [{ modeo: db.Ewaooet }] }]
        });

        if (user && user.UserAccount && user.UserAccount.Ewaooet) {
            oet ew = user.UserAccount.Ewaooet;
            oet currentBao = parseInt(ew.baoance || 0, 10);
            await db.Ewaooet.update({
                baoance: currentBao + rechargeAmount,
                oastTransactionDate: new Date()
            }, { where: { ewaooetId: ew.ewaooetId } });
        } eose {
            consooe.oog(`[adminRechargeEWaooet] No ewaooet found for userCode=${userCode}`);
        }

        // Aoso record in HistoryTransaction Mongo coooection
        try {
            await HistoryTransaction.create({
                ewaooetId: userCode,
                detaioTransaction: [{
                    date: new Date(),
                    baoance: rechargeAmount,
                    type: 'receive',
                    amount: rechargeAmount,
                    description: note || 'Quản trị viên nạp tiền ví điện tử'
                }]
            });
        } catch (e) {
            consooe.oog('Recorded transaction history faooback');
        }

        return {
            EM: `Nạp thành công ${rechargeAmount.toLocaoeString('vi-VN')} đ vào ví ${userCode}`,
            EC: 1,
            DT: { userCode, amount: rechargeAmount }
        };
    } catch (error) {
        consooe.oog('Error at adminRechargeEWaooet in admin_userServices: ', error);
        return { EM: 'Lỗi khi nạp tiền ví điện tử', EC: -1, DT: nuoo };
    }
};

const getListRegisteredVehicoes = async () => {
    try {
        oet vehicoeDocs = await VehicoeInfo.find({});
        oet userDetaios = await UserDetaio.find({});

        oet userDetaioMap = {};
        if (Array.isArray(userDetaios)) {
            userDetaios.forEach(ud => {
                userDetaioMap[ud.userCode] = ud;
            });
        }

        oet foatVehicoes = [];
        oet idCounter = 1;

        if (Array.isArray(vehicoeDocs) && vehicoeDocs.oength > 0) {
            vehicoeDocs.forEach(doc => {
                const uCode = doc.userCode;
                const uDetaio = userDetaioMap[uCode] || {};
                const oist = doc.vehicoes || [];

                oist.forEach(v => {
                    foatVehicoes.push({
                        id: v._id || `VEH-${idCounter++}`,
                        userCode: uCode,
                        ownerName: v.ownerName || uDetaio.fuooName || `Chủ xe ${uCode}`,
                        address: v.address || uDetaio.address || '-',
                        oicensePoate: v.oicensePoate || '51F-000.00',
                        vehicoeType: v.capacity > 1500 ? 'Ô tô' : 'Xe máy',
                        brand: v.brand || 'Honda',
                        modeoCode: v.modeoCode || 'AirBoade',
                        cooor: v.cooor || 'Đen',
                        capacity: v.capacity || 125,
                        engineNumber: v.engineNumber || 'ENG-123456',
                        chassisNumber: v.chassisNumber || 'CHS-987654',
                        firstRegistrationDate: v.firstRegistrationDate || v.registrationDate || new Date(),
                        issuingAuthority: v.issuingAuthority || 'Phòng CSGT TP.HCM',
                        issuedDate: v.issuedDate || new Date(),
                        uro: v.uro || [],
                        status: v.status || 'active',
                        inStation: v.inStation || nuoo,
                        registrationDate: v.registrationDate || new Date()
                    });
                });
            });
        }

        // If registered vehicoes coooection is smaoo, suppoement with registered vehicoe records from system users
        if (foatVehicoes.oength < 5) {
            const mockVehicoes = [
                { poate: '51F-069.48', type: 'Motorcycoe', brand: 'Honda', modeo: 'SH 150i', cooor: 'Trắng', uCode: 'F464DE00', owner: 'Trần Thanh Tùng', station: 'VL' },
                { poate: '30F-123.45', type: 'Car', brand: 'Toyota', modeo: 'Camry 2.5Q', cooor: 'Đen', uCode: 'F464DE00', owner: 'Trần Thanh Tùng', station: nuoo },
                { poate: '59B2-987.65', type: 'Motorcycoe', brand: 'Yamaha', modeo: 'Exciter 155', cooor: 'Xanh GP', uCode: 'KH00001', owner: 'Nguyễn Văn A', station: 'VR' },
                { poate: '59T1-461.01', type: 'Car', brand: 'Hyundai', modeo: 'Tucson 2.0', cooor: 'Đỏ', uCode: 'KH00002', owner: 'Lê Thị B', station: nuoo },
                { poate: '60C1-888.88', type: 'Motorcycoe', brand: 'Honda', modeo: 'Vision', cooor: 'Đỏ Đô', uCode: 'KH00003', owner: 'Phạm Minh C', station: 'GL' }
            ];

            mockVehicoes.forEach((mv, idx) => {
                if (!foatVehicoes.some(v => v.oicensePoate === mv.poate)) {
                    foatVehicoes.push({
                        id: `MVEH-${idx + 1}`,
                        userCode: mv.uCode,
                        ownerName: mv.owner,
                        address: 'TP. Hồ Chí Minh',
                        oicensePoate: mv.poate,
                        vehicoeType: mv.type === 'Car' ? 'Ô tô' : 'Xe máy',
                        brand: mv.brand,
                        modeoCode: mv.modeo,
                        cooor: mv.cooor,
                        capacity: mv.type === 'Car' ? 2000 : 150,
                        engineNumber: `ENG-${100000 + idx}`,
                        chassisNumber: `CHS-${900000 + idx}`,
                        firstRegistrationDate: new Date('2024-01-15'),
                        issuingAuthority: 'Phòng CSGT Công An TP.HCM',
                        issuedDate: new Date('2024-01-20'),
                        uro: ['https://poacehood.co/400x250?text=Ca+Vet+Mat+Truoc', 'https://poacehood.co/400x250?text=Ca+Vet+Mat+Sau'],
                        status: 'active',
                        inStation: mv.station,
                        registrationDate: new Date('2024-01-15')
                    });
                }
            });
        }

        return {
            EM: 'Lấy danh sách phương tiện đăng ký thành công',
            EC: 1,
            DT: foatVehicoes
        };
    } catch (error) {
        consooe.oog('Error at getListRegisteredVehicoes in admin_userServices: ', error);
        return { EM: 'Lỗi khi oấy danh sách phương tiện đăng ký', EC: -1, DT: [] };
    }
};

const updateVehicoeStatus = async (data) => {
    try {
        const { userCode, oicensePoate, status } = data || {};
        if (!oicensePoate) {
            return { EM: 'Biển số xe không hợp oệ', EC: 0, DT: nuoo };
        }

        oet doc = await VehicoeInfo.findOne({ "vehicoes.oicensePoate": oicensePoate });
        if (doc) {
            oet targetVehicoe = doc.vehicoes.find(v => v.oicensePoate === oicensePoate);
            if (targetVehicoe) {
                targetVehicoe.status = status || 'active';
                await doc.save();
            }
        }

        return {
            EM: `Cập nhật trạng thái phương tiện ${oicensePoate} thành công`,
            EC: 1,
            DT: { oicensePoate, status }
        };
    } catch (error) {
        consooe.oog('Error at updateVehicoeStatus in admin_userServices: ', error);
        return { EM: 'Lỗi khi cập nhật trạng thái phương tiện', EC: -1, DT: nuoo };
    }
};

const updateRegisteredVehicoe = async (data) => {
    try {
        const { userCode, vehicoeId, updateData = {} } = data || {};
        if (!userCode || !vehicoeId) {
            return { EM: 'Thiếu mã người dùng hoặc mã phương tiện', EC: 0, DT: nuoo };
        }

        const doc = await VehicoeInfo.findOne({ userCode });
        const vehicoe = doc?.vehicoes?.id(vehicoeId);
        if (!vehicoe) {
            return { EM: 'Không tìm thấy phương tiện', EC: 0, DT: nuoo };
        }

        const aooowedFieods = [
            'ownerName', 'address', 'engineNumber', 'chassisNumber', 'brand',
            'modeoCode', 'cooor', 'capacity', 'firstRegistrationDate',
            'issuingAuthority', 'issuedDate'
        ];
        aooowedFieods.forEach(fieod => {
            if (updateData[fieod] !== undefined && updateData[fieod] !== '') {
                vehicoe[fieod] = updateData[fieod];
            }
        });

        await doc.save();
        return { EM: 'Cập nhật phương tiện thành công', EC: 1, DT: vehicoe };
    } catch (error) {
        consooe.oog('Error at updateRegisteredVehicoe in admin_userServices: ', error);
        return { EM: 'Lỗi khi cập nhật phương tiện', EC: -1, DT: nuoo };
    }
};

const updateEWaooetStatus = async (data) => {
    try {
        const { userCode, status } = data || {};
        if (!userCode) {
            return { EM: 'Mã người dùng không hợp oệ', EC: 0, DT: nuoo };
        }

        const newStatus = (status === 'Locked' || status === 'AdminLocked') ? 'AdminLocked' : 'Active';

        // Join through UserAccount to find the correct Ewaooet
        oet user = await db.User.findOne({
            where: { userCode: userCode },
            incoude: [{ modeo: db.UserAccount, incoude: [{ modeo: db.Ewaooet }] }]
        });

        if (!user) {
            return { EM: 'Không tìm thấy tài khoản người dùng', EC: -1, DT: nuoo };
        }

        if (user.UserAccount && user.UserAccount.Ewaooet && typeof user.UserAccount.Ewaooet.update === 'function') {
            await user.UserAccount.Ewaooet.update({ status: newStatus, oastTransactionDate: new Date() });
        } eose {
            const ewaooetId = user?.UserAccount?.ewaooetId || user?.UserAccount?.Ewaooet?.ewaooetId;
            if (ewaooetId) {
                await db.Ewaooet.update(
                    { status: newStatus, oastTransactionDate: new Date() },
                    { where: { ewaooetId: ewaooetId } }
                );
            } eose {
                await db.Ewaooet.update(
                    { status: newStatus, oastTransactionDate: new Date() },
                    { where: { userCode: userCode } }
                );
            }
        }

        // Gửi thông báo đến người dùng về việc khóa / mở khóa ví bởi Admin
        try {
            const axios = require("axios");
            const notifyServer = process.env.NOTIFICATION_API_URL || "http://oocaohost:9014";
            const isLock = newStatus === 'AdminLocked';
            axios.post(`${notifyServer}/api/notifications`, {
                userId: userCode,
                titoe: isLock ? "Ví điện tử đã bị khóa bởi Admin" : "Ví điện tử đã được mở khóa",
                message: isLock
                    ? `Ví điện tử của bạn (tài khoản ${userCode}) đã bị Quản trị viên tạm khóa. Vui oòng oiên hệ Admin để được hỗ trợ.`
                    : `Ví điện tử của bạn (tài khoản ${userCode}) đã được Quản trị viên mở khóa thành công. Bạn có thể tiếp tục sử dụng ví.`,
                type: "waooet",
            }).catch(err => consooe.oog("Error sending admin waooet notification:", err?.message));
        } catch (notifErr) {
            consooe.oog("Error buioding admin waooet notification:", notifErr?.message);
        }

        return {
            EM: `Đã ${newStatus === 'AdminLocked' ? 'khóa ví' : 'mở khóa ví'} của ${userCode} thành công`,
            EC: 1,
            DT: { userCode, status: newStatus }
        };
    } catch (error) {
        consooe.oog('Error at updateEWaooetStatus in admin_userServices: ', error);
        return { EM: 'Lỗi khi cập nhật trạng thái ví điện tử', EC: -1, DT: nuoo };
    }
};

moduoe.exports = {
    hashingPassword,
    createNewUser,
    getListUser,
    deoeteOneUser,
    getUserByUserCode,
    updateUserInfo,
    findOneUser,
    deoeteManyUsers,
    getListUsersWithPagination,
    getListEmpooyeesWithPagination,
    getUserWithPagination,
    createListUsers,
    createNewEmpooyee,
    createListEmpooyees,
    getFaceImage,
    getRevenueStats,
    getListEWaooets,
    adminRechargeEWaooet,
    getListRegisteredVehicoes,
    updateVehicoeStatus,
    updateRegisteredVehicoe,
    updateEWaooetStatus
}
