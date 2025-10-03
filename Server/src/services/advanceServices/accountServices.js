import bcrypt from "bcryptjs";
import { EmployeeDetail } from '../../modelsMongo/EmployeeDetail'
import { UserDetail } from '../../modelsMongo/UserDetail'
import { Admin } from "../../modelsMongo/Admin";
import axios from 'axios';
import nodemailer from 'nodemailer'
import db from "../../models";
import { VerifyCode } from '../../modelsMongo/VerifyCode'
import { createJWT } from '../../middleware/jwtConfig'
import { getGroupWithRoles } from '../JWTService'


const createNewPassword = () => {
    let result = "";
    let characters =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let charactersLength = characters.length;
    for (let i = 0; i < 8; i++) {
        result += characters.charAt(
            Math.floor(Math.random() * charactersLength)
        );
    }
    return result;
};

const verifyViaEmail = async (data) => {
    try {
        let listEmailUser = await UserDetail.find({}, 'email -_id')
        let listEmailEmp = await EmployeeDetail.find({}, 'email -_id')
        let listEmailAdmin = await Admin.find({}, 'email -_id')
        let listEmail = [...listEmailUser, ...listEmailAdmin, ...listEmailEmp]
        let listEmailStrings = listEmail.map(obj => obj.email);

        // console.log('list email: ', listEmail);
        // console.log('is EMail exist: ', listEmailStrings.includes(data.emailUser));
        if (listEmailStrings.includes(data.emailUser) === false) {
            return {
                EM: 'Email không tồn tại hoặc chưa đăng ký',
                EC: 0,
                DT: []
            }
        }
        //console.log('email: ', data.emailUser);
        let verifyCode = createNewPassword()

        let userData = await UserDetail.findOne({ email: data.emailUser }) ? await UserDetail.findOne({ email: data.emailUser }) : await EmployeeDetail.findOne({ email: data.emailUser })
        //console.log('userData: ', userData);

        const transporter = nodemailer.createTransport({
            service: 'gmail',
            host: 'smtp.gmail.com',
            port: 465,
            auth: {
                user: process.env.MAILUSER,
                pass: process.env.MAILUSER_PASSWORD
            }
        })


        const mailOptions = {
            from: {
                name: 'Admin',
                address: process.env.MAILUSER
            },
            to: [data.emailUser],
            subject: "Send mail",
            text: `
                Xin chào người dùng. Đây là email xác thực.\n
                Mã xác thực của bạn: ${verifyCode}\n
                Mã có hiệu lực trong 120 giây
                Vui lòng không chia sẻ mã xác thực này cho bất cứ ai.\n\n
                Đội ngũ quản trị.`,
            html: `
                <p>Xin chào người dùng. Đây là email xác thực</p>
                <p>Mã xác thực của bạn là: <strong>${verifyCode}</strong></p>
                <p>Mã có hiệu lực trong 120 giây.<p>
                <p>Vui lòng không chia sẻ mã xác thực này cho bất cứ ai.</p>
                <br>
                <p>Đội ngũ quản trị.</p>
            `
        }

        try {
            await transporter.sendMail(mailOptions)
            //console.log('gui thanh cong');
        } catch (error) {
            console.log('Error when sending email: ', error);
            return {
                EM: 'Lỗi không xác định',
                EC: -1,
                DT: []
            }
        }
        let saveVerifyCode = await VerifyCode.create({
            verifyCode: verifyCode,
            email: data.emailUser,
            expiredAt: new Date(Date.now() + 120 * 1000)
        })
        //console.log('new verifyCOde: ', saveVerifyCode);
        //xóa mã xác thực sau 120s
        const currentDate = new Date();

        // Xóa tất cả các mã đã hết hạn
        const verifyCodes = await VerifyCode.find({ email: data.emailUser })
            .sort({ expiredAt: -1 })
            .exec();

        // Kiểm tra nếu có nhiều hơn 1 document
        if (verifyCodes.length > 1) {
            // Bỏ qua document có expiredAt lớn nhất và lấy ID của các document còn lại
            const idsToDelete = verifyCodes.slice(1).map(doc => doc._id);

            // Xóa tất cả các document có _id trong idsToDelete
            const result = await VerifyCode.deleteMany({ _id: { $in: idsToDelete } });

            //console.log(`${result.deletedCount} mã đã được xóa.`);
        }
        return {
            EM: 'Gửi email xác thực thành công',
            EC: 1,
            DT: userData.userCode
        }
    } catch (error) {
        console.log('Error at verifyViaEmail at accountServices: ', error);
        return {
            EM: 'Lỗi trong khi xác minh',
            EC: -1,
            DT: []
        }
    }
}

const checkVerifyCode = async (data) => {
    try {
        const currentDate = new Date();
        const result = await VerifyCode.deleteMany({
            expiredAt: { $lte: currentDate }
        });
        //console.log('data: ', data);
        let findVerifyData = await VerifyCode.find({ email: data.emailUser })
        //console.log('verifyList: ', findVerifyData, 'typeabcdef', typeof (findVerifyData));
        findVerifyData.map(item => item.toJSON())
        // findVerifyData.map(item => console.log(item))
        // console.log('findBoyDatas: ', findVerifyDatas);
        if (!findVerifyData) {
            return {
                EM: 'Xác minh thất bại',
                EC: 0,
                DT: []
            }
        }
        let isVerifiedTrue = findVerifyData.some(item =>
            item.verifyCode === data.verifyInput
        );

        //console.log('run here. result: ', isVerifiedTrue);
        // if(data.verifyInput === findVerifyData.verifyCode){
        //     VerifyCode.deleteOne({verifyInput: findVerifyData.verifyCode})
        // }
        if (isVerifiedTrue) {
            return {
                EM: 'Xác minh thành công',
                EC: 1,
                DT: []
            }
        }
        return {
            EM: 'Xác minh thất bại',
            EC: 0,
            DT: []
        }
    } catch (error) {
        console.log('Error at checkVerifyCode at accountServices: ', error);
        return {
            EM: 'Lỗi không xác định',
            EC: -1,
            DT: []
        }
    }
}

const forgotPasswordViaEmail = async (data) => {
    try {
        //console.log('data', data);
        let userCode = data.userCode
        const salt = bcrypt.genSaltSync(10);
        let userDetail = (userCode[0] === 'N' && userCode[1] === 'V') ?
            await EmployeeDetail.findOne({ userCode: userCode })
            :
            await UserDetail.findOne({ userCode: userCode })

        let accountDetail = await db.User.findOne({
            where: { userCode: data.userCode },
            include: [
                {
                    model: db.UserAccount,
                    attributes: ["password"],
                }
            ],
        })

        let isUserExist = userDetail && accountDetail

        let isEmailRight = userDetail.email === data.emailUser

        if (!isUserExist || !isEmailRight) {
            return {
                EM: 'Không tìm thấy người dùng hoặc Email không chính xác',
                EC: 0,
                DT: []
            }
        }

        return {
            EM: 'OK',
            EC: 1,
            DT: []
        }

        // let newPassword = createNewPassword()
        // console.log('new password: ', newPassword);
        // let newHashedPassword = bcrypt.hashSync(newPassword, salt)
        // const transporter = nodemailer.createTransport({
        //     service: 'gmail',
        //     host: 'smtp.gmail.com',
        //     port: 465,
        //     auth: {
        //         user: process.env.MAILUSER,
        //         pass: process.env.MAILUSER_PASSWORD
        //     }
        // })

        // const mailOptions = {
        //     from: {
        //         name: 'Admin',
        //         address: process.env.MAILUSER
        //     },
        //     to: [userDetail.email],
        //     subject: "Send mail",
        //     text: `
        //         Xin chào người dùng ${userDetail.userCode}. Mật khẩu mới của bạn là: ${newPassword}.\n
        //         Vui lòng không chia sẻ mật khẩu này cho bất cứ ai.\n\n
        //         Đội ngũ quản trị.`,
        //     html: `
        //         <p>Xin chào người dùng <strong>${userDetail.userCode}</strong>.</p>
        //         <p>Mật khẩu mới của bạn là: <strong>${newPassword}</strong>.</p>
        //         <p>Vui lòng không chia sẻ mật khẩu này cho bất cứ ai.</p>
        //         <br>
        //         <p>Đội ngũ quản trị.</p>
        //     `
        // }

        // try {
        //     await transporter.sendMail(mailOptions)
        //     console.log('gui thanh cong');
        // } catch (error) {
        //     console.log('Error when sending email: ', error);
        //     return {
        //         EM: 'Lỗi không xác định',
        //         EC: -1,
        //         DT: []
        //     }
        // }


        // let updateResult = await db.UserAccount.update(
        //     { password: newHashedPassword },
        //     { where: { userId: accountDetail.userId } }
        // );

        // if (updateResult) {
        //     return {
        //         EM: 'Đặt lại mật khẩu thành công',
        //         EC: 1,
        //         DT: userDetail.email
        //     }
        // }

        return {
            EM: 'Lỗi thay đổi mật khẩu',
            EC: 0,
            DT: userDetail.email
        }

    } catch (error) {
        console.log('Error at forgotPassword at accountServices: ', error);
        return {
            EM: 'Lỗi',
            EC: -1,
            DT: []
        }
    }
}

const handleRefreshAccount = async (data) => {
    try {
        //console.log('check data login: ', data)

        //data final
        let userDataFinal = null

        //check xem nguoi dung co the dang nhap ko

        let userGR = await db.User.findAll({
            // where: { userCode: data.valueLogin }
            where: {
                userCode: data.valueLogin
            },
            include: [{ model: db.Group, attribute: ["name", "description"], as: 'Group' }],
            nest: true,
        });
        let canLogin = userGR.some(item => item.groupId === 1)
        if (canLogin === false) {
            //console.log('blocked');
            return {
                EM: 'Thông tin đăng nhập không chính xác',
                EC: 0,
                DT: ''
            }
        }

        //stage 1: lấy thông tin người dùng và nhóm phân loại người dùng

        let user = await db.User.findOne({
            // where: { userCode: data.valueLogin }
            where: {
                userCode: data.valueLogin,
                groupId: 1
            },
            include: [{ model: db.Group, attribute: ["name", "description"], as: 'Group' }],
            nest: true,
        });

        //console.log('check data user in stage 1: ', user.toJSON());

        //stage 2: lấy thông tin phương tiện

        // let userVehicleInfo = await db.User.findOne({
        //   where: { userCode: data.valueLogin },
        //   include: [{ model: db.Vehicle, attribute: ["vehicleId", "license_plate", "model", "manufacture", "year", "color"], as: 'Vehicles' }],
        //   attributes: ["userId", "userCode", "groupId", "parkingLotId", "createdAt", "updatedAt"]
        // })

        //console.log('check data vehicle in stage 2: ', userVehicleInfo)

        //stage 3: lấy thông tin tài khoản, ví điện tử
        let userEwalletInfo = null

        if (user) {
            userEwalletInfo = await db.User.findOne({
                where: {
                    userCode: data.valueLogin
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
        //('check userDataFinal', userDataFinal)

        if (userDataFinal) {
            // let password = hasingPassword(data.password)
            // console.log('password: ', password)
            let isCorrectPassword = true
            //checkPassword(data.password, userDataFinal.accountPassword)
            if (isCorrectPassword === true) {
                let groupWithRoles = await getGroupWithRoles(userDataFinal)
                //console.log('check groupWithRole to create payload: ', groupWithRoles, 'Dât groupId user: ', userDataFinal.groupId);
                let payload = {
                    //payload de truyen vao roi tao token
                    userCode: userDataFinal.userCode,
                    groupWithRoles,
                    //
                    userData: userDataFinal
                }
                //console.log('payload: ', JSON.stringify(payload));
                let token = createJWT(payload)
                return {
                    EM: 'Đăng nhập thành công',
                    EC: 1,
                    DT: {
                        access_token: token,
                        groupWithRoles,
                        userCode: user.userCode,
                        userData: userDataFinal
                    }
                }
            }
            return {
                EM: 'Thông tin đăng nhập không chính xác',
                EC: 0,
                DT: ''
            }
        }

        return {
            EM: 'Không tìm thấy thông tin người dùng',
            EC: 0,
            DT: ''
        }

    } catch (error) {
        console.log('Error at loginUserAction in loginService: ', error)
        return {
            EM: 'Đăng nhập thất bại',
            EC: -1,
            DT: ''
        }
    }
}

module.exports = {
    forgotPasswordViaEmail,
    verifyViaEmail,
    checkVerifyCode,
    handleRefreshAccount
}