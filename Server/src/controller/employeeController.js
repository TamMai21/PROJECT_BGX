import employeeService from "../services/employeeService";


const handleGetInforManageVehicle = async (req, res) => {
  try {
    let data = await employeeService.getUserInfoFromPlateVehicle(req.query);

    return res.status(200).json({
      EM: data.EM,
      EC: data.EC,
      DT: data.DT,
    });
  } catch (error) {
    console.log(
      "Error at handleGetInforManageVehicle in employeeControllers ",
      error
    );
    return res.status(500).json({
      EM: "Error at server",
      EC: -1,
      DT: "",
    });
  }
};

const handleGetInforEmployee = async (req, res) => {
  try {
    // console.log("req", req.query);
    let data = await employeeService.getEmployeeInfo(req.query);
    return res.status(200).json({
      EM: data.EM,
      EC: data.EC,
      DT: data.DT,
    });
  } catch (error) {
    console.log(
      "Error at handleGetInforEmployee in employeeControllers ",
      error
    );
    return res.status(500).json({
      EM: "Error at server",
      EC: -1,
      DT: "",
    });
  }
};

const handleGetAssignedParkingLotHistory = async (req, res) => {
  try {
    const data = await employeeService.getAssignedParkingLotHistory(req.query);
    return res.status(data.EC === -2 ? 403 : 200).json(data);
  } catch (error) {
    console.log('Error at handleGetAssignedParkingLotHistory:', error);
    return res.status(500).json({ EM: 'Error at server', EC: -1, DT: [] });
  }
};

// Cập nhật phần này
const handleAddTicket = async (req, res) => {
  try {
    let data = await employeeService.addTicket(req.body);
    return res.status(200).json({
      EM: data.EM,
      EC: data.EC,
      DT: data.DT,
    });
  } catch (error) {
    console.log("Error at handleAddTicket in employeeControllers ", error);
    return res.status(500).json({
      EM: "Error at server",
      EC: -1,
      DT: "",
    });
  }
};
const handleAddTicketMongo = async (req, res) => {
  try {
    console.log("req handleAddTicketMongo", req.body);
    let data = await employeeService.addTicketMongo(req.body);
    return res.status(200).json({
      EM: data.EM,
      EC: data.EC,
      DT: data.DT,
    });
  } catch (error) {
    console.log("Error at handleAddTicketMongo in employeeControllers ", error);
    return res.status(500).json({
      EM: "Error at server",
      EC: -1,
      DT: "",
    });
  }
};

const handleUpdateTicketAndUser = async (req, res) => {
  try {
    let data = await employeeService.updateTicketAndUser(req.body);
    return res.status(200).json({
      EM: data.EM,
      EC: data.EC,
      DT: data.DT,
    });
  } catch (error) {
    console.log(
      "Error at handleUpdateTicketAndUser in employeeControllers ",
      error
    );
    return res.status(500).json({
      EM: "Error at server",
      EC: -1,
      DT: "",
    });
  }
};

const handleUpdateTicketAndUserMongo = async (req, res) => {
  try {
    let data = await employeeService.updateTicketAndUserMongo(req.body);
    return res.status(200).json({
      EM: data.EM,
      EC: data.EC,
      DT: data.DT,
    });
  } catch (error) {
    console.log(
      "Error at handleUpdateTicketAndUserMongo in employeeControllers ",
      error
    );
    return res.status(500).json({
      EM: "Error at server",
      EC: -1,
      DT: "",
    });
  }
};

const handleGetAllTicket = async (req, res) => {
  try {
    const stationId = req.query.stationId;
    let data = await employeeService.getAllTicket(stationId);
    return res.status(200).json({
      EM: data.EM,
      EC: data.EC,
      DT: data.DT,
    });
  } catch (error) {
    console.log("Error at handleGetAllTicket in employeeControllers ", error);
    return res.status(500).json({
      EM: "Error at server",
      EC: -1,
      DT: "",
    });
  }
};
const handleGetAllTicketInArea = async (req, res) => {
  try {
    console.log("req handleGetAllTicket", req.query);
    let data = await employeeService.getAllTicketInArea(req.query);
    return res.status(200).json({
      EM: data.EM,
      EC: data.EC,
      DT: data.DT,
    });
  } catch (error) {
    console.log("Error at handleGetAllTicket in employeeControllers ", error);
    return res.status(500).json({
      EM: "Error at server",
      EC: -1,
      DT: "",
    });
  }
};
const handleGetAllTicketOutArea = async (req, res) => {
  try {
    console.log("req handleGetAllTicket", req.query);
    let data = await employeeService.getAllTicketOutArea(req.query);
    return res.status(200).json({
      EM: data.EM,
      EC: data.EC,
      DT: data.DT,
    });
  } catch (error) {
    console.log("Error at handleGetAllTicket in employeeControllers ", error);
    return res.status(500).json({
      EM: "Error at server",
      EC: -1,
      DT: "",
    });
  }
};

const handleGetTicketByLicensePlate = async (req, res) => {
  try {
    console.log("req handleGetAllTicket", req.query);
    let data = await employeeService.getTicketByLicensePlate(req.query);
    return res.status(200).json({
      EM: data.EM,
      EC: data.EC,
      DT: data.DT,
    });
  } catch (error) {
    console.log("Error at handleGetAllTicket in employeeControllers ", error);
    return res.status(500).json({
      EM: "Error at server",
      EC: -1,
      DT: "",
    });
  }
};

const handleGetTicketByLicensePlateInArea = async (req, res) => {
  try {
    console.log("req handleGetAllTicket", req.query);
    let data = await employeeService.getTicketByLicensePlateInArea(req.query);
    return res.status(200).json({
      EM: data.EM,
      EC: data.EC,
      DT: data.DT,
    });
  } catch (error) {
    console.log("Error at handleGetAllTicket in employeeControllers ", error);
    return res.status(500).json({
      EM: "Error at server",
      EC: -1,
      DT: "",
    });
  }
};

const handleGetTicketByLicensePlateOutArea = async (req, res) => {
  try {
    console.log("req handleGetAllTicket", req.query);
    let data = await employeeService.getTicketByLicensePlateOutArea(req.query);
    return res.status(200).json({
      EM: data.EM,
      EC: data.EC,
      DT: data.DT,
    });
  } catch (error) {
    console.log("Error at handleGetAllTicket in employeeControllers ", error);
    return res.status(500).json({
      EM: "Error at server",
      EC: -1,
      DT: "",
    });
  }
};

const handleSaveInOutHistory = async (req, res) => {
  try {
    let data = await employeeService.handleSaveInOutHistory(req.body);
    return res.status(200).json({
      EM: data.EM,
      EC: data.EC,
      DT: data.DT,
    });
  } catch (error) {
    console.log("Error at handleSaveInOutHistory in employeeControllers ", error);
    return res.status(500).json({
      EM: "Error at server",
      EC: -1,
      DT: "",
    });
  }
};

const handleGetParkingEvidence = async (req, res) => {
  try {
    const response = await employeeService.getEmployeeParkingEvidence({
      ref: req.params.ref,
      employeeCode: req.user?.userCode || req.user?.sub,
    });
    return res.status(response.EC === 1 ? 200 : response.EC === -2 ? 403 : 404).json(response);
  } catch (error) {
    console.error("Unable to load station parking evidence:", error.message);
    return res.status(500).json({ EM: "Unable to load evidence", EC: -1, DT: null });
  }
};

const handleFindActiveParkingByPlate = async (req, res) => {
  try {
    const licensePlate = req.body?.licensePlate || req.query?.licensePlate;
    const result = await employeeService.findActiveParkingByPlate(licensePlate);
    return res.status(200).json(result);
  } catch (error) {
    console.error("Lỗi handleFindActiveParkingByPlate:", error);
    return res.status(500).json({ EM: "Server error", EC: -1, DT: null });
  }
};

module.exports = {
  handleFindActiveParkingByPlate,
  handleGetInforManageVehicle,
  handleGetInforEmployee,
  handleGetAssignedParkingLotHistory,
  handleAddTicket,
  handleUpdateTicketAndUser,
  handleAddTicketMongo,
  handleUpdateTicketAndUserMongo,
  handleGetAllTicket,
  handleGetAllTicketInArea,
  handleGetAllTicketOutArea,
  handleGetTicketByLicensePlate,
  handleGetTicketByLicensePlateInArea,
  handleGetTicketByLicensePlateOutArea,
  handleSaveInOutHistory,
  handleGetParkingEvidence
};
