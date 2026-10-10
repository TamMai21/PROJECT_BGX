// controllers/vehicleController.js
import { verify } from "crypto";
import vehicleServices from "../services/vehicleService";
// import { extractUserData } from '../middleware/jwtConfig'
const { extractUserData } = require('../middleware/jwtConfig')

const registerVehicle = async (req, res) => {
    console.log('Run registerVehicle');
    try {
        // console.log('req.body: ', req.body);
        // console.log('req.files: ', req.files);

        // Kiểm tra có đủ 3 ảnh không
        if (!req.files || !req.files.front_image || !req.files.back_image || !req.files.plate_image) {
            return res.status(400).json({
                EC: -1,
                EM: "Please upload all 3 images (front, back, plate)",
                DT: null,
            });
        }

        const files = {
            frontImage: req.files.front_image[0],
            backImage: req.files.back_image[0],
            plateImage: req.files.plate_image[0]
        };

        let response = await vehicleServices.registerVehicle(req.body, files);
        return res.status(200).json({
            EC: response.EC,
            EM: response.EM,
            DT: response.DT,
        });
    } catch (error) {
        console.log("Error at registerVehicle in vehicleController: ", error);
        return res.status(500).json({
            EM: "Error at registerVehicle in vehicleController",
            EC: -1,
            DT: null,
        });
    }
};

const recognizePlate = async (req, res) => {
    console.log('Run recognizePlate');
    try {
        console.log('req.file: ', req.file);

        if (!req.file) {
            return res.status(400).json({
                EC: -1,
                EM: "Please upload image for recognition",
                DT: null,
            });
        }

        let response = await vehicleServices.recognizePlate(req.file);
        return res.status(200).json({
            EC: response.EC,
            EM: response.EM,
            DT: response.DT,
        });
    } catch (error) {
        console.log("Error at recognizePlate in vehicleController: ", error);
        return res.status(500).json({
            EM: "Error at recognizePlate in vehicleController",
            EC: -1,
            DT: null,
        });
    }
};

const getUserVehicles = async (req, res) => {
    console.log('Run getUserVehicles');
    try {
        let userCode = req.user?.userCode || req.query?.userCode || req.user?.sub;
        if (!userCode) {
            const userData = await extractUserData(req);
            userCode = userData?.decoded?.userCode || userData?.decoded?.sub;
        }

        if (!userCode) {
            return res.status(400).json({
                EC: -1,
                EM: "Không tìm thấy thông tin người dùng",
                DT: [],
            });
        }

        let response = await vehicleServices.getUserVehicles(userCode);
        return res.status(200).json({
            EC: 1,
            EM: "Get user vehicles successfully",
            DT: response,
        });
    } catch (error) {
        console.log("Error at getUserVehicles in vehicleController: ", error);
        return res.status(500).json({
            EM: "Error at getUserVehicles in vehicleController",
            EC: -1,
            DT: [],
        });
    }
};

// [SCANNER] Lấy danh sách xe theo userCode (không cần JWT của user đó, dùng cho scanner service)
const getVehiclesByUserCode = async (req, res) => {
    const { userCode } = req.query;
    if (!userCode) {
        return res.status(400).json({ EC: -1, EM: 'Thiếu userCode', DT: [] });
    }
    try {
        let response = await vehicleServices.getUserVehicles(userCode);
        return res.status(200).json({
            EC: 1,
            EM: "Get vehicles by userCode successfully",
            DT: response,
        });
    } catch (error) {
        console.log("Error at getVehiclesByUserCode in vehicleController: ", error);
        return res.status(500).json({
            EM: "Error at getVehiclesByUserCode in vehicleController",
            EC: -1,
            DT: [],
        });
    }
};

const deleteVehicle = async (req, res) => {
    console.log('Run deleteVehicle');
    try {
        const { userCode, vehicleId } = req.body;
        let response = await vehicleServices.deleteVehicle(userCode, vehicleId);
        return res.status(200).json({
            EC: response.EC,
            EM: response.EM,
            DT: response.DT,
        });
    } catch (error) {
        console.log("Error at deleteVehicle in vehicleController: ", error);
        return res.status(500).json({
            EM: "Error at deleteVehicle in vehicleController",
            EC: -1,
            DT: null,
        });
    }
};

const updateVehicle = async (req, res) => {
    console.log('Run updateVehicle');
    try {
        const { userCode, vehicleId, updateData, editData } = req.body;
        const dataToUpdate = updateData || editData;
        let response = await vehicleServices.updateVehicle(userCode, vehicleId, dataToUpdate);
        return res.status(200).json({
            EC: response.EC,
            EM: response.EM,
            DT: response.DT,
        });
    } catch (error) {
        console.log("Error at updateVehicle in vehicleController: ", error);
        return res.status(500).json({
            EM: "Error at updateVehicle in vehicleController",
            EC: -1,
            DT: null,
        });
    }
};

const liveRecognition = async (req, res) => {
    console.log('Run liveRecognition');
    try {
        if (!req.file) {
            return res.status(400).json({
                EC: -1,
                EM: "No image provided for live recognition",
                DT: null,
            });
        }

        let response = await vehicleServices.liveRecognition(req.file);
        return res.status(200).json({
            EC: response.EC,
            EM: response.EM,
            DT: response.DT,
        });
    } catch (error) {
        console.log("Error at liveRecognition in vehicleController: ", error);
        return res.status(500).json({
            EM: "Error at liveRecognition in vehicleController",
            EC: -1,
            DT: null,
        });
    }
};

const findUserByLicensePlate = async (req, res) => {
    const { licensePlate } = req.body;
    if (!licensePlate) {
        return res.status(400).json({ EC: -1, EM: "Missing licensePlate", DT: null });
    }

    const response = await vehicleServices.findUserByLicensePlate(licensePlate);
    return res.status(response.EC === -1 ? 500 : 200).json(response);
};

module.exports = {
    registerVehicle,
    recognizePlate,
    getUserVehicles,
    getVehiclesByUserCode,
    deleteVehicle,
    updateVehicle,
    liveRecognition,
    findUserByLicensePlate
};
