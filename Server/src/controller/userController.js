import userServices from "../services/userServices";
import faceServices from "../services/faceServices";

const getUserInfomation = async (req, res) => {
  console.log('Run');

  try {
    console.log('req.body: ', req.body);  // Đổi từ req.params sang req.body

    let response = await userServices.getUserDetail(req.body.userCode);  // Đổi từ req.params.userCode sang req.body.userCode
    return res.status(200).json({
      EC: 1,
      EM: "Get user information successfully",
      DT: response,
    });
  } catch (error) {
    console.log("Error at getUserInfomation in userController: ", error);
    return res.status(500).json({
      EM: "Error at getUserInfomation in userController",
      EC: -1,
      DT: [],
    });
  }
};

const updateUserInfo = async (req, res) => {
  try {
    let data = {
      email: req.body.userData.email,
      phoneNumber: req.body.userData.phoneNumber,
      password: req.body.userData.password,
    };
    // console.log('req from client: ', req.body);
    // console.log('req.userCode: ', req.body.userData.userCode, '.data: ', data);
    let response = await userServices.updateUserInfo(
      req.body.userData.userCode,
      data
    );
    if (response && +response.EC === 1) {
      return res.status(200).json({
        EM: response.EM,
        EC: response.EC,
        DT: response.DT,
      });
    } else {
      return res.status(500).json({
        EM: response.EM,
        EC: response.EC,
        DT: response.DT,
      });
    }
  } catch (error) {
    console.log("Error at updateUserInfo in userController: ", error);
    return res.status(500).json({
      EM: "Error at updateUserInfo in userController",
      EC: -1,
      DT: [],
    });
  }
};

const updatePasswordUser = async (req, res) => {
  try {
    let response = await userServices.updatePasswordUser(req.body);
    if (response && +response.EM === 1) {
      return res.status(200).json({
        EM: response.EM,
        EC: response.EC,
        DT: response.DT,
      });
    } else {
      return res.status(200).json({
        EM: response.EM,
        EC: response.EC,
        DT: response.DT,
      });
    }
  } catch (error) {
    console.log("Error at updatePasswordUser: ", error);
    return res.status(500).json({
      EM: "Error at updatePasswordUser: ",
      EC: -1,
      DT: [],
    });
  }
};

const getUserEwalletInfo = async (req, res) => {
  try {
  } catch (error) {
    console.log("Error at");
  }
};

const findTicketInPeriodOfTime = async (req, res) => {
  try {
    //console.log('req.body in user/findTicketInPeriodOfTime: ', req.body);
    let response = await userServices.findTicketInPeriodOfTime(req.body);
    if (response && +response.EC === 1) {
      return res.status(200).json({
        EM: response.EM,
        EC: response.EC,
        DT: response.DT,
      });
    } else {
      return res.status(200).json({
        EM: response.EM,
        EC: response.EC,
        DT: response.DT,
      });
    }
  } catch (error) {
    console.log("Error at findTicketInPeriodOfTime in userController: ", error);
    return res.status(500).json({
      EM: "Error at findTicketInPeriodOfTime",
      EC: -1,
      DT: [],
    });
  }
};

const getListParkingLots = async (req, res) => {
  try {
    let response = await userServices.getListParkingLots();
    if (response && +response.EC === 1) {
      return res.status(200).json({
        EM: "",
        EC: response.EC,
        DT: response.DT,
      });
    } else {
      return res.status(500).json({
        EM: "",
        EC: response.EC,
        DT: response.DT,
      });
    }
  } catch (error) {
    console.log("error at getListParkingLots at adminController: ", error);
    return res.status(500).json({
      EM: "Error at getListParkingLots",
      EC: -1,
      DT: [],
    });
  }
};

const getAllTicketUser = async (req, res) => {
  try {
    console.log("req.body: ", req.query);
    let response = await userServices.getAllTicketUser(req.query);
    if (response && +response.EC === 1) {
      return res.status(200).json({
        EM: response.EM,
        EC: response.EC,
        DT: response.DT,
      });
    } else {
      return res.status(200).json({
        EM: response.EM,
        EC: response.EC,
        DT: response.DT,
      });
    }
  } catch (error) {
    console.log("Error at getAllTicketUser at userController: ", error);
    return res.status(500).json({
      EM: "Error at getAllTicketUser",
      EC: -1,
      DT: [],
    });
  }
};

const getParkingEvidence = async (req, res) => {
  try {
    const userCode = req.user?.userCode || req.user?.sub;
    const response = await require("../services/employeeService").getParkingEvidence({
      ref: req.params.ref,
      userCode,
    });
    return res.status(response.EC === 1 ? 200 : 404).json(response);
  } catch (error) {
    console.error("Unable to load parking evidence:", error.message);
    return res.status(500).json({ EM: "Unable to load evidence", EC: -1, DT: null });
  }
};

const getAdminParkingEvidence = async (req, res) => {
  try {
    const isAdmin = req.user?.role === "Admin" || String(req.user?.groupId) === "1";
    if (!isAdmin) return res.status(403).json({ EM: "Admin access required", EC: -2, DT: null });
    const response = await require("../services/employeeService").getAdminParkingEvidence({ ref: req.params.ref });
    return res.status(response.EC === 1 ? 200 : 404).json(response);
  } catch (error) {
    console.error("Unable to load admin parking evidence:", error.message);
    return res.status(500).json({ EM: "Unable to load evidence", EC: -1, DT: null });
  }
};

// Update số tiền cho user
const updateEwalletUser = async (req, res) => {
  try {
    console.log("req.body in updateEwalletUser: ", req.body);
    let response = await userServices.updateEwalletUser(req.body);

    if (response && +response.EC === 1) {
      return res.status(200).json({
        EM: response.EM,
        EC: response.EC,
        DT: [],
      });
    } else {
      return res.status(200).json({
        EM: response.EM,
        EC: response.EC,
        DT: [],
      });
    }
  } catch (error) {
    console.log("Error at updateEwalletUser in userController: ", error);
    return res.status(500).json({
      EM: "Error at updateEwalletUser",
      EC: -1,
      DT: [],
    });
  }
};

// Chuyển tiền từ ví điện tử của user sang ví điện tử của user khác
const transferEwalletUser = async (req, res) => {
  try {
    // console.log("req.body in transferEwalletUser: ", req.body);
    let response = await userServices.transferEwallet(req.body.data);

    if (response && +response.EC === 1) {
      return res.status(200).json({
        EM: response.EM,
        EC: response.EC,
        DT: [],
      });
    } else {
      return res.status(200).json({
        EM: response.EM,
        EC: response.EC,
        DT: [],
      });
    }
  } catch (error) {
    console.log("Error at transferEwalletUser in userController: ", error);
    return res.status(500).json({
      EM: "Error at transferEwalletUser",
      EC: -1,
      DT: [],
    });
  }
};

// Kiểm tra tài khoản có tồn tại hay không
const checkAccountExist = async (req, res) => {
  try {
    let response = await userServices.checkAccountExist(req.body);
    // console.log("response: ", response);
    return res.status(200).json(response);
  } catch (error) {
    console.log("Error at checkAccountExist in userController: ", error);
    return res.status(500).json({
      EM: "Lỗi kiểm tra tài khoản",
      EC: -1,
      DT: false,
    });
  }
};

// Check đúng mật khẩu hay không
const checkPassword = async (req, res) => {
  try {
    const data = req.body.password; // Lấy đúng object chứa userCode và password
    let response = await userServices.checkPassword(data);
    return res.status(200).json(response);
  } catch (error) {
    console.log("Error at checkPassword in userController: ", error);
    return res.status(500).json({
      EM: "Lỗi kiểm tra tài khoản",
      EC: -1,
      DT: false,
    });
  }
};

// Hàm trừ 4000 tiền trong tài khoản
const deductEwallet = async (req, res) => {
  try {
    let response = await userServices.deductAmount(req.body);
    if (response && +response.EC === 1) {
      return res.status(200).json({
        EM: response.EM,
        EC: response.EC,
        DT: [],
      });
    } else {
      return res.status(203).json({
        EM: response.EM,
        EC: response.EC,
        DT: [],
      });
    }
  } catch (error) {
    console.log("Error at deductEwallet in userController: ", error);
    return res.status(500).json({
      EM: "Error at deductEwallet",
      EC: -1,
      DT: [],
    });
  }
};

// face
const registerFace = async (req, res) => {
  try {
    console.log('Face register request:', req.body);
    let response = await faceServices.registerFace(req.body);
    return res.status(200).json({
      EC: response.EC,
      EM: response.EM,
      DT: response.DT,
    });
  } catch (error) {
    console.log("Error at registerFace in faceController: ", error);
    return res.status(500).json({
      EM: "Error at registerFace in faceController",
      EC: -1,
      DT: null,
    });
  }
};

const recognizeFace = async (req, res) => {
  try {
    console.log('Face recognize request received');
    let response = await faceServices.recognizeFace(req.body);
    return res.status(200).json({
      EC: response.EC,
      EM: response.EM,
      DT: response.DT,
    });
  } catch (error) {
    console.log("Error at recognizeFace in faceController: ", error);
    return res.status(500).json({
      EM: "Error at recognizeFace in faceController",
      EC: -1,
      DT: null,
    });
  }
};

const clearFaceDatabase = async (req, res) => {
  try {
    let response = await faceServices.clearFaceDatabase();
    return res.status(200).json({
      EC: response.EC,
      EM: response.EM,
      DT: response.DT,
    });
  } catch (error) {
    console.log("Error at clearFaceDatabase in faceController: ", error);
    return res.status(500).json({
      EM: "Error at clearFaceDatabase in faceController",
      EC: -1,
      DT: null,
    });
  }
};

const listFaceUsers = async (req, res) => {
  try {
    let response = await faceServices.listFaceUsers();
    return res.status(200).json({
      EC: response.EC,
      EM: response.EM,
      DT: response.DT,
    });
  } catch (error) {
    console.log("Error at listFaceUsers in faceController: ", error);
    return res.status(500).json({
      EM: "Error at listFaceUsers in faceController",
      EC: -1,
      DT: null,
    });
  }
};

const toggleEwalletSelf = async (req, res) => {
  try {
    let response = await userServices.toggleEwalletSelf(req.body);
    return res.status(200).json(response);
  } catch (error) {
    console.log("Error at toggleEwalletSelf in userController: ", error);
    return res.status(500).json({
      EM: "Lỗi server khi thay đổi trạng thái ví",
      EC: -1,
      DT: null,
    });
  }
};

const getTransactionHistory = async (req, res) => {
  try {
    const { ewalletId } = req.params;
    let response = await userServices.getTransactionHistory(ewalletId);
    return res.status(200).json(response);
  } catch (error) {
    console.log("Error at getTransactionHistory in userController: ", error);
    return res.status(500).json({
      EM: "Error at getTransactionHistory",
      EC: -1,
      DT: [],
    });
  }
};

const registerUserPackage = async (req, res) => {
  try {
    let response = await userServices.registerUserPackage(req.body);
    return res.status(200).json(response);
  } catch (error) {
    console.log("Error at registerUserPackage in userController: ", error);
    return res.status(500).json({ EM: error.message, EC: -1, DT: null });
  }
};

const cancelUserPackage = async (req, res) => {
  try {
    let response = await userServices.cancelUserPackage(req.body);
    return res.status(200).json(response);
  } catch (error) {
    console.log("Error at cancelUserPackage in userController: ", error);
    return res.status(500).json({ EM: error.message, EC: -1, DT: null });
  }
};

const extendUserPackage = async (req, res) => {
  try {
    let response = await userServices.extendUserPackage(req.body);
    return res.status(200).json(response);
  } catch (error) {
    console.log("Error at extendUserPackage in userController: ", error);
    return res.status(500).json({ EM: error.message, EC: -1, DT: null });
  }
};

module.exports = {
  getUserInfomation,
  updateUserInfo,
  getUserEwalletInfo,
  updatePasswordUser,
  findTicketInPeriodOfTime,
  getListParkingLots,
  getAllTicketUser,
  getParkingEvidence,
  getAdminParkingEvidence,
  updateEwalletUser,
  transferEwalletUser,
  checkAccountExist,
  checkPassword,
  deductEwallet,
  registerFace,
  recognizeFace,
  clearFaceDatabase,
  listFaceUsers,
  toggleEwalletSelf,
  getTransactionHistory,
  registerUserPackage,
  cancelUserPackage,
  extendUserPackage,
};
