import db from '../models/index'
import bycrypt from 'bcryptjs'
import { Op, where } from 'sequelize'
import { getGroupWithRoles } from '../services/JWTService'
import { createJWT } from '../middleware/jwtConfig'
import { Admin } from '../modelsMongo/Admin'
import { UserDetail } from '../modelsMongo/UserDetail'
import { EmployeeDetail } from '../modelsMongo/EmployeeDetail'
import _, { includes } from 'lodash'
require('dotenv').config()

const salt = bycrypt.genSaltSync(10)    //hash password

const hasingPassword = (password) => {
  return bycrypt.hashSync(password, salt)
}

const checkUserCodeIsExist = async (userCode) => {
  let user = await db.User.findOne({
    where: { userCode: userCode }
  })

  return user ? true : false

}



const checkPassword = (inputPassword, hashedPassword) => {
  return bycrypt.compareSync(inputPassword, hashedPassword)
}

const loginStationaryAction = async (data) => {
  try {
    //console.log('check data login: ', data)

    //data final
    let userDataFinal = null


    //stage 1: lấy thông tin người dùng và nhóm phân loại người dùng
    let userGR = await db.User.findAll({
      // where: { userCode: data.valueLogin }
      where: {
        userCode: data.valueLogin
      },
      include: [{ model: db.Group, attribute: ["name", "description"], as: 'Group' }],
      nest: true,
    });
    let canLogin = userGR.some(item => item.groupId === 3)
    if (canLogin === false) {
      // console.log('block');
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
        groupId: 3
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
    //console.log('check userDataFinal', userDataFinal)

    if (userDataFinal) {
      // let password = hasingPassword(data.password)
      // console.log('password: ', password)
      //console.log('runhere1');
      let isCorrectPassword = checkPassword(data.password, userDataFinal.accountPassword)
      let isEmployeeHasAccessToThisStationary = userDataFinal.parkingLotId == data.stationaryID
      // console.log('runhere2, isEmployeeHasAccess: ', isEmployeeHasAccessToThisStationary);
      //checkPassword(data.password, userDataFinal.accountPassword)
      if (isCorrectPassword === true && isEmployeeHasAccessToThisStationary === true) {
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
      //console.log('runhere3');
      if (isEmployeeHasAccessToThisStationary == false) {
        //console.log('runhere4');
        return {
          EM: 'Nhân viên không có quyền đăng nhập tại máy trạm này',
          EC: 0,
          DT: ''
        }
      }
      return {
        EM: 'Thông tin đăng nhập không chính xác',
        EC: 0,
        DT: ''
      }
    }

    return {
      EM: 'Thông tin đăng nhập không chính xác',
      EC: 0,
      DT: ''
    }
  } catch (error) {
    console.log('Error at loginEmployeeAction in loginService: ', error)
    return {
      EM: 'Đăng nhập thất bại',
      EC: -1,
      DT: ''
    }
  }
}

const loginAction = async (data) => {
  try {
    //console.log('datatadata: ', data);
    let response = data.typeLogin === 'Client' ? await loginUserAction(data) : await loginEmployeeAction(data)
    return response
  } catch (error) {
    console.log('Error at loginAction at loginServices: ', error);
    return {
      EM: 'Lỗi đăng nhập',
      EC: -1,
      DT: []
    }
  }
}

const loginUserAction = async (data) => {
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
      let isCorrectPassword = checkPassword(data.password, userDataFinal.accountPassword)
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

const loginEmployeeAction = async (data) => {
  try {
    //console.log('check data login: ', data)

    //data final
    let userDataFinal = null


    //stage 1: lấy thông tin người dùng và nhóm phân loại người dùng
    let userGR = await db.User.findAll({
      // where: { userCode: data.valueLogin }
      where: {
        userCode: data.valueLogin
      },
      include: [{ model: db.Group, attribute: ["name", "description"], as: 'Group' }],
      nest: true,
    });
    let canLogin = userGR.some(item => item.groupId === 3)
    if (canLogin === false) {
      //console.log('block');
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
        groupId: 3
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
    //console.log('check userDataFinal', userDataFinal)

    if (userDataFinal) {
      // let password = hasingPassword(data.password)
      // console.log('password: ', password)
      let isCorrectPassword = checkPassword(data.password, userDataFinal.accountPassword)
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
      EM: 'Thông tin đăng nhập không chính xác',
      EC: 0,
      DT: ''
    }
  } catch (error) {
    console.log('Error at loginEmployeeAction in loginService: ', error)
    return {
      EM: 'Đăng nhập thất bại',
      EC: -1,
      DT: ''
    }
  }
}

const loginAdminAction = async (data) => {
  try {
    //console.log('check value login: ', data)
    let adminFinalData = null
    //console.log('stage 0')
    //stage 1: lay thong tin tai khoan cua admin
    let adminAccount = await Admin.findOne({ 'adminCode': data.valueLogin })
    //console.log('stage 1')

    //stage 2: lấy thông tin người dùng và nhóm phân loại người dùng
    let admin = await db.User.findOne({
      // where: { userCode: data.valueLogin }
      where: {
        userCode: data.valueLogin
      },
      include: [{ model: db.Group, attribute: ["name", "description"], as: 'Group' }],
      nest: true
    });
    //console.log('stage 2')
    //console.log('check data admin in stage 2: ', admin.toJSON());

    //stage 3: lấy thông tin phương tiện

    // let adminVehicleInfo = await db.User.findOne({
    //   where: { userCode: data.valueLogin },
    //   include: [{ model: db.Vehicle, attribute: ["vehicleId", "license_plate", "model", "manufacture", "year", "color"], as: 'Vehicles' }],
    //   attributes: ["userId", "userCode", "groupId", "parkingLotId", "createdAt", "updatedAt"]
    // })

    //console.log('stage 3')
    //console.log('check data vehicle in stage 3: ', adminVehicleInfo)

    //stage 4: lấy thông tin tài khoản, ví điện tử
    let adminEwalletInfo = null

    if (admin) {
      adminEwalletInfo = await db.User.findOne({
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
      //console.log('check adminEwalletInfo: ', adminEwalletInfo.toJSON());
    }
    //console.log('stage 4')

    adminFinalData = { ...adminAccount?.toJSON(), ...admin?.toJSON(), ...adminEwalletInfo?.toJSON() }

    //dddd
    //console.log('check admin final data: ', adminFinalData);
    if (adminFinalData) {
      let isCorrectPassword = checkPassword(data.password, adminFinalData.accountPassword)
      let isAdmin = adminFinalData.Group.name === 'Admin'
      if (isCorrectPassword === true && isAdmin === true) {
        //console.log('who is logging: ', adminFinalData.Group.name);
        let groupWithRoles = await getGroupWithRoles(adminFinalData)
        let payload = {
          //payload de truyen vao roi tao token
          userCode: adminFinalData.userCode,
          groupWithRoles,
          adminData: adminFinalData
        }
        let token = createJWT(payload)
        return {
          EM: 'Đăng nhập thành công',
          EC: 1,
          DT: {
            access_token: token,
            groupWithRoles,
            adminCode: adminFinalData.userCode,
            adminData: adminFinalData
          }
        }
      }
      return {
        EM: 'Thông tin đăng nhập không chính xác',
        EC: 0,
        DT: ''
      }
    } else {
      return {
        EM: 'Thông tin đăng nhập không chính xác',
        EC: 0,
        DT: ''
      }
    }
  } catch (error) {
    console.log('Error at loginAdminAction in loginService: ', error)
    return {
      EM: 'Đăng nhập thất bại',
      EC: -1,
      DT: ''
    }
  }
}

const forgotPassword = async (data) => {

}

module.exports = { loginAction, loginAdminAction, loginStationaryAction, checkPassword, hasingPassword, forgotPassword, checkUserCodeIsExist }