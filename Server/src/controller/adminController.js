import adminSelfServices from '../services/advanceServices/admin_selfServices'
import adminUserServices from '../services/advanceServices/admin_userServices'
// import adminEmployeeServices from '../services/advanceServices/admin_employeeServices'
import adminParkingLotServices from '../services/advanceServices/admin_parkingLotServices'
require("dotenv").config()
import { uploadImage } from '../config/cloudinaryConfig'
import CryptoJS from 'crypto-js'
import sharp from 'sharp'

const randomName = (bytes = 32) => {
    // Generate random word array with the specified byte length
    const randomWordArray = CryptoJS.lib.WordArray.random(bytes);
    return randomWordArray.toString(CryptoJS.enc.Hex);
}

const getAdminInfo = async (req, res) => {

}

const updateAdminInfo = async (req, res) => {
    try {
        //console.log('check data in req: ', req.body);
        //let data = {
        // adminCode: '22222222',
        // fullName: 'Nguyen A',
        // cccdId: '123123123123',
        // phoneNumber: '0123123123',
        // email: 'abcdefgh@gmail.com',
        // password: '123123123',
        // adminCode: req.body?.adminData?.adminCode,
        // fullName: req.body?.adminData?.fullName,
        // cccId: req.body?.adminData?.cccId,
        // phoneNumber: req.body?.adminData?.phoneNumber,
        //}
        let data = req.body
        let response = await adminSelfServices.updateAdminInfo(data)
        if (response && +response.EC === 1) {
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        } else {
            return res.status(500).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        }
    } catch (error) {
        console.log('Error at updateAdminInfo in adminController: ', error);
        return res.status(500).json({
            EM: 'Error at updateAdminInfo in adminController',
            EC: -1,
            DT: []
        })
    }
}

const updateUserInfo = async (req, res) => {
    try {
        //console.log('req.body in updateUserInfo: ', req.body);
        let data = req.body
        let response = await adminUserServices.updateUserInfo(data)
        if (response && +response.EC === 1) {
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        } else {
            return res.status(200).json({
                EM: response?.EM || 'Không thể cập nhật người dùng',
                EC: response?.EC ?? 0,
                DT: []
            })
        }
    } catch (error) {
        console.log('Error at updateUserInfo in adminController: ', error);
        return res.status(500).json({
            EM: 'Error at updateUserInfo',
            EC: -1,
            DT: []
        })
    }
}

const getListUser = async (req, res) => {
    try {
        //console.log('req.user: ', req.query);
        if (req.query.page && req.query.limit) {
            let page = req.query.page
            let limit = req.query.limit

            let data = await adminUserServices.getListUsersWithPagination(+page, +limit)
            //console.log('data in controller: ', data.DT.listUsers);
            return res.status(200).json({
                EM: data.EM,
                EC: data.EC,
                DT: data.DT
            })
        }
    } catch (error) {
        console.log('Error at getListUser in adminController: ', error);
        return res.status(500).json({
            EM: 'Error at getListUser',
            EC: -1,
            DT: []
        })
    }
}

const getUserByUserCode = async (req, res) => {
    try {
        //console.log('req from FE: ', req.params);

        let data = await adminUserServices.getUserByUserCode(req.params.userCode)
        return res.status(200).json({
            EM: data.EM,
            EC: data.EC,
            DT: data.DT
        })
    } catch (error) {
        console.log('Error at getUserByUserCode at adminController: ', error);
        return res.status(500).json({
            EM: 'Error at getUserByUserCode',
            EC: -1,
            DT: []
        })
    }
}

const findUserByUserCode = async (req, res) => {
    try {
        console.log('req.params: ', req.params, '. req.query: ', req.query);
        let data = await adminUserServices.getUserWithPagination(req.query.userCode, parseInt(req.query.page, 10), parseInt(req.query.limit, 10))
        if (data && +data.EC === 1) {
            return res.status(200).json({
                EM: data.EM,
                EC: data.EC,
                DT: data.DT
            })
        } else {
            return res.status(500).json({
                EM: data.EM,
                EC: data.EC,
                DT: data.DT
            })
        }
    } catch (error) {
        console.log('Error at findUserByUserCode at adminController: ', error);
        return res.status(500).json({
            EM: 'Error at findUserByUserCode',
            EC: -1,
            DT: []
        })
    }
}

const getListEmployee = async (req, res) => {
    try {
        // console.log('req.user: ', req.query);
        if (req.query.page && req.query.limit) {
            let page = req.query.page
            let limit = req.query.limit

            let data = await adminUserServices.getListEmployeesWithPagination(+page, +limit)
            //console.log('data in controller: ', data.DT.listUsers);
            return res.status(200).json({
                EM: data.EM,
                EC: data.EC,
                DT: data.DT
            })
        }
    } catch (error) {
        console.log('Error at getListUser in adminController: ', error);
        return res.status(500).json({
            EM: 'Error at getListUser',
            EC: -1,
            DT: []
        })
    }
}


const adminAddUser = async (req, res) => {
    try {
        //console.log('req: ', req.body);
        const { userCode, name, gender, phoneNumber, email, accountPassword } = req.body;
        const faceImage = req.file; // avatar
        if (!faceImage) {
            return res.status(400).json({ EM: 'Face image is required', EC: -1, DT: [] })
        }

        const imageBuffer = await sharp(faceImage.buffer).resize({ height: 227, width: 152, fit: "contain" }).toBuffer()
        const imageName = randomName()
        let uploadedImage;

        try {
            uploadedImage = await uploadImage(imageBuffer, {
                public_id: `bgx-avatar-${imageName}`,
                overwrite: false,
            })
        } catch (error) {
            console.log('Error when uploading image to Cloudinary');
            return res.status(500).json({
                EM: 'Lỗi không xác định',
                EC: -1,
                DT: []
            })
        }
        const faceImageInfo = {
            imageUrl: uploadedImage.secure_url,
            fileName: uploadedImage.public_id,
            mimeType: faceImage.mimetype,
        }
        const userData = {
            userCode,
            name,
            gender,
            phoneNumber,
            email,
            accountPassword,
            faceImageInfo,
        };
        let response = await adminUserServices.createNewUser(userData)
        if (response) {
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        }
    } catch (error) {
        console.log('Error at adminAddUser in adminController: ', error);
        return res.status(500).json({
            EM: 'Error at adminAddUser in adminController: ',
            EC: -1,
            DT: []
        })
    }
}

const adminAddListUsers = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(404).json({
                EM: 'Không tìm thấy file',
                EC: -1,
                DT: []
            })
        }

        console.log('file: ', req.file);

        let response = await adminUserServices.createListUsers(req.file)
        if (response && +response.EC === 1) {
            console.log('response in controller case 200; ', response);
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        } else {
            console.log('response in controller case 500; ', response);
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        }
    } catch (error) {
        console.log('Error at adminAddListUsers in adminController: ', error);
        return res.status(500).json({
            EM: 'Error at adminAddListUsers in adminController: ',
            EC: -1,
            DT: []
        })
    }
}

const adminAddEmployee = async (req, res) => {
    try {
        console.log('req: ', req.body);
        let response = await adminUserServices.createNewEmployee(req.body)
        if (response) {
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        }
    } catch (error) {
        console.log('Error at adminAddUser in adminController: ', error);
        return res.status(500).json({
            EM: 'Error at adminAddUser in adminController: ',
            EC: -1,
            DT: []
        })
    }
}

const adminAddListEmployees = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(404).json({
                EM: 'Không tìm thấy file',
                EC: -1,
                DT: []
            })
        }

        console.log('file: ', req.file);

        let response = await adminUserServices.createListEmployees(req.file)
        if (response && +response.EC === 1) {
            console.log('response in controller case 200; ', response);
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        } else {
            console.log('response in controller case 500; ', response);
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        }
    } catch (error) {
        console.log('Error at adminAddListUsers in adminController: ', error);
        return res.status(500).json({
            EM: 'Error at adminAddListUsers in adminController: ',
            EC: -1,
            DT: []
        })
    }
}

const deleteUser = async (req, res) => {
    try {
        console.log('data to delete: ', req.query);
        let response = await adminUserServices.deleteOneUser(req.query)
        if (response && +response.EC === 1) {
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        } else {
            return res.status(500).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        }
    } catch (error) {
        console.log('Error at deleteUser in adminController: ', error);
        return res.status(500).json({
            EM: 'Error at deleteUser in adminController',
            EC: -1,
            DT: []
        })
    }
}

const deleteListUsers = async (req, res) => {
    try {
        console.log('run deleteListUsers');
        console.log('list data to delete: ', req.body);
        let response = await adminUserServices.deleteManyUsers(req.body)
        if (response && +response.EC === 1) {
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        } else {
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        }
    } catch (error) {
        console.log('Error at deleteListUsers in adminController: ', error);
        return res.status(500).json({
            EM: 'Error at deleteListUsers in adminController',
            EC: -1,
            DT: []
        })
    }
}

const getListParkingLots = async (req, res) => {
    try {
        let response = await adminParkingLotServices.getListParkingLots()
        if (response && +response.EC === 1) {
            return res.status(200).json({
                EM: '',
                EC: response.EC,
                DT: response.DT
            })
        } else {
            return res.status(500).json({
                EM: '',
                EC: response.EC,
                DT: response.DT
            })
        }
    } catch (error) {
        console.log('error at getListParkingLots at adminController: ', error);
        return res.status(500).json({
            EM: 'Error at getListParkingLots',
            EC: -1,
            DT: []
        })
    }
}

const getFaceImage = async (req, res) => {
    try {
        //console.log('req at getFaceImage: ', req.params);
        let response = await adminUserServices.getFaceImage(req.params.fileName)
        console.log('response at getFaceImage at adminController: ', response);
        if (+response.EC === 1) {
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        }
        return res.status(200).json({
            EM: response.EM,
            EC: response.EC,
            DT: response.DT
        })
    } catch (error) {
        console.log('Error at getFaceImage at adminController: ', error);
        return res.status(500).json({
            EM: 'Error at getFaceImage',
            EC: -1,
            DT: []
        })
    }
}

const getRevenueStats = async (req, res) => {
    try {
        let response = await adminUserServices.getRevenueStats();
        return res.status(200).json({
            EM: response.EM,
            EC: response.EC,
            DT: response.DT
        });
    } catch (error) {
        console.log('Error at getRevenueStats at adminController: ', error);
        return res.status(500).json({
            EM: 'Lỗi server khi lấy dữ liệu doanh thu',
            EC: -1,
            DT: []
        });
    }
}

const getListEWallets = async (req, res) => {
    try {
        let response = await adminUserServices.getListEWallets();
        return res.status(200).json(response);
    } catch (error) {
        console.log('Error at getListEWallets at adminController: ', error);
        return res.status(500).json({ EM: 'Lỗi server khi lấy danh sách ví', EC: -1, DT: [] });
    }
};

const adminRechargeEWallet = async (req, res) => {
    try {
        let response = await adminUserServices.adminRechargeEWallet(req.body);
        return res.status(200).json(response);
    } catch (error) {
        console.log('Error at adminRechargeEWallet at adminController: ', error);
        return res.status(500).json({ EM: 'Lỗi server khi nạp tiền ví', EC: -1, DT: null });
    }
};

const getListRegisteredVehicles = async (req, res) => {
    try {
        let response = await adminUserServices.getListRegisteredVehicles();
        return res.status(200).json(response);
    } catch (error) {
        console.log('Error at getListRegisteredVehicles at adminController: ', error);
        return res.status(500).json({ EM: 'Lỗi server khi lấy danh sách phương tiện', EC: -1, DT: [] });
    }
};

const updateVehicleStatus = async (req, res) => {
    try {
        let response = await adminUserServices.updateVehicleStatus(req.body);
        return res.status(200).json(response);
    } catch (error) {
        console.log('Error at updateVehicleStatus at adminController: ', error);
        return res.status(500).json({ EM: 'Lỗi server khi cập nhật trạng thái phương tiện', EC: -1, DT: null });
    }
};

const updateRegisteredVehicle = async (req, res) => {
    try {
        const response = await adminUserServices.updateRegisteredVehicle(req.body);
        return res.status(200).json(response);
    } catch (error) {
        console.log('Error at updateRegisteredVehicle at adminController: ', error);
        return res.status(500).json({ EM: 'Lỗi server khi cập nhật phương tiện', EC: -1, DT: null });
    }
};

const createRegisteredVehicle = async (req, res) => {
    try {
        const response = await adminUserServices.createRegisteredVehicle(req.body);
        return res.status(200).json(response);
    } catch (error) {
        console.log('Error at createRegisteredVehicle at adminController: ', error);
        return res.status(500).json({ EM: 'Lỗi server khi đăng ký phương tiện', EC: -1, DT: null });
    }
};

const updateEWalletStatus = async (req, res) => {
    try {
        let response = await adminUserServices.updateEWalletStatus(req.body);
        return res.status(200).json(response);
    } catch (error) {
        console.log('Error at updateEWalletStatus at adminController: ', error);
        return res.status(500).json({ EM: 'Lỗi server khi cập nhật trạng thái ví', EC: -1, DT: null });
    }
};

const createParkingLot = async (req, res) => {
    try {
        const response = await adminParkingLotServices.createParkingLot(req.body);
        return res.status(200).json(response);
    } catch (error) {
        console.log('Error at createParkingLot in adminController: ', error);
        return res.status(500).json({ EM: 'Lỗi server khi tạo khu bãi xe', EC: -1, DT: null });
    }
};

const updateParkingLot = async (req, res) => {
    try {
        const response = await adminParkingLotServices.updateParkingLot(req.body);
        return res.status(200).json(response);
    } catch (error) {
        console.log('Error at updateParkingLot in adminController: ', error);
        return res.status(500).json({ EM: 'Lỗi server khi cập nhật khu bãi xe', EC: -1, DT: null });
    }
};

const deleteParkingLot = async (req, res) => {
    try {
        const response = await adminParkingLotServices.deleteParkingLot(req.params.id);
        return res.status(200).json(response);
    } catch (error) {
        console.log('Error at deleteParkingLot in adminController: ', error);
        return res.status(500).json({ EM: 'Lỗi server khi xóa khu bãi xe', EC: -1, DT: null });
    }
};

const getParkingLotVehicles = async (req, res) => {
    try {
        const response = await adminParkingLotServices.getParkingLotVehicles(req.params.code);
        return res.status(200).json(response);
    } catch (error) {
        console.log('Error at getParkingLotVehicles in adminController: ', error);
        return res.status(500).json({ EM: 'Lỗi server khi lấy danh sách xe', EC: -1, DT: [] });
    }
};

const getAdminInOutHistory = async (req, res) => {
    try {
        const response = await adminParkingLotServices.getAdminInOutHistory();
        return res.status(200).json(response);
    } catch (error) {
        console.log('Error at getAdminInOutHistory in adminController: ', error);
        return res.status(500).json({ EM: 'Lỗi server khi lấy lịch sử ra vào', EC: -1, DT: [] });
    }
};

module.exports = {
    getAdminInfo,
    getListUser,
    getListEmployee,
    getUserByUserCode,
    findUserByUserCode,
    adminAddUser,
    adminAddListUsers,
    adminAddEmployee,
    adminAddListEmployees,
    updateAdminInfo,
    updateUserInfo,
    deleteUser,
    deleteListUsers,
    getListParkingLots,
    createParkingLot,
    updateParkingLot,
    deleteParkingLot,
    getParkingLotVehicles,
    getAdminInOutHistory,
    getFaceImage,
    getRevenueStats,
    getListEWallets,
    adminRechargeEWallet,
    getListRegisteredVehicles,
    createRegisteredVehicle,
    updateVehicleStatus,
    updateRegisteredVehicle,
    updateEWalletStatus
}
