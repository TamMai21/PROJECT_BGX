import express from "express";
import adminController from "../controller/adminController";
import userController from "../controller/userController";
import groupController from "../controller/groupController";
import roleController from "../controller/roleController";
import accessPolicyController from "../controller/accessPolicyController";
import apiController from "../controller/apiController";
import vehicleController from "../controller/vehicleController";
import vehicleServices from "../services/vehicleService";
import parkingLotController from "../controller/parkingController";
import {
  checkTokenUserJWT,
  checkUserPermission,
} from "../middleware/jwtConfig";
import { upload, dynamicUpload } from "../config/multerConfig";
import employeeController from "../controller/employeeController";
import chatController from "../controller/chatController";
import scannerInternalController from "../controller/scannerInternalController";
const scannerServiceAuth = require("../middleware/scannerServiceAuth");
const { chatRateLimit, supportRateLimit } = require("../middleware/rateLimit");

const router = express.Router();

const initApiRoutes = (app) => {
  // Scanner-to-server service endpoints authenticate with a dedicated shared key,
  // so they intentionally do not use browser JWT or MongoDB role permissions.
  router.post("/internal/scanner/parking-sessions/lookup", scannerServiceAuth, scannerInternalController.lookupParkingSession);
  router.put("/internal/scanner/parking-sessions", scannerServiceAuth, scannerInternalController.upsertParkingSession);

  router.all("*", checkTokenUserJWT, checkUserPermission);

  //apiController
  router.post("/login", apiController.handleLogin);
  router.post("/emp/login", apiController.handleLogin);
  router.post("/stationary/login", apiController.handleLoginAtStationary);
  router.post("/logout", apiController.handleLogout);
  router.post("/admin/login", apiController.handleAdminLogin);
  router.post("/admin/logout", apiController.handleAdminLogout);
  router.get("/account", apiController.getUserAccount);
  router.post("/forgotPassword", apiController.forgotPassword);
  router.post("/verifyEmail", apiController.verifyEmail);
  router.post("/submitVerifyCode", apiController.submitVerifyCode);

  // AI assistant & Support Tickets
  router.post("/user/chat", chatRateLimit, chatController.chat);
  router.post("/user/support-tickets", supportRateLimit, chatController.createSupportTicket);
  router.get("/user/support-tickets", chatController.listSupportTickets);
  router.put("/user/support-tickets/cancel", chatController.cancelSupportTicket);
  router.get("/admin/support-tickets", chatController.listAllSupportTickets);
  router.put("/admin/support-tickets/status", chatController.updateSupportTicketStatus);

  //userController
  router.post("/user/infomation", userController.getUserInfomation);  // Bỏ /:userCode parameter
  router.put("/user/updateInfo", userController.updateUserInfo);
  router.put("/user/updatePassword", userController.updatePasswordUser);
  router.get("/user/ewalletInfo", userController.getUserEwalletInfo);
  router.post(
    "/user/findTicketInPeriodOfTime",
    userController.findTicketInPeriodOfTime
  );
  //dang ky khuon mat
  // router.post("/face/register", userController.registerFace);
  // router.post("/face/recognize", userController.recognizeFace);
  // router.delete("/face/clear-database", userController.clearFaceDatabase);
  // router.get("/face/list-users", userController.listFaceUsers);
  // dang ky phuong tien
  // Route đăng ký phương tiện
  router.post("/register-vehicle",
    upload.fields([
      { name: 'front_image', maxCount: 1 },
      { name: 'back_image', maxCount: 1 },
      { name: 'plate_image', maxCount: 1 }
    ]),
    vehicleController.registerVehicle
  );
  // Route nhận diện biển số từ ảnh upload
  router.post("/recognize", vehicleServices.upload.single('image'), vehicleController.recognizePlate);
  // Route nhận diện trực tiếp (cho camera live)
  router.post("/live-recognition", vehicleServices.upload.single('frame'), vehicleController.liveRecognition);
  // Route lấy danh sách phương tiện của user (theo JWT token)
  router.get("/user-vehicles", vehicleController.getUserVehicles);
  // [SCANNER] Route lấy danh sách phương tiện theo userCode (không cần JWT của user đó)
  router.get("/user/vehicles-by-usercode", vehicleController.getVehiclesByUserCode);
  router.post("/user/findByLicensePlate", vehicleController.findUserByLicensePlate);
  // Route xóa phương tiện
  router.delete("/delete", vehicleController.deleteVehicle);
  // Route cập nhật phương tiện
  router.put("/update-vehicle", vehicleController.updateVehicle);
  router.get("/user/getAllParkingLots", userController.getListParkingLots);
  router.get("/user/getAllTicketUser/", userController.getAllTicketUser);
  router.get("/user/parkingEvidence/:ref", userController.getParkingEvidence);
  router.get("/admin/parkingEvidence/:ref", userController.getAdminParkingEvidence);
  router.put("/user/updateUserBalance", userController.updateEwalletUser); // cập nhật số dư ví
  router.put("/user/toggleEwalletSelf", userController.toggleEwalletSelf);
  router.post("/user/transferEwalletUser", userController.transferEwalletUser);
  router.get("/user/transaction-history/:ewalletId", userController.getTransactionHistory);
  //   Check tài khoản có tồn tại hay không
  router.post("/user/checkAccountExist", userController.checkAccountExist);
  //   Check đúng mật khẩu hay không
  router.post("/user/checkPassword", userController.checkPassword);
  //   Trừ tiền trong tài khoản thanh toán phí gửi xe
  router.post("/user/deductEwallet", userController.deductEwallet);

  //employeeController
  router.get(
    "/employee/manager/",
    employeeController.handleGetInforManageVehicle
  );
  router.get(
    "/employee/getInforEmployee/",
    employeeController.handleGetInforEmployee
  );
  router.get(
    "/employee/parking-lot-history/",
    employeeController.handleGetAssignedParkingLotHistory
  );
  router.post("/employee/addTicket/", employeeController.handleAddTicket);
  router.put(
    "/employee/updateTicketAndUser/",
    employeeController.handleUpdateTicketAndUser
  );
  router.post(
    "/employee/addTicketMongo/",
    employeeController.handleAddTicketMongo
  );
  router.put(
    "/employee/updateTicketAndUserMongo/",
    employeeController.handleUpdateTicketAndUserMongo
  );
  router.post(
    "/employee/handleSaveInOutHistory/",
    employeeController.handleSaveInOutHistory
  );
  router.post(
    "/employee/findActiveParkingByPlate",
    employeeController.handleFindActiveParkingByPlate
  );
  router.get(
    "/employee/findActiveParkingByPlate",
    employeeController.handleFindActiveParkingByPlate
  );

  // Lấy danh sách tất cả vé của khách hàng
  router.get("/employee/getAllTicket", employeeController.handleGetAllTicket);
  router.get("/employee/parkingEvidence/:ref", employeeController.handleGetParkingEvidence);

  router.get(
    "/employee/getAllTicketInArea/",
    employeeController.handleGetAllTicketInArea
  );
  router.get(
    "/employee/getAllTicketOutArea/",
    employeeController.handleGetAllTicketOutArea
  );
  router.get(
    "/employee/getTicketByLicensePlate/",
    employeeController.handleGetTicketByLicensePlate
  );
  router.get(
    "/employee/getTicketByLicensePlateInArea/",
    employeeController.handleGetTicketByLicensePlateInArea
  );
  router.get(
    "/employee/getTicketByLicensePlateOutArea/",
    employeeController.handleGetTicketByLicensePlateOutArea
  );
  router.get("/parking-lot/:id", parkingLotController.handleGetParkingLotById);
  router.post("/parking-lot/change-slot", parkingLotController.handleChangeSlot);

  //adminCOntroller
  router.get("/admin/infomation", adminController.getAdminInfo);
  router.get("/admin/listUser", adminController.getListUser);
  router.get("/admin/listEmployee", adminController.getListEmployee);
  router.get(
    "/admin/user/infomation/:userCode",
    adminController.getUserByUserCode
  );
  router.get("/admin/user/find/", adminController.findUserByUserCode);
  router.get("/admin/user/getAvatar/:fileName", adminController.getFaceImage);
  router.get("/admin/listparkinglot/read", adminController.getListParkingLots);
  router.post("/admin/parkinglot/create", adminController.createParkingLot);
  router.put("/admin/parkinglot/update", adminController.updateParkingLot);
  router.delete("/admin/parkinglot/delete/:id", adminController.deleteParkingLot);
  router.get("/admin/parkinglot/vehicles/:code", adminController.getParkingLotVehicles);
  router.get("/admin/in-out-history", adminController.getAdminInOutHistory);
  router.get("/admin/revenueStats", adminController.getRevenueStats);
  router.get("/admin/ewallets", adminController.getListEWallets);
  router.post("/admin/ewallet/recharge", adminController.adminRechargeEWallet);
  router.put("/admin/ewallet/status", adminController.updateEWalletStatus);
  router.get("/admin/registered-vehicles", adminController.getListRegisteredVehicles);
  router.post("/admin/vehicle/create", adminController.createRegisteredVehicle);
  router.put("/admin/vehicle/status", adminController.updateVehicleStatus);
  router.put("/admin/vehicle/update", adminController.updateRegisteredVehicle);
  router.post("/user/package/register", userController.registerUserPackage);
  router.post("/user/package/cancel", userController.cancelUserPackage);
  router.post("/admin/package/cancel", userController.cancelUserPackage);
  router.post("/admin/package/extend", userController.extendUserPackage);
  router.post("/admin/package/assign", userController.registerUserPackage);
  router.put("/admin/updateAdminInfo", adminController.updateAdminInfo);
  router.put("/admin/updateUserInfo", adminController.updateUserInfo);
  router.post(
    "/admin/addAUser",
    dynamicUpload.single("faceImage"),
    adminController.adminAddUser
  );
  router.post("/admin/addEmployee", adminController.adminAddEmployee);
  router.post(
    "/admin/addListUsers",
    upload.single("file"),
    adminController.adminAddListUsers
  );
  router.post(
    "/admin/addListEmployees",
    upload.single("file"),
    adminController.adminAddListEmployees
  );

  router.delete("/admin/delete/user/", adminController.deleteUser);
  router.post("/admin/delete/list-user", adminController.deleteListUsers);

  // Access Policies & Roles Management
  router.get("/admin/access-policies", accessPolicyController.getAllPolicies);
  router.get("/admin/access-policies/endpoints", accessPolicyController.getAvailableEndpoints);
  router.post("/admin/access-policies/create", accessPolicyController.createPolicy);
  router.put("/admin/access-policies/update", accessPolicyController.updatePolicy);
  router.post("/admin/access-policies/add-permission", accessPolicyController.addPermissionToRole);
  router.post("/admin/access-policies/remove-permission", accessPolicyController.removePermissionFromRole);
  router.delete("/admin/access-policies/role/:id", accessPolicyController.deletePolicy);

  return app.use("/api/", router);
};

export default initApiRoutes;

