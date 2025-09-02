import express from "express";
import adminController from "../controller/adminController";
import userController from "../controller/userController";
import groupController from "../controller/groupController";
import roleController from "../controller/roleController";
import apiController from "../controller/apiController";
import {
  checkTokenUserJWT,
  checkUserPermission,
} from "../middleware/jwtConfig";
import { upload, dynamicUpload } from "../config/multerConfig";
import employeeController from "../controller/employeeController";

const router = express.Router();

const initApiRoutes = (app) => {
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

  //userController
  router.post("/user/infomation", userController.getUserInfomation);  // Bỏ /:userCode parameter
  router.put("/user/updateInfo", userController.updateUserInfo);
  router.put("/user/updatePassword", userController.updatePasswordUser);
  router.get("/user/ewalletInfo", userController.getUserEwalletInfo);
  router.post(
    "/user/findTicketInPeriodOfTime",
    userController.findTicketInPeriodOfTime
  );
  router.get("/user/getAllParkingLots", userController.getListParkingLots);
  router.get("/user/getAllTicketUser/", userController.getAllTicketUser);
  router.put("/user/updateUserBalance", userController.updateEwalletUser);
  router.post("/user/transferEwalletUser", userController.transferEwalletUser);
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

  // Lấy danh sách tất cả vé của khách hàng
  router.get("/employee/getAllTicket", employeeController.handleGetAllTicket);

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

  return app.use("/api/", router);
};

export default initApiRoutes;

