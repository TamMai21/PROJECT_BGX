import { model } from "mongoose";
import db from "../data/index";
import { UserDetail } from "../modelsMongo/UserDetail";
import { VisitorTickets } from "../modelsMongo/VisitorTickets";
import _, { at, capitalize } from "lodash";
import { HistoryTransaction } from '../modelsMongo/HistoryTransaction'
import { HistoryInOut } from '../modelsMongo/HistoryInOut'
import { MongoParkingLot } from '../modelsMongo/MongoParkingLot'
import { Account } from '../modelsMongo/Account'
const Sequelize = require("sequelize");
const { Op } = Sequelize;
import parkingLotService from "./parkingLotService";
import axios from "axios";
const { getParkingEvidenceRedis } = require("../config/parkingEvidenceRedis");
const { createPresignedEvidenceUrl } = require("./s3EvidenceService");
const { buildNormalizedPlateRegex } = require("../shared/licensePlate");

const getUserInfoFromPlateVehicle = async (data) => {
  try {
    // Lấy thông tin phương tiện
    let vehicleData = await db.Vehicle.findOne({
      where: {
        license_plate: data.licensePlate,
      },
    });

    if (vehicleData) {
      // console.log('got vehicleData');
    }

    // Kiểm tra sự tồn tại của vehicleData (nếu không có thì tìm kiếm thông tin khách vãng lai)
    if (!vehicleData) {
      // console.log('run  Kiểm tra sự tồn tại của vehicleData (nếu không có thì tìm kiếm thông tin khách vãng lai)');
      // Lấy thông tin khách vãng lai
      let dataCustomerMongo = await VisitorTickets.findOne({
        $and: [
          { licensePlate: buildNormalizedPlateRegex(data.licensePlate) || data.licensePlate },
          { $expr: { $eq: ["$createdAt", "$updatedAt"] } },
        ],
      });
      if (!dataCustomerMongo) {
        return {
          EM: "Vehicle not found",
          EC: -1,
          DT: {},
        };
      } else {
        return {
          EM: "Success",
          EC: 1,
          DT: {
            dataCustomerMongo,
          },
        };
      }
    }

    // Lấy thông tin người dùng và group
    let userDetail = await db.User.findOne({
      where: {
        userId: vehicleData?.userId,
      },
    });

    if (userDetail) {
      console.log('got userDetail');
    }

    // Kiểm tra sự tồn tại của userDetail
    if (!userDetail) {
      return {
        EM: "User not found",
        EC: -1,
        DT: {},
      };
    }

    // Lấy thông tin group
    let group = await db.Group.findOne({
      where: {
        id: userDetail.groupId,
      },
    });

    // Lấy thông tin tài khoản người dùng
    let userAccount = await db.UserAccount.findOne({
      where: {
        userCode: userDetail.userCode,
      },
    });

    // Lấy thông tin ví điện tử
    let eWallet = await db.Ewallet.findOne({
      where: {
        ewalletId: userAccount.ewalletId,
      },
    });

    // Lấy thông tin từ MongoDB
    let userDetailMongo = await UserDetail.findOne({
      userCode: userDetail.userCode,
    });

    // Lấy thông tin khu đỗ xe
    let userWithParkingLot = await db.User.findOne({
      where: {
        userId: data.employeeId, // Khi có thông tin đăng nhập thì sửa lại thông tin của nhân viên
      },
      include: {
        model: db.ParkingLot,
        as: "ParkingLot", // Đảm bảo alias là 'ParkingLot' như định nghĩa trong mối quan hệ
      },
    });

    // Nếu không tìm thấy userWithParkingLot thì trả về thông báo lỗi
    if (!userWithParkingLot) {
      return {
        EM: "Parking lot information not found",
        EC: -1,
        DT: {},
      };
    }

    // Lấy thông tin phiếu giữ xe
    let userWithTicket = await db.ParkingLot_Vehicle.findOne({
      where: {
        [Op.and]: [
          Sequelize.where(
            Sequelize.col("ParkingLot_Vehicle.createdAt"),
            Sequelize.col("ParkingLot_Vehicle.updatedAt")
          ),
        ],
      },
      include: [
        {
          model: db.ParkingLot,
          where: {
            parkingLotId: userWithParkingLot.ParkingLot.parkingLotId,
          },
          as: "ParkingLot",
        },
        {
          model: db.Vehicle,
          where: {
            vehicleId: vehicleData.vehicleId,
          },
          as: "Vehicle",
        },
      ],
    });

    // Tổng hợp thông tin
    let userDataFinal = {
      vehicleData: vehicleData || null,
      userDetail: userDetail || null,
      group: group || null,
      userAccount: userAccount || null,
      eWallet: eWallet || null,
      userDetailMongo: userDetailMongo || null,
      userWithParkingLot: userWithParkingLot || null,
      userWithTicket: userWithTicket || null,
    };

    return {
      EM: "Success",
      EC: 1,
      DT: {
        userDataFinal,
      },
    };
  } catch (error) {
    console.log("Error at getUserInfoFromPlateVehicle in employeeService: ", error);
    return {
      EM: "Error at getUserInfoFromPlateVehicle in employeeService",
      EC: -1,
      DT: "",
    };
  }
};

//   Phần lấy thông tin nhân viên
const getEmployeeInfo = async (data) => {
  // Lấy thông tin khu đỗ xe
  // console.log("data.employeeCode: ", data.employeeCode);
  try {
    let userWithParkingLot = await db.User.findOne({
      where: {
        userCode: data.employeeCode, // Khi có thông tin đăng nhập thì sửa lại thông tin của nhân viên
      },
      include: {
        model: db.ParkingLot,
        as: "ParkingLot", // Đảm bảo alias là 'ParkingLot' như định nghĩa trong mối quan hệ
      },
    });
    return {
      EM: "Success",
      EC: 1,
      DT: {
        userWithParkingLot,
      },
    };
  } catch (error) {
    console.log("Error at getEmployeeInfo in employeeService: ", error);
    return {
      EM: "Error at getEmployeeInfo in employeeService",
      EC: -1,
      DT: "",
    };
  }
};

const getAssignedParkingLotHistory = async (data) => {
  try {
    const employeeCode = String(data.employeeCode || '').trim();
    const requestedParkingLotId = String(data.parkingLotId || '').trim();
    if (!employeeCode || !requestedParkingLotId) {
      return { EM: 'Missing employeeCode or parkingLotId', EC: -1, DT: [] };
    }

    const employee = await db.User.findOne({
      where: { userCode: employeeCode },
      include: { model: db.ParkingLot, as: 'ParkingLot' }
    });
    const assignedLot = employee?.ParkingLot;
    if (!assignedLot || String(assignedLot.parkingLotId) !== requestedParkingLotId) {
      return { EM: 'Bạn không được phân công phụ trách bãi xe này', EC: -2, DT: [] };
    }

    const stationKeys = [String(assignedLot.parkingLotId)];
    if (assignedLot.parkingLotName) stationKeys.push(String(assignedLot.parkingLotName));
    const historyDocs = await HistoryInOut.find({ stationId: { $in: stationKeys } })
      .sort({ updatedAt: -1 })
      .lean();

    const history = historyDocs.flatMap(doc => doc.detailInOut.map(detail => ({
      userCode: doc.userCode,
      stationId: doc.stationId,
      parkingLotId: assignedLot.parkingLotId,
      parkingLotName: detail.parkingLotName || assignedLot.description || assignedLot.parkingLotName,
      timeIn: detail.timeIn,
      timeOut: detail.timeOut,
      type: detail.type,
      vehicle: detail.vehicle,
      cost: detail.cost,
      paymentMethod: detail.paymentMethod,
      packageName: detail.packageName,
      ref: detail.ref || null
    })));

    history.sort((a, b) => new Date(b.timeOut || b.timeIn) - new Date(a.timeOut || a.timeIn));
    return { EM: 'Success', EC: 1, DT: history };
  } catch (error) {
    console.log('Error at getAssignedParkingLotHistory:', error);
    return { EM: 'Error at getAssignedParkingLotHistory', EC: -1, DT: [] };
  }
};

// Cập nhật phần này
const addTicket = async (data) => {
  const t = await db.sequelize.transaction(); // Bắt đầu giao dịch
  try {
    // Thêm dữ liệu vào bảng ParkingLot_Vehicle bỏ cột id
    let addData = await db.ParkingLot_Vehicle.create(
      {
        vehicleId: data.vehicleId,
        parkingLotId: data.parkingLotId,
      },
      { transaction: t } // Thêm giao dịch vào đây
    );

    // console.log('datatatatatataat: ', addData.toJSON());

    // Cập nhật sức chứa
    let updateParkingLot = await db.ParkingLot.update(
      {
        capacity: Sequelize.literal("capacity - 1"),
        // Cập nhật trạng thái còn trống hay không
        status: Sequelize.literal(
          "CASE WHEN capacity > 0 THEN 'Còn trống' ELSE 'Hết chỗ' END"
        ),
      },
      {
        where: {
          parkingLotId: data.parkingLotId,
        },
        transaction: t, // Thêm giao dịch vào đây
      }
    );

    await t.commit(); // Cam kết giao dịch nếu mọi thứ thành công

    return {
      EM: "Add ticket success",
      EC: 1,
      DT: addData,
    };
  } catch (error) {
    await t.rollback(); // Quay lại giao dịch nếu có lỗi xảy ra
    console.log("Error at handleAddTicket in employeeControllers ", error);
    return {
      EM: "Error at addTicket in employeeService",
      EC: -1,
      DT: "",
    };
  }
};

const addTicketMongo = async (data) => {
  //console.log("data: ", data);
  const t = await db.sequelize.transaction(); // Bắt đầu giao dịch
  try {
    // Thêm dữ liệu vào MongoDB
    let addData = await VisitorTickets.create({
      licensePlate: data.licensePlate,
      parkingLotId: data.parkingLotId,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "Khách vãng lai",
    });

    // Cập nhật sức chứa và trạng thái
    let updateParkingLot = await db.ParkingLot.update(
      {
        capacity: Sequelize.literal("capacity - 1"),
        status: Sequelize.literal(
          "CASE WHEN capacity > 0 THEN 'Còn trống' ELSE 'Hết chỗ' END"
        ),
      },
      {
        where: {
          parkingLotId: data.parkingLotId,
        },
        transaction: t, // Thêm giao dịch vào đây
      }
    );

    await t.commit(); // Cam kết giao dịch nếu mọi thứ thành công

    return {
      EM: "Add ticket mongo success",
      EC: 1,
      DT: "",
    };
  } catch (error) {
    await t.rollback(); // Quay lại giao dịch nếu có lỗi xảy ra
    console.log("Error at addTicketMongo in employeeControllers ", error);
    return {
      EM: "Error at addTicketMongo in employeeService",
      EC: -1,
      DT: "",
    };
  }
};

const updateTicketAndUser = async (data) => {
  // console.log('data to pass in updateTicketAndUser: ', data.historyRecord.id);
  const t = await db.sequelize.transaction();
  try {
    // console.log("Starting transaction...");

    // Log dữ liệu đầu vào
    // console.log("Data input:", data);

    // Bước 1: Lấy thông tin xe và người dùng liên quan
    const vehicleData = await db.Vehicle.findOne({
      where: { license_plate: data.licensePlate },
      transaction: t,
    });

    if (!vehicleData) {
      throw new Error("Vehicle not found with the given license plate");
    }

    const userDetail = await db.User.findOne({
      where: { userId: vehicleData.userId },
      transaction: t,
    });

    if (!userDetail) {
      throw new Error("User not found for the given vehicle");
    }

    const userAccount = await db.UserAccount.findOne({
      where: { userCode: userDetail.userCode },
      transaction: t,
    });

    if (!userAccount) {
      throw new Error("User account not found for the given user");
    }

    const eWallet = await db.Ewallet.findOne({
      where: { ewalletId: userAccount.ewalletId },
      transaction: t,
    });

    if (!eWallet) {
      throw new Error("Ewallet not found for the given user account");
    }

    // console.log("ewallet result:", eWallet);

    // Bước 2: Cập nhật số dư của Ewallet

    // Kiểm tra số dư
    if (eWallet.balance < data.price) {
      throw new Error("Có lỗi trong quá trình giao dịch");
    }

    const updatedEwallet = await db.Ewallet.update(
      {
        balance: eWallet.balance - data.price,
        lastTransactionDate: new Date(),
      },
      { where: { ewalletId: eWallet.ewalletId }, transaction: t }
    );


    //cập nhật vào lịch sử

    // console.log("updatedEwallet result:", updatedEwallet);

    if (updatedEwallet[0] === 0) {
      throw new Error("Failed to update ewallet balance");
    }

    // Bước 3: Cập nhật thời gian trong bảng ParkingLot_Vehicle
    const updateDataParking = await db.ParkingLot_Vehicle.update(
      {
        vehicleId: vehicleData.vehicleId,
        price: data.price
      },
      {
        where: {
          [Op.and]: [
            { parkingLotId: data.parkingLotId },
            { vehicleId: vehicleData.vehicleId },
            Sequelize.where(
              Sequelize.col("createdAt"),
              Sequelize.col("updatedAt")
            ),
          ],
        },
        transaction: t,
      }
    );


    if (updateDataParking[0] === 0) {
      throw new Error("Failed to update ParkingLot_Vehicle");
    }




    // Cập nhật sức chứa
    const updateParkingLot = await db.ParkingLot.update(
      {
        capacity: Sequelize.literal("capacity + 1"),
        // Cập nhật trạng thái còn trống hay không
        status: Sequelize.literal(
          "CASE WHEN capacity > 0 THEN 'Còn trống' ELSE 'Hết chỗ' END"  //nếu sức chứa là 0 (HẾt chỗ), khi ra thì tăng lên 1 => (Còn trống)
        ),
      },
      {
        where: {
          parkingLotId: data.parkingLotId,
        },
        transaction: t,
      }
    );

    await t.commit();
    await saveDetailHistory({
      id: data.historyRecord.id,
      type: 'Client',
      data: userDetail.toJSON()
    })
    return {
      EM: "ParkingLot_Vehicle and Ewallet updated successfully",
      EC: 1,
      DT: { updatedEwallet, updateDataParking },
    };
  } catch (error) {
    await t.rollback();
    console.error("Error updating ewallet balance and parking data:", error);
    return {
      EM: "Error updating ewallet balance and parking data",
      EC: -1,
      DT: "",
    };
  }
};

const updateTicketAndUserMongo = async (data) => {
  const t = await db.sequelize.transaction(); // Bắt đầu giao dịch Sequelize

  try {
    // Cập nhật thông tin thời gian ra của mongo
    let updateData = await VisitorTickets.findOneAndUpdate(
      {
        licensePlate: data.licensePlate,
        $expr: { $eq: ["$createdAt", "$updatedAt"] },
        parkingLotId: data.parkingLotId,
      },
      {
        $set: {
          updatedAt: new Date(),
        },
      },
      {
        returnDocument: 'after', // Sử dụng 'after' để trả về tài liệu sau khi cập nhật
        session: t.mongoSession // Đảm bảo MongoDB sử dụng session từ giao dịch Sequelize
      }
    )

    // Cập nhật sức chứa
    let updateParkingLot = await db.ParkingLot.update(
      {
        capacity: Sequelize.literal("capacity + 1"),
        // Cập nhật trạng thái còn trống hay không
        status: Sequelize.literal(
          "CASE WHEN capacity > 0 THEN 'Còn trống' ELSE 'Hết chỗ' END"
        ),
      },
      {
        where: {
          parkingLotId: data.parkingLotId,
        },
        transaction: t, // Sử dụng giao dịch Sequelize
      }
    );

    await t.commit(); // Commit giao dịch nếu mọi thứ đều thành công
    await saveDetailHistory({
      id: '',
      type: 'Khách vãng lai',
      data: updateData
    })

    return {
      EM: "Update data mongo success",
      EC: 1,
      DT: "",
    };
  } catch (error) {
    await t.rollback(); // Rollback giao dịch nếu có lỗi
    console.log(
      "Error at handleUpdateTicketAndUser in employeeControllers ",
      error
    );
    return {
      EM: "Error at updateTicketAndUserMongo in employeeService",
      EC: -1,
      DT: "",
    };
  }
};

const getAllTicket = async (stationId) => {
  try {
    let query = {};

    if (stationId && stationId !== 'all') {
      const sId = String(stationId).trim();
      const stationKeys = [sId];

      try {
        const lot = await MongoParkingLot.findOne({
          $or: [
            { legacyParkingLotId: sId },
            { code: sId.toUpperCase() },
            { description: sId }
          ]
        }).lean();

        if (lot) {
          if (lot.code) stationKeys.push(lot.code);
          if (lot.legacyParkingLotId) stationKeys.push(String(lot.legacyParkingLotId));
        }
      } catch (errLot) {
        console.log("Could not find MongoParkingLot in getAllTicket:", errLot.message);
      }

      query = { stationId: { $in: [...new Set(stationKeys)] } };
    }

    let historyDocs = await HistoryInOut.find(query).sort({ updatedAt: -1 }).lean();

    // Nếu lọc theo trạm cụ thể không có vé nào, fallback sang toàn bộ lịch sử để giao diện không bị rỗng
    if ((!historyDocs || historyDocs.length === 0) && Object.keys(query).length > 0) {
      historyDocs = await HistoryInOut.find({}).sort({ updatedAt: -1 }).lean();
    }

    if (!historyDocs || historyDocs.length === 0) {
      return { EM: "No ticket found", EC: 0, DT: [] };
    }

    // Lấy mapping userCode / rfidCard -> thông tin chủ xe từ Account và UserDetail
    const [accounts, userDetails] = await Promise.all([
      Account.find({}).select("userCode rfidCard role profile").lean(),
      UserDetail.find({}).select("userCode rfidCard name phoneNumber email role activePackage").lean(),
    ]);
    const rfidMap = {};
    const ownerNameMap = {};
    const ownerInfoMap = {};

    const mergeOwnerInfo = (key, data) => {
      if (!key) return;
      const k = String(key).trim().toUpperCase();
      const prev = ownerInfoMap[k] || {};
      ownerInfoMap[k] = {
        userCode: data.userCode || prev.userCode || null,
        name: data.name || prev.name || null,
        phoneNumber: data.phoneNumber || prev.phoneNumber || null,
        email: data.email || prev.email || null,
        role: data.role || prev.role || null,
        activePackage: data.activePackage || prev.activePackage || null,
      };
      if (ownerInfoMap[k].name) ownerNameMap[k] = ownerInfoMap[k].name;
    };

    accounts.forEach(acc => {
      if (acc.userCode) {
        const key = acc.userCode.toUpperCase();
        if (acc.rfidCard) rfidMap[key] = acc.rfidCard;
        const info = {
          userCode: acc.userCode,
          name: acc.profile?.name || null,
          phoneNumber: acc.profile?.phoneNumber || null,
          email: acc.profile?.email || null,
          role: acc.role === "Client" ? "Sinh viên" : (acc.role || null),
          activePackage: acc.profile?.activePackage || null,
        };
        mergeOwnerInfo(key, info);
        if (acc.rfidCard) mergeOwnerInfo(acc.rfidCard, info);
      }
    });

    userDetails.forEach(ud => {
      if (ud.userCode) {
        const info = {
          userCode: ud.userCode,
          name: ud.name || null,
          phoneNumber: ud.phoneNumber || null,
          email: ud.email || null,
          role: ud.role || null,
          activePackage: ud.activePackage || null,
        };
        mergeOwnerInfo(ud.userCode, info);
        if (ud.rfidCard) {
          if (!rfidMap[ud.userCode.toUpperCase()]) rfidMap[ud.userCode.toUpperCase()] = ud.rfidCard;
          mergeOwnerInfo(ud.rfidCard, info);
        }
      }
    });

    // Trải phẳng detailInOut để dễ trả về
    const tickets = historyDocs.flatMap((doc, docIdx) =>
      (doc.detailInOut || []).map((detail, dIdx) => {
        const plate = detail.vehicle?.plate || detail.licensePlate || "N/A";
        const vType = detail.vehicle?.type || "Xe máy";

        // Xác định mã thẻ RFID thực tế:
        // 1. Nếu bản ghi đã có rfidCard/cardCode
        // 2. Nếu userCode có mã thẻ rfidCard liên kết trong bảng Account (VD: 22222231 -> F464DE00)
        // 3. Nếu userCode chính là mã hex thẻ RFID (VD: F464DE00, 5D54C101, 35A1EE73...)
        // 4. Nếu là khách vãng lai: hiển thị "Thẻ vãng lai"
        let rfidCard = detail.rfidCard || detail.cardCode;
        const uCode = (doc.userCode || "").toUpperCase();

        if (!rfidCard) {
          if (rfidMap[uCode]) {
            rfidCard = rfidMap[uCode];
          } else if (/^[0-9A-F]{8}$/i.test(uCode)) {
            rfidCard = uCode;
          } else if (uCode.startsWith("GUEST")) {
            rfidCard = "Thẻ vãng lai";
          } else {
            rfidCard = doc.userCode || "N/A";
          }
        }

        // Trạng thái đối soát:
        // Các lượt xe đã ghi nhận trong lịch sử ra vào bãi đều là lượt xe đã đối soát qua cổng
        const verificationStatus = detail.verificationStatus || (detail.isSuspicious ? "WARNING" : "SUCCESS");
        const verificationNote = detail.verificationNote || (
          verificationStatus === "WARNING"
            ? "Cảnh báo nghi vấn: Phát hiện chênh lệch thông tin đối soát tại cổng"
            : "Đối soát thành công: Thẻ và biển số trùng khớp"
        );

        const isManual = Boolean(
          detail.isManual ||
          detail.entryMethod === "MANUAL" ||
          detail.exitMethod === "MANUAL" ||
          String(detail.ref || "").startsWith("MANUAL_") ||
          String(doc.userCode || "").startsWith("MANUAL_") ||
          String(rfidCard || "").startsWith("MANUAL_")
        );
        const entryMethod = detail.entryMethod || (isManual ? "MANUAL" : "RFID");

        return {
          id: detail._id ? String(detail._id) : `${doc._id || docIdx}_${dIdx}`,
          userCode: doc.userCode,
          ownerName: ownerNameMap[uCode] || null,
          ownerInfo: ownerInfoMap[uCode] || null,
          phoneNumber: ownerInfoMap[uCode]?.phoneNumber || null,
          email: ownerInfoMap[uCode]?.email || null,
          userRole: ownerInfoMap[uCode]?.role || null,
          stationId: doc.stationId,
          rfidCard: rfidCard,
          parkingLotName: detail.parkingLotName || "Bãi đỗ chính",
          stationary: detail.stationary || doc.stationId,
          timeIn: detail.timeIn,
          timeOut: detail.timeOut,
          type: detail.type,
          vehicle: {
            plate: plate,
            type: vType,
          },
          licensePlate: plate,
          cost: detail.cost,
          paymentMethod: detail.paymentMethod,
          packageName: detail.packageName,
          verificationStatus: verificationStatus,
          verificationNote: verificationNote,
          ref: detail.ref || null,
          isManual: isManual,
          entryMethod: entryMethod,
        };
      })
    );

    // Sắp xếp vé mới nhất lên đầu
    tickets.sort((a, b) => new Date(b.timeIn || 0) - new Date(a.timeIn || 0));

    return {
      EM: "Success",
      EC: 1,
      DT: tickets,
    };
  } catch (error) {
    console.log("Error at getAllTicket in employeeService: ", error);
    return {
      EM: "Error at getAllTicket in employeeService",
      EC: -1,
      DT: [],
    };
  }
};


// Danh sách xe trong bãi

const getAllTicketInArea = async (data) => {
  try {
    // Lấy thông tin khu đỗ xe
    let userWithParkingLot = await db.User.findOne({
      where: {
        userCode: data.userCode, // Khi có thông tin đăng nhập thì sửa lại thông tin của nhân viên
      },
      include: {
        model: db.ParkingLot,
        as: "ParkingLot", // Đảm bảo alias là 'ParkingLot' như định nghĩa trong mối quan hệ
      },
    });

    // Nếu không tìm thấy người dùng với userCode
    if (!userWithParkingLot) {
      return {
        EM: "User not found",
        EC: -1,
        DT: "",
      };
    }

    // Lấy tên khu đỗ xe
    let parkingLotName = userWithParkingLot.ParkingLot.parkingLotName;

    // Danh sách vé của khách hàng trong bảng ParkingLot_Vehicle
    let allTicketDB = await db.ParkingLot_Vehicle.findAll({
      where: {
        parkingLotId: userWithParkingLot.parkingLotId,
        [Op.and]: [
          Sequelize.where(
            Sequelize.col("ParkingLot_Vehicle.createdAt"),
            Sequelize.col("ParkingLot_Vehicle.updatedAt")
          ),
        ],
      },
      include: [
        {
          model: db.Vehicle,
          as: "Vehicle",
          include: {
            model: db.User,
            as: "User",
            attributes: ["userCode"],
          },
        },
      ],
    });

    // Danh sách vé vãng lai
    let allTicketMG = await VisitorTickets.find({
      $and: [
        { parkingLotId: userWithParkingLot.ParkingLot.parkingLotId },
        { $expr: { $eq: ["$createdAt", "$updatedAt"] } },
      ],
    });

    // Lấy danh sách tất cả userCodes từ allTicketDB
    let userCodes = allTicketDB.map((ticket) => ticket.Vehicle.User.userCode);

    // Truy vấn thông tin chi tiết của tất cả người dùng theo userCodes
    let userDetails = await UserDetail.find({
      userCode: { $in: userCodes },
    });

    // Tạo một Map từ thông tin người dùng dựa trên userCode
    let userDetailsMap = new Map();
    userDetails.forEach((user) => {
      userDetailsMap.set(user.userCode, user);
    });

    // Tạo một Map từ MongoDB data dựa trên ticketId
    let mongoTicketsMap = new Map();
    allTicketMG.forEach((ticket) => {
      mongoTicketsMap.set(ticket._id, ticket); // Đảm bảo sử dụng đúng thuộc tính _id
    });

    // Kết hợp dữ liệu từ MariaDB và thêm thông tin người dùng và tên khu đỗ xe vào mỗi vé
    let combinedTickets = allTicketDB.map((dbTicket) => {
      let userDetail = userDetailsMap.get(dbTicket.Vehicle.User.userCode);
      return {
        ...dbTicket.dataValues,
        userDetail: userDetail, // Thêm thông tin người dùng vào vé
        parkingLotName: parkingLotName, // Thêm tên khu đỗ xe vào vé
      };
    });

    return {
      EM: "Success",
      EC: 1,
      DT: {
        combinedTickets,
        mongoTickets: Array.from(mongoTicketsMap.values()), // Trả về mongoTicketsMap như một mảng
      },
    };
  } catch (error) {
    console.log("Error at getAllTicketInArea in employeeService: ", error);
    return {
      EM: "Error at getAllTicketInArea in employeeService",
      EC: -1,
      DT: "",
    };
  }
};

const saveDetailHistory = async (data) => {
  try {
    //lấy chi tiết giao dịch sau khi hoàn tất thanh toán
    // console.log('data: ', data.data.userCode);
    let historyInOut = data.type === 'Client' ? await db.ParkingLot_Vehicle.findOne({ where: { id: data.id } }) : data

    //  console.log("updateDataParking result:", updateDataParking);
    //console.log('loại người dùng: ', data.type, 'chi tiết dao dịch sau khi hoàn tất thanh toán: ', data.type === 'Client' ? historyInOut.toJSON() : historyInOut);
    if (data.type === 'Client') { //lưu lịch sử ra vào của người dùng
      let parkingLot = await db.ParkingLot.findOne({ where: { parkingLotId: historyInOut.parkingLotId } })
      let oldRecord = await HistoryInOut.findOne({ userCode: data.data.userCode })
      if (!oldRecord) { //nếu chưa có lịch sử giao dịch nào, tạo mới
        let newRecord = await HistoryInOut.create({
          userCode: data.data.userCode,
          vehicleId: historyInOut.vehicleId,
          detailInOut: [
            {
              parkingLotName: parkingLot.description,
              timeIn: historyInOut.createdAt,
              timeOut: historyInOut.updatedAt
            }
          ]
        },
          {
            returnDocument: 'after', // Sử dụng 'after' để trả về tài liệu sau khi cập nhật
          })
        //('record updated ted ted: ', newRecord);
      } else {  //nếu có rồi, chèn thêm lịch sử giao dịch mới vào
        let newDetail = {
          parkingLotName: parkingLot.description,
          timeIn: historyInOut.createdAt,
          timeOut: historyInOut.updatedAt
        }
        let updateRecord = await HistoryInOut.findOneAndUpdate(
          { userCode: data.data.userCode },
          { $push: { detailInOut: newDetail } },
          { new: true } // Trả về bản ghi sau khi cập nhật
        );
        // console.log('record updated edt edt: ', updateRecord);
      }
    } else {  //lưu lịch sử ra vào khách vãng lai
      let parkingLot = await db.ParkingLot.findOne({ where: { parkingLotId: historyInOut.data.parkingLotId } })
      let oldRecord = await HistoryInOut.findOne({ vehicleId: historyInOut.data.licensePlate })
      if (!oldRecord) {
        let newRecord = await HistoryInOut.create({
          userCode: 'Khách vãng lai',
          vehicleId: historyInOut.data.licensePlate,
          detailInOut: [
            {
              parkingLotName: parkingLot.description,
              timeIn: historyInOut.data.createdAt,
              timeOut: historyInOut.data.updatedAt
            }
          ]
        },
          {
            returnDocument: 'after', // Sử dụng 'after' để trả về tài liệu sau khi cập nhật
          })
        //console.log('record updated ted ted2: ', newRecord);
      } else {  //nếu có rồi, chèn thêm lịch sử giao dịch mới vào
        let newDetail = {
          parkingLotName: parkingLot.description,
          timeIn: historyInOut.data?.createdAt,
          timeOut: historyInOut.data?.updatedAt
        }
        let updateRecord = await HistoryInOut.findOneAndUpdate(
          { vehicleId: historyInOut.data.licensePlate },
          { $push: { detailInOut: newDetail } },
          { new: true } // Trả về bản ghi sau khi cập nhật
        );
        //console.log('record updated edt edt2: ', updateRecord);
      }
    }
  } catch (error) {
    console.log('error at saveDetailHistory: ', error);
  }
}

// Danh sách xe ngoài bãi
const getAllTicketOutArea = async (data) => {
  try {
    // Lấy thông tin khu đỗ xe
    let userWithParkingLot = await db.User.findOne({
      where: {
        userCode: data.userCode, // Khi có thông tin đăng nhập thì sửa lại thông tin của nhân viên
      },
      include: {
        model: db.ParkingLot,
        as: "ParkingLot", // Đảm bảo alias là 'ParkingLot' như định nghĩa trong mối quan hệ
      },
    });

    // Nếu không tìm thấy người dùng với userCode
    if (!userWithParkingLot) {
      return {
        EM: "User not found",
        EC: -1,
        DT: "",
      };
    }

    // Lấy tên khu đỗ xe
    let parkingLotName = userWithParkingLot.ParkingLot.parkingLotName;

    // Danh sách vé của khách hàng trong bảng ParkingLot_Vehicle
    let allTicketDB = await db.ParkingLot_Vehicle.findAll({
      where: {
        parkingLotId: userWithParkingLot.parkingLotId,
        [Op.not]: [
          Sequelize.where(
            Sequelize.col("ParkingLot_Vehicle.createdAt"),
            Sequelize.col("ParkingLot_Vehicle.updatedAt")
          ),
        ],
      },
      include: [
        {
          model: db.Vehicle,
          as: "Vehicle",
          include: {
            model: db.User,
            as: "User",
            attributes: ["userCode"],
          },
        },
      ],
    });

    // Danh sách vé vãng lai
    let allTicketMG = await VisitorTickets.find({
      $and: [
        { parkingLotId: userWithParkingLot.ParkingLot.parkingLotId },
        { $expr: { $ne: ["$createdAt", "$updatedAt"] } },
      ],
    });

    // Lấy danh sách tất cả userCodes từ allTicketDB
    let userCodes = allTicketDB.map((ticket) => ticket.Vehicle.User.userCode);

    // Truy vấn thông tin chi tiết của tất cả người dùng theo userCodes
    let userDetails = await UserDetail.find({
      userCode: { $in: userCodes },
    });

    // Tạo một Map từ thông tin người dùng dựa trên userCode
    let userDetailsMap = new Map();
    userDetails.forEach((user) => {
      userDetailsMap.set(user.userCode, user);
    });

    // Tạo một Map từ MongoDB data dựa trên ticketId
    let mongoTicketsMap = new Map();
    allTicketMG.forEach((ticket) => {
      mongoTicketsMap.set(ticket._id, ticket); // Đảm bảo sử dụng đúng thuộc tính _id
    });

    // Kết hợp dữ liệu từ MariaDB và thêm thông tin người dùng và tên khu đỗ xe vào mỗi vé
    let combinedTickets = allTicketDB.map((dbTicket) => {
      let userDetail = userDetailsMap.get(dbTicket.Vehicle.User.userCode);
      return {
        ...dbTicket.dataValues,
        userDetail: userDetail, // Thêm thông tin người dùng vào vé
        parkingLotName: parkingLotName, // Thêm tên khu đỗ xe vào vé
      };
    });

    return {
      EM: "Success",
      EC: 1,
      DT: {
        combinedTickets,
        mongoTickets: Array.from(mongoTicketsMap.values()), // Trả về mongoTicketsMap như một mảng
      },
    };
  } catch (error) {
    console.log("Error at getAllTicketOutArea in employeeService: ", error);
    return {
      EM: "Error at getAllTicketOutArea in employeeService",
      EC: -1,
      DT: "",
    };
  }
};

// Danh sách xe theo biển số
const getTicketByLicensePlate = async (data) => {
  try {
    // Lấy thông tin khu đỗ xe
    let userWithParkingLot = await db.User.findOne({
      where: {
        userCode: data.userCode, // Khi có thông tin đăng nhập thì sửa lại thông tin của nhân viên
      },
      include: {
        model: db.ParkingLot,
        as: "ParkingLot", // Đảm bảo alias là 'ParkingLot' như định nghĩa trong mối quan hệ
      },
    });

    // Nếu không tìm thấy người dùng với userCode
    if (!userWithParkingLot) {
      return {
        EM: "User not found",
        EC: -1,
        DT: "",
      };
    }

    // Lấy tên khu đỗ xe
    let parkingLotName = userWithParkingLot.ParkingLot.parkingLotName;

    // Danh sách vé của khách hàng trong bảng ParkingLot_Vehicle
    let allTicketDB = await db.ParkingLot_Vehicle.findAll({
      where: {
        parkingLotId: userWithParkingLot.parkingLotId,
      },
      include: [
        {
          model: db.Vehicle,
          as: "Vehicle",
          where: {
            license_plate: data.licensePlate,
          },
          include: {
            model: db.User,
            as: "User",
            attributes: ["userCode"],
          },
        },
      ],
    });

    //console.log("allTicketDB: ", allTicketDB);

    // Danh sách vé vãng lai
    let allTicketMG = await VisitorTickets.find({
      parkingLotId: userWithParkingLot.parkingLotId,
      licensePlate: buildNormalizedPlateRegex(data.licensePlate) || data.licensePlate,
    });

    //("allTicketMG: ", allTicketMG);

    // Lấy danh sách tất cả userCodes từ allTicketDB
    let userCodes = allTicketDB.map((ticket) => ticket.Vehicle.User.userCode);

    //console.log("userCodes: ", userCodes);

    // Truy vấn thông tin chi tiết của tất cả người dùng theo userCodes
    let userDetails = await UserDetail.find({
      $and: [{
        userCode: { $in: userCodes },
      }]
    });

    //console.log("userDetails: ", userDetails);

    // Tạo một Map từ thông tin người dùng dựa trên userCode
    let userDetailsMap = new Map();
    userDetails.forEach((user) => {
      userDetailsMap.set(user.userCode, user);
    });

    // Tạo một Map từ MongoDB data dựa trên ticketId
    let mongoTicketsMap = new Map();
    allTicketMG.forEach((ticket) => {
      mongoTicketsMap.set(ticket._id, ticket); // Đảm bảo sử dụng đúng thuộc tính _id
    });

    // Kết hợp dữ liệu từ MariaDB và thêm thông tin người dùng và tên khu đỗ xe vào mỗi vé
    let combinedTickets = allTicketDB.map((dbTicket) => {
      let userDetail = userDetailsMap.get(dbTicket.Vehicle.User.userCode);
      return {
        ...dbTicket.dataValues,
        userDetail: userDetail, // Thêm thông tin người dùng vào vé
        parkingLotName: parkingLotName, // Thêm tên khu đỗ xe vào vé
      };
    });

    return {
      EM: "Success",
      EC: 1,
      DT: {
        combinedTickets,
        mongoTickets: Array.from(mongoTicketsMap.values()), // Trả về mongoTicketsMap như một mảng
      },
    };
  } catch (error) {
    console.log("Error at getTicketByLicensePlate in employeeService: ", error);
    return {
      EM: "Error at getTicketByLicensePlate in employeeService",
      EC: -1,
      DT: "",
    };
  }
};

// Danh sách xe theo biển số những xe đang ở trong bãi
const getTicketByLicensePlateInArea = async (data) => {
  try {
    // Lấy thông tin khu đỗ xe
    let userWithParkingLot = await db.User.findOne({
      where: {
        userCode: data.userCode, // Khi có thông tin đăng nhập thì sửa lại thông tin của nhân viên
      },
      include: {
        model: db.ParkingLot,
        as: "ParkingLot", // Đảm bảo alias là 'ParkingLot' như định nghĩa trong mối quan hệ
      },
    });

    // Nếu không tìm thấy người dùng với userCode
    if (!userWithParkingLot) {
      return {
        EM: "User not found",
        EC: -1,
        DT: "",
      };
    }

    // Lấy tên khu đỗ xe
    let parkingLotName = userWithParkingLot.ParkingLot.parkingLotName;

    // Danh sách vé của khách hàng trong bảng ParkingLot_Vehicle
    let allTicketDB = await db.ParkingLot_Vehicle.findAll({
      where: {
        parkingLotId: userWithParkingLot.parkingLotId,
        [Op.and]: [
          Sequelize.where(
            Sequelize.col("ParkingLot_Vehicle.createdAt"),
            Sequelize.col("ParkingLot_Vehicle.updatedAt")
          ),
        ],
      },
      include: [
        {
          model: db.Vehicle,
          as: "Vehicle",
          where: {
            license_plate: data.licensePlate,
          },
          include: {
            model: db.User,
            as: "User",
            attributes: ["userCode"],
          },
        },
      ],
    });

    // Danh sách vé vãng lai
    let allTicketMG = await VisitorTickets.find({
      parkingLotId: userWithParkingLot.parkingLotId,
      licensePlate: buildNormalizedPlateRegex(data.licensePlate) || data.licensePlate,
      $expr: { $eq: ["$createdAt", "$updatedAt"] },
    });

    // Lấy danh sách tất cả userCodes từ allTicketDB
    let userCodes = allTicketDB.map((ticket) => ticket.Vehicle.User.userCode);

    // Truy vấn thông tin chi tiết của tất cả người dùng theo userCodes
    let userDetails = await UserDetail.find({
      $and: [{
        userCode: { $in: userCodes },
      }]
    });

    // Tạo một Map từ thông tin người dùng dựa trên userCode
    let userDetailsMap = new Map();
    userDetails.forEach((user) => {
      userDetailsMap.set(user.userCode, user);
    });

    // Tạo một Map từ MongoDB data dựa trên ticketId
    let mongoTicketsMap = new Map();
    allTicketMG.forEach((ticket) => {
      mongoTicketsMap.set(ticket._id, ticket); // Đảm bảo sử dụng đúng thuộc tính _id
    });

    // Kết hợp dữ liệu từ MariaDB và thêm thông tin người dùng và tên khu đỗ xe vào mỗi vé
    let combinedTickets = allTicketDB.map((dbTicket) => {
      let userDetail = userDetailsMap.get(dbTicket.Vehicle.User.userCode);
      return {
        ...dbTicket.dataValues,
        userDetail: userDetail, // Thêm thông tin người dùng vào vé
        parkingLotName: parkingLotName, // Thêm tên khu đỗ xe vào vé
      };
    });

    return {
      EM: "Success",
      EC: 1,
      DT: {
        combinedTickets,
        mongoTickets: Array.from(mongoTicketsMap.values()), // Trả về mongoTicketsMap như một mảng
      },
    };
  } catch (error) {
    console.log("Error at getTicketByLicensePlateInArea in employeeService: ", error);
    return {
      EM: "Error at getTicketByLicensePlateInArea in employeeService",
      EC: -1,
      DT: "",
    };
  }
};

// Danh sách xe theo biển số những xe đang ở ngoài bãi
const getTicketByLicensePlateOutArea = async (data) => {
  try {
    // Lấy thông tin khu đỗ xe
    let userWithParkingLot = await db.User.findOne({
      where: {
        userCode: data.userCode, // Khi có thông tin đăng nhập thì sửa lại thông tin của nhân viên
      },
      include: {
        model: db.ParkingLot,
        as: "ParkingLot", // Đảm bảo alias là 'ParkingLot' như định nghĩa trong mối quan hệ
      },
    });

    // Nếu không tìm thấy người dùng với userCode
    if (!userWithParkingLot) {
      return {
        EM: "User not found",
        EC: -1,
        DT: "",
      };
    }

    // Lấy tên khu đỗ xe
    let parkingLotName = userWithParkingLot.ParkingLot.parkingLotName;

    // Danh sách vé của khách hàng trong bảng ParkingLot_Vehicle
    let allTicketDB = await db.ParkingLot_Vehicle.findAll({
      where: {
        parkingLotId: userWithParkingLot.parkingLotId,
        [Op.not]: [
          Sequelize.where(
            Sequelize.col("ParkingLot_Vehicle.createdAt"),
            Sequelize.col("ParkingLot_Vehicle.updatedAt")
          ),
        ],
      },
      include: [
        {
          model: db.Vehicle,
          as: "Vehicle",
          where: {
            license_plate: data.licensePlate,
          },
          include: {
            model: db.User,
            as: "User",
            attributes: ["userCode"],
          },
        },
      ],
    });

    // Danh sách vé vãng lai
    let allTicketMG = await VisitorTickets.find({
      parkingLotId: userWithParkingLot.parkingLotId,
      licensePlate: buildNormalizedPlateRegex(data.licensePlate) || data.licensePlate,
      $expr: { $ne: ["$createdAt", "$updatedAt"] },
    });

    // Lấy danh sách tất cả userCodes từ allTicketDB
    let userCodes = allTicketDB.map((ticket) => ticket.Vehicle.User.userCode);

    // Truy vấn thông tin chi tiết của tất cả người dùng theo userCodes
    let userDetails = await UserDetail.find({
      $and: [{
        parkingLotId: userWithParkingLot.parkingLotId,
        licensePlate: data.licensePlate,
        $expr: { $ne: ["$createdAt", "$updatedAt"] },
      }]
    });

    // Tạo một Map từ thông tin người dùng dựa trên userCode
    let userDetailsMap = new Map();
    userDetails.forEach((user) => {
      userDetailsMap.set(user.userCode, user);
    });

    // Tạo một Map từ MongoDB data dựa trên ticketId
    let mongoTicketsMap = new Map();
    allTicketMG.forEach((ticket) => {
      mongoTicketsMap.set(ticket._id, ticket); // Đảm bảo sử dụng đúng thuộc tính _id
    });

    // Kết hợp dữ liệu từ MariaDB và thêm thông tin người dùng và tên khu đỗ xe vào mỗi vé
    let combinedTickets = allTicketDB.map((dbTicket) => {
      let userDetail = userDetailsMap.get(dbTicket.Vehicle.User.userCode);
      return {
        ...dbTicket.dataValues,
        userDetail: userDetail, // Thêm thông tin người dùng vào vé
        parkingLotName: parkingLotName, // Thêm tên khu đỗ xe vào vé
      };
    });

    return {
      EM: "Success",
      EC: 1,
      DT: {
        combinedTickets,
        mongoTickets: Array.from(mongoTicketsMap.values()), // Trả về mongoTicketsMap như một mảng
      },
    };
  } catch (error) {
    console.log("Error at getTicketByLicensePlateOutArea in employeeService: ", error);
    return {
      EM: "Error at getTicketByLicensePlateOutArea in employeeService",
      EC: -1,
      DT: "",
    };
  }
};


/**
 * Tính toán biểu phí gửi xe (cước ngày thường vs phụ thu gửi qua đêm)
 * - Khách có gói tháng hợp lệ (isPkgActive): 0 VNĐ
 * - Khách vãng lai / xe lượt thông thường ban ngày: 4.000 VNĐ
 * - Xe gửi qua đêm (vượt mốc 23h00 hoặc gửi từ đêm sang sáng hôm sau): 4.000đ + 6.000đ = 10.000 VNĐ
 */
const calculateParkingFee = (timeIn, timeOut = new Date(), isPkgActive = false, baseFee = 4000, overnightSurcharge = 6000) => {
  if (isPkgActive) return 0;
  if (!timeIn) return baseFee;

  const start = new Date(timeIn);
  const end = timeOut ? new Date(timeOut) : new Date();

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return baseFee;
  }

  const inHour = start.getHours();
  const outHour = end.getHours();
  const diffHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);

  // Điều kiện gửi xe qua đêm:
  // 1. Khác ngày (qua đêm qua mốc 00h00)
  // 2. Hoặc gửi liên tục từ 10 tiếng trở lên
  // 3. Hoặc vào/ra trong khung giờ đêm (22h00 đêm hôm trước - 06h00 sáng hôm sau)
  const isDiffDate = start.toDateString() !== end.toDateString();
  const isOvernight = isDiffDate ||
                      diffHours >= 10 ||
                      inHour >= 22 ||
                      inHour < 6 ||
                      outHour < 6;

  if (isOvernight) {
    return baseFee + overnightSurcharge; // 10.000 VNĐ
  }

  return baseFee; // 4.000 VNĐ
};

const handleSaveInOutHistory = async (data) => {
  try {
    console.log("data save to history: ", data);

    // Ho tro ca payload userData moi va payload phang tu backend Auto Detect.
    const userData = data?.userData || {
      userInfo: data?.userInfo?.userData || (data?.userInfo && typeof data.userInfo === "object" ? data.userInfo : null) || {
        userCode: "GUEST_KHACH_VANGLAI",
        name: "Khach vang lai",
      },
      vehicleInfo: data?.licensePlate ? [{
        plate: data.licensePlate,
        vehicle: { type: data?.vehicleType || "Unknown" },
      }] : [],
      timeIn: data?.timeIn,
      timeOut: data?.timeOut,
      type: data?.type,
      ref: data?.ref,
      stationId: data?.stationId,
      entryMethod: data?.entryMethod,
      exitMethod: data?.exitMethod,
      skipSlotUpdate: true,
    };
    const rawUserInfo = userData?.userInfo || data?.userInfo;
    const userInfoCandidate = rawUserInfo?.userData || rawUserInfo;
    const userInfo = userInfoCandidate && typeof userInfoCandidate === "object"
      ? userInfoCandidate
      : {
          userCode: data?.userCode || data?.licensePlate || userData?.userCode || userData?.licensePlate || "GUEST_KHACH_VANGLAI",
          name: "Khách vãng lai",
        };
    const vehicleInfo = userData?.vehicleInfo?.[0]; // lấy xe đầu tiên
    console.log("vehicle info: ", vehicleInfo);

    if (!vehicleInfo) {
      return { EM: "Missing vehicle info", EC: -1, DT: [] };
    }

    let historyDoc = userData.ref
      ? (await HistoryInOut.findOne({
          stationId: userData.stationId,
          detailInOut: { $elemMatch: { ref: userData.ref } },
        }) || await HistoryInOut.findOne({
          detailInOut: { $elemMatch: { ref: userData.ref } },
        }))
      : null;
    if (!historyDoc) {
      historyDoc = await HistoryInOut.findOne({
        userCode: userInfo.userCode,
        stationId: userData.stationId,
      });
    }

    // Tra cứu dự phòng theo biển số xe (cho trường hợp nhập biển thủ công không qua quẹt thẻ)
    if (!historyDoc && vehicleInfo?.plate) {
      const targetP = (vehicleInfo.plate || "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
      const allActiveDocs = await HistoryInOut.find({
        "detailInOut": {
          $elemMatch: {
            timeOut: null,
            type: "IN"
          }
        }
      });
      for (const doc of allActiveDocs) {
        if (doc.detailInOut?.some(d => d.type === "IN" && _.isNull(d.timeOut) && (d.vehicle?.plate || "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase() === targetP)) {
          historyDoc = doc;
          break;
        }
      }
    }

    if (userData.type === "IN") {
      if (userData.ref && historyDoc?.detailInOut?.some((detail) => detail.ref === userData.ref)) {
        return { EM: "History session already exists", EC: 1, DT: { ref: userData.ref } };
      }
      // Kiểm tra Gói giữ xe thành viên (activePackage)
      const activePkg = userInfo?.activePackage;
      const isPkgActive = activePkg &&
                          ['ACTIVE', 'APPROVED'].includes(String(activePkg.status || '').toUpperCase()) &&
                          new Date(activePkg.expiresAt) >= new Date();

      const calculatedCost = userData?.cost !== undefined 
        ? userData.cost 
        : calculateParkingFee(userData.timeIn, userData.timeOut, isPkgActive);

      const calculatedMethod = userData?.paymentMethod 
        || (isPkgActive ? (activePkg?.packageName || "Gói xe thành viên") : (userInfo?.userCode === "GUEST_KHACH_VANGLAI" ? "Tiền mặt / QR" : "Ví điện tử"));

      const calculatedPkgName = userData?.packageName 
        || (isPkgActive ? (activePkg?.packageName || "Gói xe thành viên") : null);

      // tạo detail mới
      const isManualEntry = Boolean(
        userData.isManual || 
        userData.entryMethod === "MANUAL" || 
        data?.isManual || 
        String(userData.ref || '').startsWith('MANUAL_') ||
        String(data?.ref || '').startsWith('MANUAL_')
      );
      const detail = {
        parkingLotName: userData.parkingLotName || userData.stationId || "Bãi đỗ chính",
        stationary: userData.stationId || "1",
        timeIn: userData.timeIn || new Date(),
        timeOut: null,
        type: "IN",
        vehicle: {
          plate: vehicleInfo.plate,
          type: vehicleInfo.vehicle?.type || "Unknown",
        },
        cost: calculatedCost,
        paymentMethod: calculatedMethod,
        packageName: calculatedPkgName,
        ref: userData.ref || data?.ref || null,
        isManual: isManualEntry,
        entryMethod: isManualEntry ? "MANUAL" : (userData.entryMethod || "RFID"),
      };

      if (historyDoc) {
        historyDoc.detailInOut.push(detail);
        await historyDoc.save();
      } else {
        historyDoc = new HistoryInOut({
          userCode: userInfo.userCode,
          stationId: userData.stationId || "1",
          detailInOut: [detail],
        });
        await historyDoc.save();
      }

      // Ghi nhận mỗi lượt sử dụng gói trong lịch sử giao dịch ví (số tiền 0đ).
      // referenceId giúp tránh tạo trùng nếu cùng một lượt quét được gửi lại.
      if (isPkgActive && userInfo?.userCode) {
        try {
          const userAccount = await db.UserAccount.findOne({
            where: { userCode: userInfo.userCode },
            attributes: ["ewalletId"],
            raw: true,
          });

          if (userAccount?.ewalletId) {
            const wallet = await db.Ewallet.findOne({
              where: { ewalletId: userAccount.ewalletId },
              attributes: ["balance"],
              raw: true,
            });
            const usageTime = new Date(detail.timeIn);
            const normalizedPlate = String(detail.vehicle?.plate || "unknown")
              .replace(/[^a-zA-Z0-9]/g, "")
              .toLowerCase();
            const referenceId = [
              "package_usage",
              userInfo.userCode,
              detail.stationary,
              normalizedPlate,
              usageTime.toISOString(),
            ].join(":");

            const alreadyLogged = await HistoryTransaction.exists({
              ewalletId: userAccount.ewalletId.toString(),
              detailTransaction: {
                $elemMatch: { type: "package_usage", referenceId },
              },
            });

            if (!alreadyLogged) {
              await HistoryTransaction.updateOne(
                { ewalletId: userAccount.ewalletId.toString() },
                {
                  $push: {
                    detailTransaction: {
                      date: usageTime,
                      balance: Number(wallet?.balance || 0),
                      type: "package_usage",
                      amount: 0,
                      description: `Thanh toán phí gửi xe bằng ${calculatedPkgName}`,
                      packageName: calculatedPkgName,
                      parkingLotName: detail.parkingLotName,
                      licensePlate: detail.vehicle?.plate || "N/A",
                      referenceId,
                    },
                  },
                },
                { upsert: true }
              );
              console.log("Đã ghi lịch sử sử dụng gói:", referenceId);
            }
          } else {
            console.log("Chưa ghi lịch sử sử dụng gói: không tìm thấy ví của", userInfo.userCode);
          }
        } catch (packageHistoryError) {
          console.log("Lỗi ghi lịch sử sử dụng gói:", packageHistoryError.message);
        }
      }
    } else if (userData.type === "OUT") {
      console.log("run userData.type === OUT");

      if (!historyDoc) {
        return { EM: "No history found for OUT", EC: -1, DT: [] };
      }

      // tìm detail IN gần nhất chưa có timeOut và khớp biển số
      const targetPlate = (vehicleInfo.plate || "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
      const lastDetail = [...historyDoc.detailInOut]
        .reverse()
        .find(
          (d) =>
            d.type === "IN" &&
            _.isNull(d.timeOut) &&
            (userData.ref ? (d.ref === userData.ref || !d.ref) : true) &&
            (d.vehicle?.plate || "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase() === targetPlate
        );

      console.log("last Detail: ", lastDetail);

      if (lastDetail) {
        if (!lastDetail.ref && (userData.ref || data?.ref)) lastDetail.ref = userData.ref || data.ref;
        lastDetail.timeOut = userData.timeOut ? new Date(userData.timeOut) : new Date();
        lastDetail.type = "OUT";
        if (userData.isManual || data?.isManual || userData.entryMethod === "MANUAL") {
          lastDetail.isManual = true;
          lastDetail.exitMethod = "MANUAL";
        }
        const activePkg = userInfo?.activePackage;
        const isPkgActive = activePkg && ['ACTIVE', 'APPROVED'].includes(String(activePkg.status || '').toUpperCase()) && new Date(activePkg.expiresAt) >= new Date();
        if (userData.cost !== undefined) {
          lastDetail.cost = userData.cost;
        } else {
          lastDetail.cost = calculateParkingFee(lastDetail.timeIn, lastDetail.timeOut, isPkgActive);
        }
        await historyDoc.save();
      } else {
        return {
          EM: "No matching IN record to update OUT",
          EC: -1,
          DT: [],
        };
      }
    }

    // Cập nhật sức chứa bãi đỗ xe (capacity)
    try {
      if (userData.stationId && !userData.skipSlotUpdate) {
        await parkingLotService.handleUpdateSlot({
          id: userData.stationId,
          type: userData.type,
          numberPlate: vehicleInfo?.plate
        });
      }
    } catch (errSlot) {
      console.log("Chưa cập nhật slot bãi xe từ handleSaveInOutHistory:", errSlot.message);
    }

    // Lưu thông báo qua HTTP 1014; Socket.IO tích hợp phát realtime qua cổng 3001
    if (userInfo?.userCode) {
      try {
        const notiTitle = userData.type === "IN" ? "Thông báo xe vào bãi đỗ" : "Thông báo xe ra khỏi bãi đỗ";
        const notiMsg = userData.type === "IN"
          ? `Xe biển số ${vehicleInfo?.plate || ''} đã vào bãi đỗ ${userData.stationId || ''} lúc ${new Date().toLocaleTimeString('vi-VN')}.`
          : `Xe biển số ${vehicleInfo?.plate || ''} đã ra khỏi bãi đỗ ${userData.stationId || ''} lúc ${new Date().toLocaleTimeString('vi-VN')}.`;

        const notiPayload = {
          userId: userInfo.userCode,
          title: notiTitle,
          message: notiMsg,
          type: userData.type === "IN" ? "PARKING_IN" : "PARKING_OUT"
        };

        axios.post(`${process.env.NOTIFICATION_API_URL || "http://localhost:1000"}/api/notifications`, notiPayload)
          .catch(e => console.log("Chưa gửi được thông báo xe vào/ra:", e.message));

        console.log("✅ Đã phát thông báo xe vào/ra tới userCode:", userInfo.userCode);
      } catch (notiErr) {
        console.log("⚠️ Lỗi gửi thông báo xe vào/ra:", notiErr.message);
      }
    }

    return {
      EM: "Save history successfully",
      EC: 1,
      DT: historyDoc,
    };
  } catch (error) {
    console.log("Error at handleSaveInOutHistory in employeeService: ", error);
    return {
      EM: "Error at handleSaveInOutHistory in employeeService",
      EC: -1,
      DT: "",
    };
  }
};

const loadParkingEvidenceRecord = async (history, ref) => {
  if (!history) return { EM: "Evidence not found", EC: 0, DT: null };
  const safeSegment = (value) => String(value || "unknown").trim().replace(/[^a-zA-Z0-9_.-]/g, "_");
  const station = encodeURIComponent(String(history.stationId || "unknown"));
  const session = encodeURIComponent(String(ref));
  const redis = await getParkingEvidenceRedis();
  const keys = Array.from(new Set([
    `bgx:station:${station}:auto:session:${session}`,
    `bgx:station:${station}:scan:session:${session}`,
    `bgx:station:${station}:session:${session}`,
    `bgx:station:9:scan:session:${session}`,
    `bgx:station:9:auto:session:${session}`,
    `bgx:station:9:session:${session}`,
  ]));

  const records = [];
  for (const key of keys) {
    const value = await redis.get(key);
    if (value) {
      try {
        const parsed = JSON.parse(value);
        if (parsed) records.push(parsed);
      } catch (_) {}
    }
  }

  // Fallback: tìm kiếm toàn bộ session khớp mã ref trong Redis (khi vào ở trạm/luồng khác)
  if (records.length === 0) {
    try {
      const matchedKeys = await redis.keys(`*session:${session}`);
      for (const k of matchedKeys) {
        const val = await redis.get(k);
        if (val) {
          try {
            const parsed = JSON.parse(val);
            if (parsed) records.push(parsed);
          } catch (_) {}
        }
      }
    } catch (_) {}
  }

  const pickS3Key = (items, getter) => {
    for (const item of items) {
      const key = getter(item);
      if (typeof key === "string" && key.startsWith("bgx/stations/")) return key;
    }
    return null;
  };

  let inPlate = pickS3Key(records, (r) => r.frontImagePath || r.in?.plate);
  let inFace = pickS3Key(records, (r) => r.backImagePath || r.in?.face);
  let outPlate = pickS3Key(records, (r) => r.outFrontImagePath || r.out?.plate);
  let outFace = pickS3Key(records, (r) => r.outBackImagePath || r.out?.face);

  // Nếu thiếu ảnh vào hoặc ảnh ra (ví dụ vào Auto -> ra Scan hoặc Redis hết hạn), đọc gộp cả 2 manifest auto & scan trên S3
  if (!inPlate || !inFace || !outPlate || !outFace) {
    const stationCandidates = Array.from(new Set([safeSegment(history.stationId || "9"), "9"]));
    const sessionSegment = safeSegment(ref);
    for (const stationSegment of stationCandidates) {
      for (const flow of ["auto", "scan"]) {
        try {
          const manifestKey = `bgx/stations/${stationSegment}/${flow}/sessions/${sessionSegment}/manifest.json`;
          const manifestUrl = createPresignedEvidenceUrl(manifestKey);
          const response = await fetch(manifestUrl, { signal: AbortSignal.timeout(10000) });
          if (response.ok) {
            const manifest = JSON.parse(await response.text());
            if (manifest) records.push(manifest);
          }
        } catch (_) { /* Try the remaining flow/station manifests and merge both sides. */ }
      }
    }
    inPlate = inPlate || pickS3Key(records, (r) => r.frontImagePath || r.in?.plate);
    inFace = inFace || pickS3Key(records, (r) => r.backImagePath || r.in?.face);
    outPlate = outPlate || pickS3Key(records, (r) => r.outFrontImagePath || r.out?.plate);
    outFace = outFace || pickS3Key(records, (r) => r.outBackImagePath || r.out?.face);
  }

  if (records.length === 0) return { EM: "Evidence session expired from Redis or not found on S3", EC: 0, DT: null };

  const hasCompletedStatus = records.some((r) =>
    ["COMPLETED", "PROCESSED"].includes(String(r.status || "").toUpperCase())
  ) || Boolean(outPlate || outFace);

  const signed = (key) => (key && key.startsWith("bgx/stations/") ? createPresignedEvidenceUrl(key) : null);
  return {
    EM: "Evidence loaded",
    EC: 1,
    DT: {
      ref,
      status: hasCompletedStatus ? "COMPLETED" : (records[0]?.status || null),
      in: {
        plate: signed(inPlate),
        face: signed(inFace),
      },
      out: {
        plate: signed(outPlate),
        face: signed(outFace),
      },
    },
  };
};

const getParkingEvidence = async ({ ref, userCode }) => {
  if (!ref) return { EM: "Missing evidence reference", EC: -1, DT: null };
  let history = null;
  if (userCode) {
    history = await HistoryInOut.findOne({ userCode, "detailInOut.ref": ref })
      .select("stationId userCode").lean();
  }
  if (!history) {
    history = await HistoryInOut.findOne({ "detailInOut.ref": ref })
      .select("stationId userCode").lean();
  }
  if (!history) {
    return loadParkingEvidenceRecord({ stationId: "9" }, ref);
  }
  return loadParkingEvidenceRecord(history, ref);
};

const getAdminParkingEvidence = async ({ ref }) => {
  if (!ref) return { EM: "Missing evidence reference", EC: -1, DT: null };
  const history = await HistoryInOut.findOne({ "detailInOut.ref": ref })
    .select("stationId userCode").lean();
  return loadParkingEvidenceRecord(history, ref);
};

const getEmployeeParkingEvidence = async ({ ref, employeeCode }) => {
  if (!ref) return { EM: "Missing evidence reference", EC: -1, DT: null };
  let history = null;
  if (employeeCode) {
    try {
      const employee = await db.User.findOne({
        where: { userCode: employeeCode },
        include: { model: db.ParkingLot, as: "ParkingLot" },
      });
      const assignedLot = employee?.ParkingLot;
      if (assignedLot) {
        const stationIds = [assignedLot.parkingLotId, assignedLot.parkingLotName]
          .filter((value) => value != null).map(String);
        history = await HistoryInOut.findOne({
          stationId: { $in: stationIds },
          "detailInOut.ref": ref,
        }).select("stationId userCode").lean();
      }
    } catch (_) { /* Fallback to ref lookup */ }
  }
  if (!history) {
    history = await HistoryInOut.findOne({
      "detailInOut.ref": ref,
    }).select("stationId userCode").lean();
  }
  if (!history) return { EM: "Evidence not found for assigned station", EC: 0, DT: null };
  return loadParkingEvidenceRecord(history, ref);
};

const findActiveParkingByPlate = async (licensePlate) => {
  try {
    if (!licensePlate) return { EM: "Missing license plate", EC: -1, DT: null };
    const targetP = String(licensePlate).replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
    const allActiveDocs = await HistoryInOut.find({
      "detailInOut": {
        $elemMatch: {
          timeOut: null,
          type: "IN"
        }
      }
    }).lean();

    for (const doc of allActiveDocs) {
      const activeDetail = [...doc.detailInOut].reverse().find(
        d => d.type === "IN" && !d.timeOut &&
        (d.vehicle?.plate || "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase() === targetP
      );
      if (activeDetail) {
        let userAcc = null;
        if (doc.userCode && doc.userCode !== "Khách vãng lai" && doc.userCode !== "GUEST_KHACH_VANGLAI") {
          try {
            userAcc = await db.User.findOne({
              where: { userCode: doc.userCode },
              include: [{ model: db.UserAccount, as: "UserAccount" }],
              raw: true,
              nest: true
            });
          } catch (e) {}
        }
        return {
          EM: "Tìm thấy lượt xe trong bãi",
          EC: 1,
          DT: {
            userCode: doc.userCode,
            userInfo: userAcc || { name: "Khách vãng lai", userCode: doc.userCode },
            activeDetail,
            ref: activeDetail.ref,
            timeIn: activeDetail.timeIn,
            plate: activeDetail.vehicle?.plate || licensePlate,
            vehicleType: activeDetail.vehicle?.type || "Xe máy",
            parkingLotName: activeDetail.parkingLotName,
            stationId: doc.stationId || activeDetail.stationary
          }
        };
      }
    }
    return { EM: `Không tìm thấy xe biển số "${licensePlate}" đang gửi trong bãi!`, EC: -1, DT: null };
  } catch (error) {
    console.error("Lỗi tại findActiveParkingByPlate:", error);
    return { EM: error.message, EC: -1, DT: null };
  }
};

module.exports = {
  findActiveParkingByPlate,
  calculateParkingFee,
  getUserInfoFromPlateVehicle,
  getEmployeeInfo,
  getAssignedParkingLotHistory,
  addTicket,
  updateTicketAndUser,
  addTicketMongo,
  updateTicketAndUserMongo,
  getAllTicket,
  getAllTicketInArea,
  getAllTicketOutArea,
  getTicketByLicensePlate,
  getTicketByLicensePlateInArea,
  getTicketByLicensePlateOutArea,
  handleSaveInOutHistory,
  getParkingEvidence,
  getAdminParkingEvidence,
  getEmployeeParkingEvidence,
};
