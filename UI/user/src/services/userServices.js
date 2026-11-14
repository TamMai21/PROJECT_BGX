// import axios from "axios"
import axios from "../customize/axios"

const loginUser = (valueLogin, password, typeLogin) => {
    try {
        return axios.post("/api/login", { valueLogin, password, typeLogin })
    } catch (error) {
        console.log('Error at loginUser in userServices: ', error)
    }
}

const loginEmployee = (valueLogin, password, typeLogin) => {
    try {
        return axios.post("/api/emp/login", { valueLogin, password, typeLogin })
    } catch (error) {
        console.log('Error at loginUser in userServices: ', error)
    }
}

const getDataUser = (userCode) => {
    try {
        return axios.post("/api/user/infomation", { userCode })
    } catch (error) {
        console.log('Error at getDataUser in userServices: ', error)
    }
}

const updateCurrentUser = (userData) => {
    try {
        return axios.put('/api/user/updateInfo', { userData })
    } catch (error) {
        console.log('Error at updateCurrentUser in userServices: ', error)
    }
}

const updatePasswordUser = (data) => {
    try {
        return axios.put('/api/user/updatePassword', { data })
    } catch (error) {
        console.log('Error at updatePasswordUser: ', error);
    }
}

const logoutUser = () => {
    try {
        return axios.post('/api/logout')
    } catch (error) {
        console.log('Error at logoutUser in userServices: ', error);
    }
}

const getUserAccount = () => {
    try {
        return axios.get(`/api/account`)
    } catch (error) {
        console.log('Error at getUserAccount in userService: ', error)
    }
}

const findTicketInPeriodOfTime = (data) => {
    try {
        return axios.post(`/api/user/findTicketInPeriodOfTime`, { data })
    } catch (error) {
        console.log('Error at findTicketInPeriodOfTime: ', error);
    }
}

const getAllParkingLots = () => {
    try {
        return axios.get('/api/user/getAllParkingLots')
    } catch (error) {
        console.log('Error at getAllParkingLots at userServices: ', error);
    }
}

const getAllTicketUser = (data) => {
    try {
        // console.log('data in axios srvec: ', data);
        let userCode = data.userData.userData.userCode
        let userId = data.userData.userData.userId
        return axios.get('/api/user/getAllTicketUser/', {
            params: { userCode, userId },
        });
    } catch (error) {
        console.log('Error at getAllTicketUser at userServices: ', error);
    }
}

const getParkingEvidence = (ref) =>
    axios.get(`/api/user/parkingEvidence/${encodeURIComponent(ref)}`);

const updateUserBalance = (userEwalletId, amount) => {
    try {
        console.log('data EwalletId: ', userEwalletId);
        console.log('data balance: ', amount);
        return axios.put('/api/user/updateUserBalance', { userEwalletId, amount });
    } catch (error) {
        console.log('Error at updateUserBalance in userServices: ', error);
    }
}

// Chuyển tiền
const transferMoney = (data) => {
    try {
        return axios.post("/api/user/transferEwalletUser", { data });
    } catch (error) {
        console.log("Error at transferMoney in userServices: ", error);
    }
};

// Check tài khoản có tồn tại hay không
const checkAccountExist = (account) => {
    console.log("account in checkAccountExist: ", account);
    try {
        return axios.post("/api/user/checkAccountExist", { account });
    } catch (error) {
        console.log("Error at checkAccountExist in userServices: ", error);
    }
};

// Check mật khẩu có đúng hay không
const checkPassword = (password) => {
    try {
        return axios.post("/api/user/checkPassword", { password });
    } catch (error) {
        console.log("Error at checkPassword in userServices: ", error);
    }
};

const registerFace = (registrationData) => {
    try {
        return axios.post("/api/face/register", registrationData);
    } catch (error) {
        console.log('Error at registerFace in faceServices: ', error);
    }
};

// Nhận diện khuôn mặt
const recognizeFace = (imageData) => {
    try {
        return axios.post("/api/face/recognize", imageData);
    } catch (error) {
        console.log('Error at recognizeFace in faceServices: ', error);
    }
};

// Xóa database khuôn mặt
const clearFaceDatabase = () => {
    try {
        return axios.delete("/api/face/clear");
    } catch (error) {
        console.log('Error at clearFaceDatabase in faceServices: ', error);
    }
};

const getAllVehicles = () => {
    try {
        return axios.get('/api/user-vehicles');
    } catch (error) {
        console.log('Error at getAllVehicles in userServices: ', error);
    }
};

const getVehiclesByUserCode = (userCode) => {
    try {
        return axios.get(`/api/user/vehicles-by-usercode?userCode=${encodeURIComponent(userCode)}`);
    } catch (error) {
        console.log('Error at getVehiclesByUserCode in userServices: ', error);
    }
};

const handdleRegisterVehicle = (vehicleData) => {
    try {
        return axios.post('/api/register-vehicle', vehicleData);
    } catch (error) {
        console.log('Error at handdleRegisterVehicle in userServices: ', error);
    }
}

const toggleSelfEwalletStatus = (userCode, status) => {
    try {
        return axios.put('/api/user/toggleEwalletSelf', { userCode, status });
    } catch (error) {
        console.log('Error at toggleSelfEwalletStatus in userServices: ', error);
    }
};

const deleteVehicle = (userCode, vehicleId) => {
    try {
        return axios.delete('/api/delete', { data: { userCode, vehicleId } });
    } catch (error) {
        console.log('Error at deleteVehicle in userServices: ', error);
    }
};

const updateVehicle = (userCode, vehicleId, updateData) => {
    try {
        return axios.put('/api/update-vehicle', { userCode, vehicleId, updateData });
    } catch (error) {
        console.log('Error at updateVehicle in userServices: ', error);
    }
};


const getTransactionHistory = (ewalletId) => {
    try {
        return axios.get(`/api/user/transaction-history/${ewalletId}`);
    } catch (error) {
        console.log('Error at getTransactionHistory in userServices: ', error);
    }
};

const registerPackage = (data) => {
    try {
        return axios.post('/api/user/package/register', data);
    } catch (error) {
        console.log('Error at registerPackage in userServices: ', error);
    }
};

const cancelPackage = (data) => {
    try {
        return axios.post('/api/user/package/cancel', data);
    } catch (error) {
        console.log('Error at cancelPackage in userServices: ', error);
    }
};

export {
    loginUser,
    loginEmployee,
    logoutUser,
    getDataUser,
    updateCurrentUser,
    getUserAccount,
    updatePasswordUser,
    findTicketInPeriodOfTime,
    getAllParkingLots,
    getAllTicketUser,
    getParkingEvidence,
    updateUserBalance,
    transferMoney,
    checkAccountExist,
    checkPassword,
    registerFace,
    recognizeFace,
    clearFaceDatabase,
    getAllVehicles,
    getVehiclesByUserCode,
    handdleRegisterVehicle,
    toggleSelfEwalletStatus,
    deleteVehicle,
    updateVehicle,
    getTransactionHistory,
    registerPackage,
    cancelPackage,
}
