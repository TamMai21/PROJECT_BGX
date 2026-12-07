import db from "../data/index";
import bcrypt from "bcryptjs";
import { UserDetail } from "../modelsMongo/UserDetail";
import { HistoryTransaction } from "../modelsMongo/HistoryTransaction";
import { EmployeeDetail } from "../modelsMongo/EmployeeDetail";
import { model } from "mongoose";
import { Op } from "sequelize";
import moment from "moment";
import { HistoryInOut } from "../modelsMongo/HistoryInOut";

const salt = bcrypt.genSaltSync(10);

const hashingPassword = (password) => {
  return bcrypt.hashSync(password, salt);
};

const getUserDetail = async (userCode) => {
  console.log('user code in getUserDetail: ', userCode);

  let user = {};
  let userDetail = null;
  let userData = null;

  try {
    // 1. Ưu tiên tìm theo rfidCard trước (khi quẹt thẻ RFID)
    user = await db.User.findOne({
      where: { rfidCard: userCode }
    });

    // 2. Nếu không tìm thấy theo rfidCard thì mới tìm theo userCode
    if (!user) {
      user = await db.User.findOne({
        where: { userCode: userCode }
      });
    }


    if (user) {
      const isEmp = user.userCode && user.userCode.toUpperCase().startsWith("NV");
      const targetModel = isEmp ? EmployeeDetail : UserDetail;
      const fallbackModel = isEmp ? UserDetail : EmployeeDetail;

      // 1. Tìm theo exact userCode trước
      if (user.userCode) {
        userDetail = await targetModel.findOne({ userCode: user.userCode });
      }
      // 2. Nếu không có userDetail theo userCode, tìm theo rfidCard của user
      if (!userDetail && user.rfidCard) {
        userDetail = await targetModel.findOne({ rfidCard: user.rfidCard });
      }
      // 3. Fallback sang collection còn lại nếu chưa tìm thấy
      if (!userDetail) {
        if (user.userCode) {
          userDetail = await fallbackModel.findOne({ userCode: user.userCode });
        }
        if (!userDetail && user.rfidCard) {
          userDetail = await fallbackModel.findOne({ rfidCard: user.rfidCard });
        }
      }
      // 4. Nếu vẫn chưa có userDetail, dùng userCode gốc được truyền vào
      if (!userDetail) {
        userDetail = await targetModel.findOne({ userCode: userCode }) ||
                     await targetModel.findOne({ rfidCard: userCode });
      }
    }

    if (userDetail) {
      const group = user?.groupId
        ? await db.Group.findOne({ where: { id: user.groupId }, attributes: ['id', 'name', 'description'] })
        : null;
      // Lấy chỉ những field cần thiết từ user (Sequelize)
      const userBasicInfo = {
        userId: user.userId,
        userCode: user.userCode,
        rfidCard: user.rfidCard || userDetail?.rfidCard || "",
        groupId: user.groupId,
        parkingLotId: user.parkingLotId,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      };

      // Lấy chỉ những field cần thiết từ userDetail (MongoDB)
      const userDetailInfo = {
        name: userDetail.name,
        phoneNumber: userDetail.phoneNumber,
        email: userDetail.email,
        gender: userDetail.gender,
        dateOfBirth: userDetail.dateOfBirth,
        address: userDetail.address,
        role: userDetail.role,
        groupName: group?.name || '',
        groupDescription: group?.description || '',
        activePackage: userDetail.activePackage,
        faceImage: userDetail.faceImage
      };

      // Combine chỉ những thông tin cần thiết
      userData = {
        ...userBasicInfo,
        ...userDetailInfo
      };
    }

    return userData;
  } catch (error) {
    console.log("Error at getUserDetail in userServices: ", error);
  }
};

const updateUserInfo = async (userCode, data) => {
  try {
    //console.log('Data from controller: userCode: ', userCode, '. Data: ', data);

    let updateData = {
      phoneNumber: data.phoneNumber,
      email: data.email,
    };
    let dataUserDetail =
      userCode[0] === "N" && userCode[1] === "V"
        ? await EmployeeDetail.findOne({
          userCode: userCode,
        })
        : await UserDetail.findOne({
          userCode: userCode,
        });
    let accountDetail = await db.User.findOne({
      where: { userCode: userCode },
      include: [
        {
          model: db.UserAccount,
          attributes: ["password"],
        },
      ],
    });

    if (accountDetail && accountDetail.UserAccount) {
      //console.log('data data: ', accountDetail.toJSON());
      let result =
        userCode[0] === "N" && userCode[1] === "V"
          ? await EmployeeDetail.findOneAndUpdate(
            { userCode: userCode },
            { $set: updateData },
            { new: true }
          )
          : await UserDetail.findOneAndUpdate(
            { userCode: userCode },
            { $set: updateData },
            { new: true }
          );

      if (result && accountDetail) {
        return {
          EM: "Cập nhật thông tin thành công",
          EC: 1,
          DT: [],
        };
      } else {
        return {
          EM: "Cập nhật thông tin không thành công.",
          EC: 0,
          DT: [],
        };
      }
    }
  } catch (error) {
    console.log("Error at updateUserInfo in userServices: ", error);
    return {
      EM: "Cập nhật thông tin không thành công.",
      EC: -1,
      DT: [],
    };
  }
};

const updatePasswordUser = async (data) => {
  try {
    //console.log('oldPdataassword: ', data.data);
    let dataUserDetail = await UserDetail.findOne({
      userCode: data.data.userCode,
    });
    let accountDetail = await db.User.findOne({
      where: { userCode: data.data.userCode },
      include: [
        {
          model: db.UserAccount,
          attributes: ["password"],
        },
      ],
    });
    if (accountDetail && accountDetail.UserAccount) {
      // console.log('old password data: ', accountDetail.toJSON());
      //bcrypt.compareSync(hashingPassword(data.data.oldPassword), accountDetail.UserAccount.password)
      if (
        bcrypt.compareSync(
          data.data.oldPassword,
          accountDetail.UserAccount.password
        ) === false
      ) {
        return {
          EM: "Mật khẩu cũ không chính xác",
          EC: 0,
          DT: [],
        };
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
          EM: "Lỗi không xác định",
          EC: 0,
          DT: [],
        };
      }
      return {
        EM: "Cập nhật mật khẩu thành công",
        EC: 1,
        DT: [],
      };
    }

    return {
      EM: "Cập nhật mật khẩu không thành công",
      EC: 0,
      DT: [],
    };
  } catch (error) {
    console.log("Error at updatePasswordUser: ", error);
    return {
      EM: "Cập nhật mật khẩu thất bại",
      EC: -1,
      DT: [],
    };
  }
};

const userDeposit = async () => {
  try {
    //nap tien o day...
  } catch (error) {
    console.log("Error at userDeposit in userServices: ", error);
  }
};

const userPay = async () => {
  try {
    //thanh toan phi gui xe
  } catch (error) {
    console.log("Error at userPay in userServices: ", error);
  }
};

const findTicketInPeriodOfTime = async (data) => {
  try {
    //console.log('data from findTicketInPeriodOfTime: ', data);
    let userDetail = data.data.user.userData;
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
      where: { userId: userDetail.userData.userId },
    });

    // // //console.log('vehicle: ', vehicleData);
    // // vehicleData.map((item, index) => {
    // //     console.log('vehicle: ', item.toJSON());
    // // })

    let vehicleIdList = vehicleData.map((vehicle) => vehicle.vehicleId);
    // console.log('listVehicleId: ', vehicleIdList);

    if (!userWithParkingLot || !vehicleData) {
      return {
        EM: "User not found",
        EC: -1,
        DT: "",
      };
    }

    let allTicketDB =
      data.data.dateToFilter && data.data.dateFromFilter
        ? await db.ParkingLot_Vehicle.findAll({
          where: {
            vehicleId: vehicleIdList,
            parkingLotId: data.data.parkingLotFilter,
            createdAt: {
              [Op.gte]: moment(data.data.dateFromFilter)
                .startOf("day")
                .toDate(),
            },
            updatedAt: {
              [Op.lte]: moment(data.data.dateToFilter).endOf("day").toDate(),
            },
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
              as: "ParkingLot",
            },
          ],
          order: [
            ["createdAt", "DESC"], // Sắp xếp giảm dần theo trường createdAt
          ],
        })
        : await db.ParkingLot_Vehicle.findAll({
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
              as: "ParkingLot",
            },
          ],
          order: [
            ["createdAt", "DESC"], // Sắp xếp giảm dần theo trường createdAt
          ],
        });

    allTicketDB.map((item, index) => {
      console.log(index, "ticket: ", item.toJSON());
    });

    if (!allTicketDB) {
      return {
        EM: "not got",
        EC: 0,
        DT: [],
      };
    }

    return {
      EM: "Lọc thành công",
      EC: 1,
      DT: allTicketDB,
    };
  } catch (error) {
    console.log("Error at findTicketInPeriodOfTime in userServices: ", error);
    return {
      EM: "Không thể lấy lịch sử ra vào",
      EC: -1,
      DT: [],
    };
  }
};

const getListParkingLots = async () => {
  try {
    let listparkinglots = await db.ParkingLot.findAll({});
    if (listparkinglots && listparkinglots.length > 0) {
      return {
        EM: "Got list parkingLot",
        EC: 1,
        DT: listparkinglots,
      };
    } else {
      return {
        EM: "Cannot get list parkingLot",
        EC: 0,
        DT: [],
      };
    }
  } catch (error) {
    console.log(
      "Error at getListParkingLots at adminParkingLotsServices: ",
      error
    );
    return {
      EM: "Error at getListParkingLots at adminParkingLotsServices ",
      EC: -1,
      DT: [],
    };
  }
};

const getAllTicketUser = async (data) => {
  try {
    console.log("data in services: ", data);
    // Lọc lấy danh sách vé của user theo userCode
    let historyDocs = await HistoryInOut.find({ userCode: data.userCode }).sort({ updatedAt: -1 });

    let flattenedTickets = [];
    historyDocs.forEach((doc) => {
      if (doc.detailInOut && Array.isArray(doc.detailInOut)) {
        doc.detailInOut.forEach((detail, idx) => {
          const costVal = detail.cost !== undefined ? detail.cost : 4000;
          const methodVal = detail.packageName || detail.paymentMethod || "Ví điện tử";
          const isPkg = costVal === 0 || (methodVal && (methodVal.includes("Gói") || methodVal.includes("thành viên")));

          flattenedTickets.push({
            _id: `${doc._id}_${idx}`,
            id: `${doc._id}_${idx}`,
            historyId: doc._id,
            userCode: doc.userCode,
            stationId: doc.stationId,
            parkingLotName: detail.parkingLotName || "Bãi đỗ chính",
            licensePlate: detail.vehicle?.plate || "N/A",
            vehicle: detail.vehicle,
            timeIn: detail.timeIn,
            timeOut: detail.timeOut,
            type: detail.type,
            createdAt: detail.timeIn || doc.createdAt,
            updatedAt: detail.timeOut || doc.updatedAt,
            cost: costVal,
            paymentMethod: methodVal,
            packageName: detail.packageName || null,
            ref: detail.ref || null,
            price: isPkg ? `0 đ (${methodVal})` : `${costVal.toLocaleString('vi-VN')} đ`,
            detailInOut: [detail]
          });
        });
      }
    });

    // Nếu có ticket được trải phẳng thì trả về flattenedTickets (mới nhất xếp trước)
    const resultData = flattenedTickets.length > 0
      ? flattenedTickets.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      : historyDocs;

    return {
      EM: "Lấy danh sách vé thành công",
      EC: 1,
      DT: resultData,
    };
  } catch (error) {
    console.log("Error at getAllTicketUser at userServices: ", error);
    return {
      EM: "Error at getAllTicketUser at userServices",
      EC: -1,
      DT: [],
    };
  }
};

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
      transaction: t,
    });

    if (!userEwallet) {
      // Fallback: Tìm ví qua userCode của UserAccount
      const userAcc = await db.UserAccount.findOne({
        where: { userCode: userEwalletId },
        include: [{ model: db.Ewallet }],
        transaction: t,
      });
      if (userAcc && userAcc.Ewallet) {
        userEwallet = userAcc.Ewallet;
        userEwalletId = userEwallet.ewalletId;
      }
    }

    if (!userEwallet) {
      await t.rollback(); // Rollback transaction nếu không tìm thấy user
      return {
        EM: "User Ewallet not found",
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

    // Ghi nhận lịch sử giao dịch vào MongoDB
    try {
      const { HistoryTransaction } = require("../modelsMongo/HistoryTransaction");
      const isDeduct = amount < 0;
      const defaultDesc = isDeduct
        ? (data.packageName ? `Thanh toán ${data.packageName}` : "Thanh toán dịch vụ / Đăng ký gói cước")
        : "Nạp tiền vào ví qua VNPAY Gateway";
      const txDesc = data.description || defaultDesc;
      const txType = isDeduct ? "send" : "deposit";

      await HistoryTransaction.updateOne(
        { ewalletId: userEwalletId.toString() },
        {
          $push: {
            detailTransaction: {
              date: new Date(),
              balance: newBalance,
              type: txType,
              amount: amount,
              description: txDesc,
              packageName: data.packageName || null
            }
          }
        },
        { upsert: true }
      );
    } catch (mongoErr) {
      console.log("Error logging transaction to HistoryTransaction Mongo:", mongoErr?.message);
    }

    // Chỉ gửi thông báo nạp tiền khi số tiền cộng dương (amount > 0);
    // khi trừ tiền mua/gia hạn gói (amount < 0), luồng đăng ký gói đã tự gửi thông báo riêng.
    if (amount > 0) {
      try {
        let targetUserCode = data.userCode;
        if (!targetUserCode) {
          const uAcc = await db.UserAccount.findOne({
            where: { ewalletId: userEwalletId },
          });
          if (uAcc) {
            targetUserCode = uAcc.userCode;
          }
        }
        if (!targetUserCode) {
          targetUserCode = userEwalletId;
        }

        const axios = require("axios");
        const notifyServer = process.env.NOTIFICATION_API_URL || "http://localhost:1000";
        if (targetUserCode) {
          axios.post(`${notifyServer}/api/notifications`, {
            userId: targetUserCode,
            title: "Nạp tiền ví thành công!",
            message: `Ví IUH Parking Pay vừa được cộng +${amount.toLocaleString("vi-VN")} VNĐ qua VNPAY.`,
            type: "deposit"
          }).catch(err => console.log("Error posting deposit notification:", err?.message));
        }
      } catch (notifErr) {
        console.log("Error building deposit notification:", notifErr?.message);
      }
    }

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

// Chuyển tiền giữa các tài khoản
const transferEwallet = async (data) => {
  const t = await db.sequelize.transaction(); // Tạo transaction mới

  try {
    console.log("data in services: ", data);
    let senderId = data.senderEwalletId;
    let receiverId = data.receiverEwalletId;
    let amount = data.amount;
    let description = data.description;

    console.log("Transaction description: ", data.description);

    const { Op } = db.Sequelize;

    // Tìm kiếm thông tin ví của người gửi
    let senderAccount = await db.UserAccount.findOne({
      where: {
        [Op.or]: [{ userCode: senderId }, { ewalletId: senderId }]
      },
      transaction: t,
    });

    let receiverAccount = await db.UserAccount.findOne({
      where: {
        [Op.or]: [{ userCode: receiverId }, { ewalletId: receiverId }]
      },
      transaction: t,
    });

    if (!senderAccount) {
      await t.rollback();
      return {
        EM: "Không tìm thấy thông tin người gửi trong hệ thống",
        EC: -1,
        DT: [],
      };
    }

    if (!receiverAccount) {
      await t.rollback();
      return {
        EM: "Không tìm thấy tài khoản người nhận trong hệ thống",
        EC: -1,
        DT: [],
      };
    }

    console.log("Sender account: ", senderAccount.userCode);
    console.log("Receiver account: ", receiverAccount.userCode);

    // Tìm kiêm thông tin ví của người gửi
    let senderEwalletId = senderAccount.ewalletId;
    let senderEwallet = await db.Ewallet.findOne({
      where: { ewalletId: senderEwalletId },
      transaction: t, // Truyền transaction vào để đảm bảo hoạt động trong phạm vi transaction
    });
    // console.log("Sender ewallet: ", senderEwallet.toJSON()); // Uncommented to log sender ewallet

    // Tìm kiếm thông tin ví của người nhận
    let receiverEwalletId = receiverAccount.ewalletId;
    let receiverEwallet = await db.Ewallet.findOne({
      where: { ewalletId: receiverEwalletId },
      transaction: t, // Truyền transaction vào để đảm bảo hoạt động trong phạm vi transaction
    });
    // console.log("Receiver ewallet: ", receiverEwallet.toJSON()); // Uncommented to log receiver ewallet
    if (!senderEwallet) {
      await t.rollback(); // Rollback transaction nếu không tìm thấy user
      return {
        EM: "Sender not found",
        EC: -1,
        DT: [],
      };
    }
    if (!receiverEwallet) {
      await t.rollback(); // Rollback transaction nếu không tìm thấy user
      return {
        EM: "Receiver not found",
        EC: -1,
        DT: [],
      };
    }

    // Chuyển đổi thành số nguyên
    amount = parseInt(amount);
    let newSenderBalance = senderEwallet.balance - amount;
    let newReceiverBalance = receiverEwallet.balance + amount;

    // Kiểm tra số dư của người gửi trước khi thực hiện chuyển tiền
    if (newSenderBalance < 0) {
      await t.rollback(); // Rollback transaction nếu số dư không đủ
      return {
        EM: "Insufficient balance",
        EC: 0,
        DT: [],
      };
    }

    // Cập nhật số dư của người gửi và người nhận
    let resultSender = await db.Ewallet.update(
      { balance: newSenderBalance },
      { where: { ewalletId: senderEwalletId }, transaction: t }
    );

    let resultReceiver = await db.Ewallet.update(
      { balance: newReceiverBalance },
      { where: { ewalletId: receiverEwalletId }, transaction: t }
    );

    console.log("Result sender: ", resultSender); // Uncommented to log sender result
    console.log("Result receiver: ", resultReceiver); // Uncommented to log receiver result

    // Kiểm tra kết quả cập nhật
    if (
      (resultSender && resultSender[0] === 0) ||
      (resultReceiver && resultReceiver[0] === 0)
    ) {
      await t.rollback(); // Rollback transaction nếu không cập nhật được
      return {
        EM: "Transfer failed",
        EC: 0,
        DT: [],
      };
    }

    // Ghi lại lịch sử giao dịch (mongoDB)
    await HistoryTransaction.updateOne(
      { ewalletId: senderEwalletId.toString() },
      {
        $push: {
          detailTransaction: {
            date: new Date(),
            balance: newSenderBalance,
            type: "send",
            amount: amount,
            description: description,
          },
        },
      },
      { upsert: true }
    );

    await HistoryTransaction.updateOne(
      { ewalletId: receiverEwalletId.toString() },
      {
        $push: {
          detailTransaction: {
            date: new Date(),
            balance: newReceiverBalance,
            type: "receive",
            amount: amount,
            description: description,
          },
        },
      },
      { upsert: true }
    );

    // Commit transaction nếu không có lỗi
    await t.commit();

    // Gửi thông báo chuyển tiền qua Notification API tích hợp trong Server
    try {
      const axios = require("axios");
      const notifyServer = process.env.NOTIFICATION_API_URL || "http://localhost:1000";
      axios.post(`${notifyServer}/api/notifications`, {
        userId: senderId,
        title: "Chuyển tiền thành công!",
        message: `Bạn vừa chuyển -${amount.toLocaleString("vi-VN")} VNĐ cho tài khoản ${receiverId}.`,
        type: "transfer",
        mirrorUserId: receiverId,
        mirrorTitle: "Nhận tiền thành công!",
        mirrorMessage: `Tài khoản vừa nhận +${amount.toLocaleString("vi-VN")} VNĐ từ ${senderId}.`,
      }).catch(err => console.log("Error sending transfer notification:", err?.message));
    } catch (notifErr) {
      console.log("Error building transfer notification:", notifErr?.message);
    }

    return {
      EM: "Transfer successfully",
      EC: 1,
      DT: [],
    };
  } catch (error) {
    await t.rollback(); // Rollback transaction nếu có lỗi trong quá trình thực hiện
    console.error("Error transferring ewallet: ", error);
    return {
      EM: "Internal server error",
      EC: 0,
      DT: [],
    };
  }
};

// Kiểm tra tài khoản có tồn tại hay không
const checkAccountExist = async (data) => {
  try {
    let account = await db.User.findOne({
      where: { userCode: data.account },
    });

    if (account) {
      return {
        EM: "Tài khoản đã tồn tại",
        EC: 1,
        DT: true,
      };
    } else {
      return {
        EM: "Tài khoản không tồn tại",
        EC: 0,
        DT: false,
      };
    }
  } catch (error) {
    console.log("Error at checkAccountExist in userServices: ", error);
    return {
      EM: "Lỗi hệ thống khi kiểm tra tài khoản",
      EC: -1,
      DT: false,
    };
  }
};

// Check đúng mật khẩu hay không
const checkPassword = async (data) => {
  try {
    console.log("data in checkPassword: ", data);
    let accountDetail = await db.User.findOne({
      where: { userCode: data.userCode },
      include: [
        {
          model: db.UserAccount,
          attributes: ["password"],
        },
      ],
    });

    if (accountDetail && accountDetail.UserAccount) {
      if (
        bcrypt.compareSync(
          data.password,
          accountDetail.UserAccount.password
        ) === false
      ) {
        return {
          EM: "Mật khẩu không chính xác",
          EC: 0,
          DT: [],
        };
      }
      return {
        EM: "Mật khẩu chính xác",
        EC: 1,
        DT: [],
      };
    }

    return {
      EM: "Tài khoản không tồn tại",
      EC: 0,
      DT: [],
    };
  } catch (error) {
    console.log("Error at checkPassword in userServices: ", error);
    return {
      EM: "Lỗi hệ thống khi kiểm tra tài khoản",
      EC: -1,
      DT: [],
    };
  }
};

// Hàm trừ 4000 tiền trong tài khoản khi xe vao
const deductAmount = async ({ userCode, amount }) => {
  const t = await db.sequelize.transaction(); // Mở transaction
  console.log('data in đeuct service: ', userCode, amount);


  try {
    // Tìm thông tin UserAccount dựa trên userCode
    const userAccount = await db.UserAccount.findOne({
      where: { userCode: userCode },
      transaction: t,
    });

    if (!userAccount) {
      await t.rollback();
      return {
        EM: "User account not found",
        EC: 0,
        DT: [],
      };
    }

    // Tìm ví điện tử của người dùng
    const ewallet = await db.Ewallet.findOne({
      where: { ewalletId: userAccount.ewalletId },
      transaction: t,
    });

    if (!ewallet) {
      await t.rollback();
      return {
        EM: "Ewallet not found",
        EC: 0,
        DT: [],
      };
    }

    // Trừ tiền
    amount = parseInt(amount);
    const newBalance = ewallet.balance - amount;

    if (newBalance < 0) {
      await t.rollback();
      return {
        EM: "Insufficient balance",
        EC: 0,
        DT: [],
      };
    }

    const result = await db.Ewallet.update(
      { balance: newBalance },
      { where: { ewalletId: ewallet.ewalletId }, transaction: t }
    );

    if (!result || result[0] === 0) {
      await t.rollback();
      return {
        EM: "Failed to deduct amount",
        EC: 0,
        DT: [],
      };
    }

    // Ghi lại lịch sử giao dịch vào MongoDB
    await HistoryTransaction.updateOne(
      { ewalletId: ewallet.ewalletId.toString() },
      {
        $push: {
          detailTransaction: {
            date: new Date(),
            balance: newBalance,
            type: "parking",
            amount: amount,
            description: "Thanh toán phí gửi xe bãi xe IUH",
          },
        },
      },
      { upsert: true }
    );

    let dataUser = {
      ...userAccount,
      ...ewallet
    }

    await t.commit(); // Commit transaction nếu không lỗi

    // Gửi thông báo trừ tiền gửi xe qua Notification API tích hợp trong Server
    try {
      const axios = require("axios");
      const notifyServer = process.env.NOTIFICATION_API_URL || "http://localhost:1000";
      axios.post(`${notifyServer}/api/notifications`, {
        userId: userCode,
        title: "Thanh toán phí gửi xe",
        message: `Ví IUH Parking Pay vừa trừ -${amount.toLocaleString("vi-VN")} VNĐ phí gửi xe. Số dư mới: ${newBalance.toLocaleString("vi-VN")} VNĐ.`,
        type: "parking",
      }).catch(err => console.log("Error sending deduct notification:", err?.message));
    } catch (notifErr) {
      console.log("Error building deduct notification:", notifErr?.message);
    }

    return {
      EM: "Deducted successfully",
      EC: 1,
      DT: dataUser, //data user
    };
  } catch (error) {
    await t.rollback();
    console.error("Error at deductAmount in userServices: ", error);
    return {
      EM: "Internal server error at deductAmount",
      EC: -1,
      DT: [],
    };
  }
};




const toggleEwalletSelf = async (data) => {
  try {
    const { userCode, status, targetStatus: reqTargetStatus } = data || {};
    if (!userCode) {
      return { EM: "Mã người dùng không hợp lệ", EC: 0, DT: null };
    }

    const requestedStatus = status || reqTargetStatus;
    const targetStatus = requestedStatus === 'Locked' ? 'Locked' : 'Active';

    // 1. Tìm ví trực tiếp theo userCode trong db.Ewallet
    let ewallet = await db.Ewallet.findOne({
      where: { userCode: userCode }
    });

    // 2. Nếu không thấy, tìm qua db.UserAccount
    if (!ewallet) {
      const uAcc = await db.UserAccount.findOne({
        where: { userCode: userCode },
        include: [{ model: db.Ewallet }]
      });
      if (uAcc && uAcc.Ewallet) {
        ewallet = uAcc.Ewallet;
      }
    }

    // 3. Nếu vẫn không thấy, thử tìm qua db.User
    if (!ewallet) {
      let user = await db.User.findOne({
        where: { userCode: userCode },
        include: [{ model: db.UserAccount, include: [{ model: db.Ewallet }] }]
      });
      if (user && user.UserAccount && user.UserAccount.Ewallet) {
        ewallet = user.UserAccount.Ewallet;
      }
    }

    if (ewallet) {
      const currentStatus = ewallet.status || 'Active';

      // Nếu ví đang bị Admin khóa (AdminLocked / Disabled), người dùng không thể tự mở khóa
      if (currentStatus === 'AdminLocked' || currentStatus === 'Disabled') {
        return {
          EM: "Ví điện tử của bạn đã bị Quản trị viên (Admin) khóa. Vui lòng liên hệ Admin để được hỗ trợ mở khóa!",
          EC: -1,
          DT: null,
        };
      }

      await ewallet.update({ status: targetStatus, lastTransactionDate: new Date() });

      // Gửi thông báo tự tạm khóa / mở khóa ví
      try {
        const axios = require("axios");
        const notifyServer = process.env.NOTIFICATION_API_URL || "http://localhost:1000";
        const isSelfLock = targetStatus === 'Locked';
        axios.post(`${notifyServer}/api/notifications`, {
          userId: userCode,
          title: isSelfLock ? "Đã tạm khóa ví khẩn cấp" : "Đã mở lại ví điện tử",
          message: isSelfLock
            ? "Bạn vừa thực hiện tạm khóa ví điện tử khẩn cấp thành công."
            : "Ví điện tử của bạn đã được mở lại thành công.",
          type: "wallet",
        }).catch(err => console.log("Error sending self lock notification:", err?.message));
      } catch (notifErr) {
        console.log("Error building self lock notification:", notifErr?.message);
      }

      return {
        EM: `Đã ${targetStatus === 'Locked' ? 'tạm khóa' : 'mở khóa'} ví thành công`,
        EC: 1,
        DT: { userCode, status: targetStatus }
      };
    }

    return { EM: "Không tìm thấy ví điện tử của tài khoản này", EC: -1, DT: null };
  } catch (error) {
    console.log("Error at toggleEwalletSelf in userServices: ", error);
    return { EM: "Lỗi khi thay đổi trạng thái ví", EC: -1, DT: null };
  }
};

const getTransactionHistory = async (ewalletId) => {
  try {
    const { HistoryTransaction } = require("../modelsMongo/HistoryTransaction");
    const { Account } = require("../modelsMongo/Account");
    if (!ewalletId) {
      return { EC: 1, EM: "Get transaction history success", DT: [] };
    }
    const idStr = String(ewalletId).trim();

    // Collect all potential alias keys for this user/wallet
    const possibleKeys = new Set([idStr, idStr.toUpperCase(), idStr.toLowerCase()]);

    try {
      const account = await Account.findOne({
        $or: [
          { userCode: idStr },
          { userCode: idStr.toUpperCase() },
          { 'legacy.userAccountCode': idStr },
          { rfidCard: idStr },
          { rfidCard: idStr.toUpperCase() },
          { 'wallet.legacyEwalletId': idStr },
          { 'wallet.legacyEwalletId': Number(idStr) || -999 }
        ]
      }).lean();

      if (account) {
        if (account.userCode) possibleKeys.add(String(account.userCode));
        if (account.legacy?.userAccountCode) possibleKeys.add(String(account.legacy.userAccountCode));
        if (account.rfidCard) possibleKeys.add(String(account.rfidCard));
        if (account.wallet?.legacyEwalletId) {
          possibleKeys.add(String(account.wallet.legacyEwalletId));
        }
      }
    } catch (findErr) {
      console.log('Account alias search skipped:', findErr?.message);
    }

    const keyList = Array.from(possibleKeys);
    const records = await HistoryTransaction.find({
      ewalletId: { $in: keyList }
    }).lean();

    let list = [];
    const seen = new Set();
    records.forEach(record => {
      const details = record?.detailTransaction || [];
      details.forEach(item => {
        const itemDateStr = item.date instanceof Date ? item.date.toISOString() : String(item.date);
        const key = `${itemDateStr}_${item.amount}_${item.type}_${item.balance}_${item.description || ''}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push(item);
        }
      });
    });

    list.sort((a, b) => new Date(b.date) - new Date(a.date));
    return { EC: 1, EM: "Get transaction history success", DT: list };
  } catch (error) {
    console.error("Error at getTransactionHistory in userServices:", error);
    return { EC: -1, EM: error.message, DT: [] };
  }
};

const registerUserPackage = async (data) => {
  try {
    const { userCode, packageId, packageName, durationDays } = data;
    if (!userCode || !packageId) {
      return { EC: -1, EM: "Thiếu thông tin userCode hoặc packageId", DT: null };
    }

    const registeredAt = new Date();
    const days = parseInt(durationDays, 10) || 30;
    const expiresAt = new Date(registeredAt.getTime() + days * 24 * 60 * 60 * 1000);

    const activePackageData = {
      packageId,
      packageName: packageName || "Gói đỗ xe thành viên",
      registeredAt,
      expiresAt,
      status: "ACTIVE",
      cancelReason: null
    };

    const updatedUser = await UserDetail.findOneAndUpdate(
      { userCode },
      { $set: { activePackage: activePackageData } },
      { new: true }
    );

    if (!updatedUser) {
      return { EC: -1, EM: "Không tìm thấy người dùng để đăng ký gói", DT: null };
    }

    return {
      EC: 1,
      EM: "Kích hoạt gói thành viên thành công vào Database",
      DT: activePackageData
    };
  } catch (error) {
    console.error("Error at registerUserPackage in userServices:", error);
    return { EC: -1, EM: error.message, DT: null };
  }
};

const cancelUserPackage = async (data) => {
  try {
    const { userCode, reason } = data;
    if (!userCode) {
      return { EC: -1, EM: "Thiếu userCode", DT: null };
    }

    const updatedUser = await UserDetail.findOneAndUpdate(
      { userCode },
      {
        $set: {
          "activePackage.status": "CANCELLED",
          "activePackage.cancelReason": reason || "Admin hủy gói"
        }
      },
      { new: true }
    );

    return { EC: 1, EM: "Đã hủy gói thành viên thành công", DT: updatedUser?.activePackage };
  } catch (error) {
    console.error("Error at cancelUserPackage in userServices:", error);
    return { EC: -1, EM: error.message, DT: null };
  }
};

const extendUserPackage = async (data) => {
  try {
    const { userCode, extendDays } = data;
    if (!userCode) {
      return { EC: -1, EM: "Thiếu userCode", DT: null };
    }
    const days = parseInt(extendDays, 10) || 30;

    const user = await UserDetail.findOne({ userCode });
    if (!user) {
      return { EC: -1, EM: "Không tìm thấy người dùng", DT: null };
    }

    const currentExpires = user.activePackage?.expiresAt ? new Date(user.activePackage.expiresAt) : new Date();
    const baseDate = currentExpires > new Date() ? currentExpires : new Date();
    const newExpiresAt = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);

    const activePackageData = {
      packageId: user.activePackage?.packageId || "student-basic",
      packageName: user.activePackage?.packageName || "Gói đỗ xe thành viên",
      registeredAt: user.activePackage?.registeredAt || new Date(),
      expiresAt: newExpiresAt,
      status: "ACTIVE",
      cancelReason: null
    };

    user.activePackage = activePackageData;
    await user.save();

    return { 
      EC: 1, 
      EM: `Đã gia hạn gói thành công thêm ${days} ngày`, 
      DT: activePackageData 
    };
  } catch (error) {
    console.error("Error at extendUserPackage in userServices:", error);
    return { EC: -1, EM: error.message, DT: null };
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
  transferEwallet,
  checkAccountExist,
  checkPassword,
  deductAmount,
  toggleEwalletSelf,
  getTransactionHistory,
  registerUserPackage,
  cancelUserPackage,
  extendUserPackage,
};
