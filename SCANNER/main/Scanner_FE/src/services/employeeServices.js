import axios from "../customize/axios";

const getDataUser = async (licensePlate, employeeId) => {
  try {
    // console.log("licensePlate được gửi đi:", licensePlate);
    // console.log("employeeId được gửi đi:", employeeId);
    const response = await axios.get("/api/employee/manager/", {
      params: { licensePlate, employeeId },
    });
    return response;
  } catch (error) {
    console.error("Error at getDataUser in employeeServices:", error);
  }
};

const getEmployee = async (employeeCode) => {
  // console.log("employeeCode được gửi đi:", employeeCode);
  try {
    const response = await axios.get("/api/employee/getInforEmployee/", {
      params: { employeeCode },
    });
    return response;
  } catch (error) {
    console.error("Error at getEmployee in employeeServices:", error);
  }
};

const updateTicketAndUserMongo = async (licensePlate, parkingLotId) => { //khách vãng lai đi ra
  try {
    const response = await axios.put(
      "/api/employee/updateTicketAndUserMongo/",
      {
        licensePlate: licensePlate,
        parkingLotId: parkingLotId,
      }
    );
    return response;
  } catch (error) {
    console.error(
      "Error at updateTicketAndUserMongo in employeeServices:",
      error
    );
  }
};

const updateTicketAndUser = async (licensePlate, parkingLotId, price, newRecordHistoryInOut) => {  //khách có tài khoản đi ra
  try {
    const response = await axios.put("/api/employee/updateTicketAndUser/", {
      licensePlate: licensePlate,
      parkingLotId: parkingLotId,
      price: price,
      historyRecord: newRecordHistoryInOut
    });
    return response;
  } catch (error) {
    console.error("Error at updateTicketAndUser in employeeServices:", error);
  }
};

const addTicketMongo = async (licensePlate, parkingLotId) => {
  try {
    // Thông tin gửi đi
    // console.log("licensePlate:", licensePlate);
    // console.log("parkingLotId:", parkingLotId);
    const response = await axios.post("/api/employee/addTicketMongo/", {
      licensePlate: licensePlate,
      parkingLotId: parkingLotId,
    });
    return response;
  } catch (error) {
    console.error("Error at addTicketMongo in employeeServices:", error);
  }
};

const addTicket = async (parkingLotId, vehicleId) => {
  try {
    const response = await axios.post("/api/employee/addTicket/", {
      parkingLotId: parkingLotId,
      vehicleId: vehicleId,
    });
    return response;
  } catch (error) {
    console.error("Error at addTicket in employeeServices:", error);
  }
};

const getAllTicket = async (stationaryId) => {
  try {
    const response = await axios.get("/api/employee/getAllTicket/", {
      params: { stationId: stationaryId },
    });
    return response;
  } catch (error) {
    console.log("Error at getAllTicket in employeeServices: ", error);
  }
};

const getParkingEvidence = async (ref) => {
  try {
    return await axios.get(`/api/employee/parkingEvidence/${encodeURIComponent(ref)}`);
  } catch (error) {
    console.error("Unable to load parking evidence:", error);
    throw error;
  }
};

const findUserByLicensePlate = async (licensePlate) => {
  try {
    const clean = String(licensePlate || "").trim().replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
    if (!clean) return null;
    return await axios.post("/api/user/findByLicensePlate", { licensePlate: clean });
  } catch (error) {
    return null;
  }
};
export const haandleGetParkingLotInfo = (id) => {
  try {
    return axios.get(`/api/parking-lot/${id}`, {
      headers: { Accept: 'application/json, text/plain, */*' }
    });
  } catch (error) {
    console.log("Error at haandleGetParkingLotInfo: ", error);
  }
};
const getAllTicketInArea = (userCode) => {
  try {
    const response = axios.get("/api/employee/getAllTicketInArea/", {
      params: { userCode },
    });
    return response;
  } catch (error) {
    console.log("Error at getAllTicketInArea in employeeServices: ", error);
  }
};
const getAllTicketOutArea = (userCode) => {
  try {
    const response = axios.get("/api/employee/getAllTicketOutArea/", {
      params: { userCode },
    });
    return response;
  } catch (error) {
    console.log("Error at getAllTicketOutArea in employeeServices: ", error);
  }
};

const getTicketByLicensePlate = (userCode, licensePlate) => {
  try {
    const response = axios.get("/api/employee/getTicketByLicensePlate/", {
      params: { userCode, licensePlate },
    });
    return response;
  } catch (error) {
    console.log("Error at getTicketByLicensePlate in employeeServices: ", error);
  }
};

const getTicketByLicensePlateInArea = (userCode, licensePlate) => {
  try {
    const response = axios.get("/api/employee/getTicketByLicensePlateInArea/", {
      params: { userCode, licensePlate },
    });
    return response;
  } catch (error) {
    console.log("Error at getTicketByLicensePlateInArea in employeeServices: ", error);
  }
}

const getTicketByLicensePlateOutArea = (userCode, licensePlate) => {
  try {
    const response = axios.get("/api/employee/getTicketByLicensePlateOutArea/", {
      params: { userCode, licensePlate },
    });
    return response;
  } catch (error) {
    console.log("Error at getTicketByLicensePlateOutArea in employeeServices: ", error);
  }
}

const handleSaveInOutHistory = (data) => {
  try {
    return axios.post("/api/employee/handleSaveInOutHistory/", data);
  } catch (error) {
    console.error("Error at handleSaveInOutHistory in employeeServices:", error);
  }
};

export {
  getEmployee,
  updateTicketAndUserMongo,
  getDataUser,
  updateTicketAndUser,
  addTicketMongo,
  addTicket,
  getAllTicket,
  getParkingEvidence,
  findUserByLicensePlate,
  getAllTicketInArea,
  getAllTicketOutArea,
  getTicketByLicensePlate,
  getTicketByLicensePlateInArea,
  getTicketByLicensePlateOutArea,
  handleSaveInOutHistory
};
