// services/vehicleServices.js
import { VehicleInfo } from "../modelsMongo/VehicleInfo";
import { UserDetail } from "../modelsMongo/UserDetail";
import fs from "fs";
import path from "path";
import multer from "multer";
import { spawn } from "child_process";
const FormData = require('form-data');
import moment from "moment";
import axios from "axios";


// Cấu hình multer để upload ảnh
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = 'uploads/vehicleImage/';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'plate-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'), false);
        }
    },
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// Hàm gọi Python script để bóc tách biển số
const extractPlateText = (imagePath) => {
    return new Promise((resolve, reject) => {
        const pythonProcess = spawn('python', ['python/plate_extractor.py', imagePath]);

        let output = '';
        let error = '';

        pythonProcess.stdout.on('data', (data) => {
            output += data.toString();
        });

        pythonProcess.stderr.on('data', (data) => {
            error += data.toString();
        });

        pythonProcess.on('close', (code) => {
            if (code === 0) {
                try {
                    const result = JSON.parse(output.trim());
                    resolve(result);
                } catch (parseError) {
                    reject(new Error(`Failed to parse Python output: ${parseError.message}`));
                }
            } else {
                reject(new Error(`Python script failed with code ${code}: ${error}`));
            }
        });

        pythonProcess.on('error', (err) => {
            reject(new Error(`Failed to start Python process: ${err.message}`));
        });
    });
};


const normalizeLicensePlate = (licensePlate) => {
    if (!licensePlate) return '';

    return licensePlate
        .trim()                           // Xóa khoảng trắng đầu cuối
        .toLowerCase()                    // Chuyển thành chữ thường
        .replace(/[^a-z0-9]/g, '');      // Xóa tất cả ký tự đặc biệt, chỉ giữ chữ và số
};


const ensureDirectoryExists = (dirPath) => {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
        console.log(`📁 Đã tạo thư mục: ${dirPath}`);
        return true;
    }
    console.log(`📁 Thư mục đã tồn tại: ${dirPath}`);
    return false;
};

/**
 * Lưu file ảnh vào thư mục được chỉ định
 * @param {Object} file - File object từ multer
 * @param {string} targetDir - Thư mục đích (không bao gồm tên file)
 * @returns {string} - Tên file mới
 */
const saveImageFile = (file, targetDir) => {
    try {
        // Tạo tên file mới với timestamp để tránh trùng lặp
        const fileExtension = path.extname(file.originalname || file.filename || '.jpg');
        const timestamp = Date.now();
        const randomStr = Math.random().toString(36).substring(2, 6);
        const newFileName = `${file.fieldname}_${timestamp}_${randomStr}${fileExtension}`;
        const fullTargetPath = path.join(targetDir, newFileName);

        console.log(`📋 Thông tin file:`);
        console.log(`   - Tên gốc: ${file.originalname || 'N/A'}`);
        console.log(`   - Field name: ${file.fieldname}`);
        console.log(`   - Source path: ${file.path}`);
        console.log(`   - Target path: ${fullTargetPath}`);
        console.log(`   - File size: ${(file.size / 1024).toFixed(2)} KB`);

        // Kiểm tra file nguồn có tồn tại không
        if (!fs.existsSync(file.path)) {
            throw new Error(`File nguồn không tồn tại: ${file.path}`);
        }

        // Copy file từ temp location đến target location
        fs.copyFileSync(file.path, fullTargetPath);

        // Kiểm tra file đã được copy thành công
        if (!fs.existsSync(fullTargetPath)) {
            throw new Error(`Không thể tạo file đích: ${fullTargetPath}`);
        }

        console.log(`✅ Đã copy file thành công: ${newFileName}`);
        return newFileName;

    } catch (error) {
        console.error(`❌ Lỗi khi lưu file ${file.fieldname}:`, error.message);
        throw error;
    }
};


const registerVehicle = async (vehicleData, files) => {
    try {
        console.log('🚗 Bắt đầu đăng ký phương tiện...');

        const plateImage = files?.plateImage;
        if (!plateImage) {
            return { EC: -1, EM: "Không tìm thấy ảnh biển số", DT: null };
        }

        console.log(`📸 Xử lý ảnh biển số: ${plateImage.filename}`);

        // Chuẩn hóa biển số từ input của user
        const normalizedInputPlate = normalizeLicensePlate(vehicleData.licensePlate);
        console.log(`🔧 Biển số nhập tay sau chuẩn hóa: ${normalizedInputPlate}`);

        // BƯỚC 1: Kiểm tra API key - nếu không có thì bỏ qua nhận diện AI
        const apiKey = process.env.PLATE_RECOGNIZER_API_KEY;
        let extractedPlateText = normalizedInputPlate; // mặc định = biển số nhập tay

        if (apiKey && apiKey !== 'YOUR_API_KEY') {
            console.log('🤖 Có API key, bắt đầu nhận diện biển số bằng AI...');
            const extractResult = await recognizePlateSimpleFromFile(plateImage, apiKey);

            if (!extractResult.result) {
                console.log('⚠️ Nhận diện AI thất bại, bỏ qua và dùng biển số nhập tay:', extractResult.text);
            } else {
                extractedPlateText = extractResult.text;
                const normalizedExtractedPlate = normalizeLicensePlate(extractedPlateText);
                console.log(`🔧 Biển số AI sau chuẩn hóa: ${normalizedExtractedPlate}`);
                if (normalizedInputPlate !== normalizedExtractedPlate) {
                    console.log(`❌ Biển số không khớp: Input(${normalizedInputPlate}) vs AI(${normalizedExtractedPlate})`);
                    if (files) {
                        Object.values(files).forEach(file => {
                            if (file && fs.existsSync(file.path)) fs.unlinkSync(file.path);
                        });
                    }
                    return {
                        EC: -1,
                        EM: `Biển số nhập tay (${vehicleData.licensePlate}) không khớp với biển số nhận diện (${extractedPlateText})`,
                        DT: { inputPlate: vehicleData.licensePlate, recognizedPlate: extractedPlateText }
                    };
                }
                console.log('✅ Biển số AI khớp với biển số nhập tay!');
            }
        } else {
            console.log('⚠️ Không có API key nhận diện biển số - bỏ qua xác minh AI, tin vào biển số nhập tay');
        }

        console.log('✅ Biển số được xác nhận, tiếp tục xử lý...');

        // BƯỚC 2: Kiểm tra biển số đã tồn tại trong database

        const existingVehicleInfo = await VehicleInfo.findOne({
            'vehicles.licensePlate': normalizedInputPlate
        });

        if (existingVehicleInfo) {
            console.log('❌ Biển số đã tồn tại trong hệ thống');

            // Xóa các file tạm
            if (files) {
                Object.values(files).forEach(file => {
                    if (file && fs.existsSync(file.path)) {
                        fs.unlinkSync(file.path);
                        console.log(`🗑️ Đã xóa file tạm: ${file.filename}`);
                    }
                });
            }

            return {
                EC: -1,
                EM: `Biển số ${vehicleData.licensePlate} đã tồn tại trong hệ thống`,
                DT: null
            };
        }

        console.log('✅ Biển số chưa tồn tại, tiếp tục đăng ký...');

        // BƯỚC 5: Tạo thư mục lưu ảnh cho user
        const userImageDir = path.join(process.cwd(), 'uploads', 'vehiclesImage', vehicleData.userCode);
        ensureDirectoryExists(userImageDir);

        console.log(`📁 Đang lưu ảnh vào thư mục: ${userImageDir}`);

        // BƯỚC 6: Lưu 3 ảnh vào thư mục user
        let savedImages = {};
        let imageUrls = [];

        try {
            // Lưu ảnh mặt trước
            const frontImageName = saveImageFile(files.frontImage, userImageDir);
            savedImages.frontImage = frontImageName;
            imageUrls.push(`/uploads/vehiclesImage/${vehicleData.userCode}/${frontImageName}`);
            console.log(`✅ Đã lưu ảnh mặt trước: ${frontImageName}`);

            // Lưu ảnh mặt sau  
            const backImageName = saveImageFile(files.backImage, userImageDir);
            savedImages.backImage = backImageName;
            imageUrls.push(`/uploads/vehiclesImage/${vehicleData.userCode}/${backImageName}`);
            console.log(`✅ Đã lưu ảnh mặt sau: ${backImageName}`);

            // Lưu ảnh biển số
            const plateImageName = saveImageFile(files.plateImage, userImageDir);
            savedImages.plateImage = plateImageName;
            imageUrls.push(`/uploads/vehiclesImage/${vehicleData.userCode}/${plateImageName}`);
            console.log(`✅ Đã lưu ảnh biển số: ${plateImageName}`);

        } catch (saveError) {
            console.error('❌ Lỗi khi lưu ảnh:', saveError);

            // Xóa các ảnh đã lưu được (nếu có)
            Object.values(savedImages).forEach(imageName => {
                const imagePath = path.join(userImageDir, imageName);
                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                    console.log(`🗑️ Đã xóa ảnh: ${imageName}`);
                }
            });

            // Xóa các file tạm
            if (files) {
                Object.values(files).forEach(file => {
                    if (file && fs.existsSync(file.path)) {
                        fs.unlinkSync(file.path);
                    }
                });
            }

            return {
                EC: -1,
                EM: "Lỗi khi lưu ảnh: " + saveError.message,
                DT: null
            };
        }

        // BƯỚC 7: Lưu thông tin vào database
        console.log('💾 Đang lưu thông tin phương tiện vào database...');

        // Tạo object vehicle mới
        const newVehicle = {
            ownerName: vehicleData.ownerName,
            address: vehicleData.address,
            engineNumber: vehicleData.engineNumber,
            chassisNumber: vehicleData.chassisNumber,
            brand: vehicleData.brand,
            modelCode: vehicleData.modelCode,
            color: vehicleData.color,
            capacity: vehicleData.capacity,
            licensePlate: normalizedInputPlate,
            firstRegistrationDate: new Date(vehicleData.firstRegistrationDate),
            issuingAuthority: vehicleData.issuingAuthority,
            issuedDate: new Date(vehicleData.issuedDate),
            url: imageUrls,
            status: "active",
            registrationDate: new Date()
        };

        // Tìm hoặc tạo VehicleInfo document cho user
        let vehicleInfoDoc = await VehicleInfo.findOne({ userCode: vehicleData.userCode });

        if (vehicleInfoDoc) {
            // User đã có document, thêm vehicle mới vào mảng
            vehicleInfoDoc.vehicles.push(newVehicle);
            await vehicleInfoDoc.save();
            console.log(`✅ Đã thêm phương tiện vào tài khoản: ${vehicleData.userCode}`);
        } else {
            // User chưa có document, tạo mới
            vehicleInfoDoc = new VehicleInfo({
                userCode: vehicleData.userCode,
                vehicles: [newVehicle]
            });
            await vehicleInfoDoc.save();
            console.log(`✅ Đã tạo tài khoản và phương tiện mới: ${vehicleData.userCode}`);
        }

        // Lấy vehicle vừa được thêm (vehicle cuối cùng trong mảng)
        const savedVehicle = vehicleInfoDoc.vehicles[vehicleInfoDoc.vehicles.length - 1];

        console.log(`✅ Đăng ký thành công phương tiện ID: ${savedVehicle._id}`);

        // BƯỚC 8: Xóa các file tạm
        if (files) {
            Object.values(files).forEach(file => {
                if (file && fs.existsSync(file.path)) {
                    fs.unlinkSync(file.path);
                    console.log(`🗑️ Đã xóa file tạm: ${file.filename}`);
                }
            });
        }

        return {
            EC: 1,
            EM: "Đăng ký phương tiện thành công",
            DT: {
                vehicleId: savedVehicle._id,
                userCode: vehicleData.userCode,
                licensePlate: savedVehicle.licensePlate,
                recognizedPlate: extractedPlateText,
                savedImages: savedImages,
                imageUrls: savedVehicle.url,
                registrationDate: savedVehicle.registrationDate
            }
        };

    } catch (error) {
        console.error('❌ Error in registerVehicle service:', error);
        const isDuplicatePlate = error?.code === 11000 &&
            (error?.keyPattern?.['vehicles.licensePlate'] || error?.keyValue?.['vehicles.licensePlate']);

        // Xóa tất cả files tạm nếu có lỗi
        if (files) {
            Object.values(files).forEach(file => {
                if (file && fs.existsSync(file.path)) {
                    try {
                        fs.unlinkSync(file.path);
                        console.log(`🗑️ Đã xóa file tạm: ${file.filename}`);
                    } catch (unlinkError) {
                        console.error(`❌ Không thể xóa file ${file.filename}:`, unlinkError.message);
                    }
                }
            });
        }

        return isDuplicatePlate
            ? {
                EC: -1,
                EM: `Biển số ${vehicleData?.licensePlate || ''} đã được đăng ký trong hệ thống`,
                DT: null
            }
            : {
                EC: -1,
                EM: "Đăng ký thất bại: " + error.message,
                DT: null
            };
    }
};
const recognizePlate = async (file) => {
    try {
        // Bóc tách ký tự từ ảnh
        const extractResult = await extractPlateText(file.path);

        // Xóa file tạm sau khi xử lý
        if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
        }

        if (!extractResult.success || !extractResult.plate_text) {
            return {
                EC: -1,
                EM: "Could not extract license plate text",
                DT: null
            };
        }

        // Tìm kiếm trong database
        const foundVehicle = await VehicleInfo.findOne({
            $or: [
                { licensePlate: extractResult.plate_text },
                { extractedPlate: extractResult.plate_text }
            ]
        });

        if (foundVehicle) {
            return {
                EC: 1,
                EM: "Vehicle found in database",
                DT: {
                    found: true,
                    extractedText: extractResult.plate_text,
                    vehicle: foundVehicle
                }
            };
        } else {
            return {
                EC: 0,
                EM: "Vehicle not found in database",
                DT: {
                    found: false,
                    extractedText: extractResult.plate_text
                }
            };
        }

    } catch (error) {
        // Xóa file nếu có lỗi
        if (file && fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
        }
        console.log("Error in recognizePlate service:", error);
        return {
            EC: -1,
            EM: "Recognition failed",
            DT: null
        };
    }
};

const liveRecognition = async (file) => {
    try {
        // Sử dụng model đã train để nhận diện
        const pythonProcess = spawn('python', ['python/live_recognition.py', file.path]);

        let output = '';
        let error = '';

        return new Promise((resolve, reject) => {
            pythonProcess.stdout.on('data', (data) => {
                output += data.toString();
            });

            pythonProcess.stderr.on('data', (data) => {
                error += data.toString();
            });

            pythonProcess.on('close', async (code) => {
                // Xóa file tạm
                if (fs.existsSync(file.path)) {
                    fs.unlinkSync(file.path);
                }

                if (code === 0) {
                    try {
                        const result = JSON.parse(output.trim());

                        if (result.detected_plates && result.detected_plates.length > 0) {
                            // Tìm kiếm các biển số phát hiện được trong database
                            const foundVehicles = [];

                            for (const plateText of result.detected_plates) {
                                const vehicle = await VehicleInfo.findOne({
                                    $or: [
                                        { licensePlate: plateText },
                                        { extractedPlate: plateText }
                                    ]
                                });

                                if (vehicle) {
                                    foundVehicles.push({
                                        plateText: plateText,
                                        vehicle: vehicle
                                    });
                                }
                            }

                            resolve({
                                EC: 1,
                                EM: foundVehicles.length > 0 ?
                                    `Found ${foundVehicles.length} registered vehicle(s)` :
                                    "No registered vehicles found",
                                DT: {
                                    detectedPlates: result.detected_plates,
                                    foundVehicles: foundVehicles,
                                    confidence: result.confidence || 0
                                }
                            });
                        } else {
                            resolve({
                                EC: 0,
                                EM: "No license plates detected",
                                DT: {
                                    detectedPlates: [],
                                    foundVehicles: []
                                }
                            });
                        }
                    } catch (parseError) {
                        reject({
                            EC: -1,
                            EM: "Failed to parse recognition result",
                            DT: null
                        });
                    }
                } else {
                    reject({
                        EC: -1,
                        EM: "Live recognition failed",
                        DT: null
                    });
                }
            });
        });

    } catch (error) {
        if (file && fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
        }
        console.log("Error in liveRecognition service:", error);
        return {
            EC: -1,
            EM: "Live recognition failed",
            DT: null
        };
    }
};

const getUserVehicles = async (userCode) => {
    try {
        const docs = await VehicleInfo.find({ userCode: String(userCode) })
            .sort({ createdAt: -1 });

        let allVehicles = [];
        docs.forEach(doc => {
            if (Array.isArray(doc.vehicles)) {
                allVehicles.push(...doc.vehicles);
            }
        });

        return allVehicles;
    } catch (error) {
        console.log("Error in getUserVehicles service:", error);
        throw error;
    }
};

const deleteVehicle = async (userCode, vehicleId) => {
    try {
        if (!userCode || !vehicleId) {
            return { EC: -1, EM: 'Thiếu thông tin xóa phương tiện', DT: null };
        }

        const vehicleInfoDoc = await VehicleInfo.findOne({ userCode: userCode });
        if (!vehicleInfoDoc) {
            return { EC: -1, EM: 'Không tìm thấy thông tin phương tiện', DT: null };
        }

        const vehicleIndex = vehicleInfoDoc.vehicles.findIndex(v => v._id.toString() === vehicleId);
        if (vehicleIndex === -1) {
            return { EC: -1, EM: 'Không tìm thấy xe trong hệ thống', DT: null };
        }

        const vehicle = vehicleInfoDoc.vehicles[vehicleIndex];

        // Xóa ảnh nếu có
        if (Array.isArray(vehicle.url)) {
            vehicle.url.forEach(imgUrl => {
                try {
                    const imgPath = path.join(process.cwd(), imgUrl);
                    if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
                } catch (e) {}
            });
        }

        vehicleInfoDoc.vehicles.splice(vehicleIndex, 1);
        await vehicleInfoDoc.save();

        return { EC: 1, EM: 'Xóa phương tiện thành công', DT: null };
    } catch (error) {
        console.log('Error in deleteVehicle service:', error);
        return { EC: -1, EM: 'Lỗi khi xóa phương tiện', DT: null };
    }
};

const updateVehicle = async (userCode, vehicleId, updateData) => {
    try {
        if (!userCode || !vehicleId) {
            return { EC: -1, EM: 'Thiếu thông tin cập nhật phương tiện', DT: null };
        }

        const vehicleInfoDoc = await VehicleInfo.findOne({ userCode: userCode });
        if (!vehicleInfoDoc) {
            return { EC: -1, EM: 'Không tìm thấy thông tin phương tiện', DT: null };
        }

        const vehicle = vehicleInfoDoc.vehicles.id(vehicleId);
        if (!vehicle) {
            return { EC: -1, EM: 'Không tìm thấy xe trong hệ thống', DT: null };
        }

        // Chỉ cho phép cập nhật một số trường (không cho đổi biển số)
        const allowedFields = ['ownerName', 'color', 'brand', 'modelCode', 'capacity', 'engineNumber', 'chassisNumber', 'address', 'issuingAuthority'];
        allowedFields.forEach(field => {
            if (updateData[field] !== undefined) {
                vehicle[field] = updateData[field];
            }
        });

        await vehicleInfoDoc.save();
        return { EC: 1, EM: 'Cập nhật phương tiện thành công', DT: vehicle };
    } catch (error) {
        console.log('Error in updateVehicle service:', error);
        return { EC: -1, EM: 'Lỗi khi cập nhật phương tiện', DT: null };
    }
};



const recognizePlateFromFile = async (plateImageFile, apiKey) => {
    try {
        // Kiểm tra file có tồn tại không
        if (!plateImageFile || !plateImageFile.path) {
            return {
                result: false,
                text: 'File ảnh biển số không tồn tại'
            };
        }

        // Kiểm tra kích thước file
        if (plateImageFile.size > 10 * 1024 * 1024) { // 10MB
            return {
                result: false,
                text: 'File ảnh quá lớn (tối đa 10MB)'
            };
        }

        // Kiểm tra định dạng file
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/bmp'];
        if (!allowedTypes.includes(plateImageFile.mimetype)) {
            return {
                result: false,
                text: 'Định dạng file không được hỗ trợ (chỉ hỗ trợ JPG, PNG, BMP)'
            };
        }

        // Tạo FormData để gửi file ảnh
        const formData = new FormData();
        const imageStream = fs.createReadStream(plateImageFile.path);

        formData.append('upload', imageStream, {
            filename: plateImageFile.filename,
            contentType: plateImageFile.mimetype
        });
        formData.append('regions', 'vn'); // Đặt region là Vietnam
        formData.append('camera_id', 'registration_camera'); // ID camera

        // Kiểm tra API key
        if (!apiKey || apiKey === 'YOUR_API_KEY') {
            return {
                result: false,
                text: 'API key không được cấu hình'
            };
        }

        console.log(`📸 Đang nhận diện biển số từ file: ${plateImageFile.filename}`);

        // Gửi request đến Plate Recognizer API với retry mechanism
        let response;
        let retryCount = 0;
        const maxRetries = 2;

        while (retryCount <= maxRetries) {
            try {
                console.log(`🔄 Thử lần ${retryCount + 1}/${maxRetries + 1}...`);

                response = await axios({
                    method: 'post',
                    url: 'https://api.platerecognizer.com/v1/plate-reader/',
                    data: formData,
                    headers: {
                        ...formData.getHeaders(),
                        'Authorization': `Token ${apiKey}`
                    },
                    timeout: 60000, // Tăng timeout lên 60 giây
                    maxContentLength: 50 * 1024 * 1024, // 50MB
                    maxBodyLength: 50 * 1024 * 1024
                });

                // Nếu thành công, thoát khỏi loop
                break;

            } catch (retryError) {
                retryCount++;

                if (retryError.code === 'ECONNABORTED' || retryError.code === 'ETIMEDOUT') {
                    console.log(`⏱️ Timeout lần ${retryCount}, đang thử lại...`);

                    if (retryCount <= maxRetries) {
                        // Đợi 2 giây trước khi thử lại
                        await new Promise(resolve => setTimeout(resolve, 2000));
                        continue;
                    }
                }

                // Nếu không phải timeout hoặc đã hết retry, throw error
                throw retryError;
            }
        }

        console.log('✅ Nhận được response từ Plate Recognizer API');

        // Xử lý kết quả trả về
        if (response.data && response.data.results && response.data.results.length > 0) {
            // Lấy biển số có độ tin cậy cao nhất
            const bestResult = response.data.results.reduce((prev, current) => {
                return (current.score > prev.score) ? current : prev;
            });

            console.log(`🎯 Nhận diện thành công: ${bestResult.plate} (confidence: ${(bestResult.score * 100).toFixed(1)}%)`);

            return {
                result: true,
                text: bestResult.plate,
                details: {
                    confidence: bestResult.score,
                    region: bestResult.region?.code || 'vn',
                    vehicle: {
                        type: bestResult.vehicle?.type || 'unknown',
                        score: bestResult.vehicle?.score || 0
                    },
                    box: bestResult.box,
                    allResults: response.data.results,
                    processingTime: response.data.processing_time,
                    fileInfo: {
                        filename: plateImageFile.filename,
                        size: plateImageFile.size,
                        mimetype: plateImageFile.mimetype
                    }
                }
            };
        } else {
            console.log('❌ Không tìm thấy biển số nào trong ảnh');
            return {
                result: false,
                text: 'Không nhận diện được biển số trong ảnh'
            };
        }

    } catch (error) {
        console.error('❌ Lỗi khi nhận diện biển số:', error.message);

        // Xử lý các loại lỗi khác nhau
        if (error.response) {
            const statusCode = error.response.status;
            let errorMessage = 'Lỗi từ Plate Recognizer API';

            switch (statusCode) {
                case 401:
                    errorMessage = 'API key không hợp lệ hoặc đã hết hạn';
                    break;
                case 429:
                    errorMessage = 'Đã vượt quá giới hạn request API';
                    break;
                case 400:
                    errorMessage = 'File ảnh không hợp lệ hoặc không đọc được';
                    break;
                case 413:
                    errorMessage = 'File ảnh quá lớn';
                    break;
                case 500:
                    errorMessage = 'Lỗi server của Plate Recognizer';
                    break;
                default:
                    errorMessage = `Lỗi API (${statusCode}): ${error.response.data?.message || 'Unknown error'}`;
            }

            return {
                result: false,
                text: errorMessage
            };
        }

        if (error.code === 'ENOENT') {
            return {
                result: false,
                text: 'File ảnh không tồn tại trên server'
            };
        }

        if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
            return {
                result: false,
                text: 'Timeout khi gọi API nhận diện (vui lòng thử lại)'
            };
        }

        if (error.code === 'ECONNREFUSED') {
            return {
                result: false,
                text: 'Không thể kết nối đến server nhận diện'
            };
        }

        return {
            result: false,
            text: `Lỗi hệ thống: ${error.message}`
        };
    }
};


const recognizePlateSimpleFromFile = async (plateImageFile, apiKey) => {
    const response = await recognizePlateFromFile(plateImageFile, apiKey);

    return {
        result: response.result,
        text: response.text
    };
};

const optimizeImageForAPI = async (inputPath, outputPath, options = {}) => {
    const defaultOptions = {
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 85,
        format: 'jpeg'
    };

    const opts = { ...defaultOptions, ...options };

    try {
        console.log(`🖼️ Đang tối ưu ảnh: ${path.basename(inputPath)}`);

        const metadata = await sharp(inputPath).metadata();
        console.log(`📏 Ảnh gốc: ${metadata.width}x${metadata.height}, ${(metadata.size / 1024 / 1024).toFixed(2)}MB`);

        // Tối ưu ảnh
        const optimized = await sharp(inputPath)
            .resize(opts.maxWidth, opts.maxHeight, {
                fit: 'inside',
                withoutEnlargement: true
            })
            .jpeg({
                quality: opts.quality,
                progressive: true,
                mozjpeg: true
            })
            .toFile(outputPath);

        const optimizedSize = fs.statSync(outputPath).size;
        console.log(`✅ Ảnh đã tối ưu: ${optimized.width}x${optimized.height}, ${(optimizedSize / 1024 / 1024).toFixed(2)}MB`);

        return {
            success: true,
            originalSize: metadata.size,
            optimizedSize: optimizedSize,
            compressionRatio: ((metadata.size - optimizedSize) / metadata.size * 100).toFixed(1),
            width: optimized.width,
            height: optimized.height,
            outputPath: outputPath
        };

    } catch (error) {
        console.error('❌ Lỗi khi tối ưu ảnh:', error.message);
        return {
            success: false,
            error: error.message
        };
    }
};


const createOptimizedTempFile = async (file) => {
    const tempDir = path.join(process.cwd(), 'temp');

    // Tạo thư mục temp nếu chưa có
    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
    }

    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const tempFileName = `optimized_${timestamp}_${randomStr}.jpg`;
    const tempFilePath = path.join(tempDir, tempFileName);

    const result = await optimizeImageForAPI(file.path, tempFilePath, {
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 80
    });

    if (result.success) {
        console.log(`💾 Đã tạo ảnh tạm tối ưu: ${tempFileName} (giảm ${result.compressionRatio}%)`);
        return tempFilePath;
    } else {
        throw new Error(`Không thể tối ưu ảnh: ${result.error}`);
    }
};

const cleanupTempFile = (filePath) => {
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`🗑️ Đã xóa file tạm: ${path.basename(filePath)}`);
        }
    } catch (error) {
        console.error(`❌ Không thể xóa file tạm ${filePath}:`, error.message);
    }
};

// Hàm check xe vào
const checkVehicleIn = async (licensePlate) => {
    try {
        // Kiểm tra xe có trong bãi không
        const normalizedPlate = normalizeLicensePlate(licensePlate);
        const vehicle = await VehicleInfo.findOne({
            "vehicles.licensePlate": normalizedPlate,
            "vehicles.status": "active",
            "vehicles.inStation": null, // Xe chưa vào bãi
        });
        if (vehicle) {
            return {
                EC: 1,
                EM: "Vehicle found",
                DT: vehicle,
            };
        } else {
            return {
                EC: 0,
                EM: "Vehicle not found",
                DT: null,
            };
        }
        // Check khuôn mặt

        // Lưu biển số

        // Trừ 4000 vnd vào tài khoản đã có const deductAmount

        // Update trạng thái xe trong bãi đã có handleUpdateSlot

        // Lưu lịch sử xe vào/ra const handleSaveInOutHistory
    } catch (error) {
        console.log("Error in checkVehicleIn service:", error);
        return {
            EC: -1,
            EM: "Error occurred",
            DT: null,
        };
    }
};

// Tim chu xe va phuong tien bang bien so (dung cho scanner tu dong).
const findUserByLicensePlate = async (licensePlate) => {
    try {
        const normalizedPlate = normalizeLicensePlate(licensePlate);
        const vehicleDocument = await VehicleInfo.findOne({
            vehicles: {
                $elemMatch: {
                    licensePlate: normalizedPlate,
                    status: "active"
                }
            }
        }).lean();

        if (!vehicleDocument) {
            return { EC: 0, EM: "Vehicle not found", DT: null };
        }

        const userData = await UserDetail.findOne({
            userCode: vehicleDocument.userCode
        }).lean();
        const vehicleData = vehicleDocument.vehicles.find(
            (vehicle) => normalizeLicensePlate(vehicle.licensePlate) === normalizedPlate && vehicle.status === "active"
        );

        return {
            EC: 1,
            EM: "User and vehicle found",
            DT: {
                userData: userData || { userCode: vehicleDocument.userCode },
                vehicleData
            }
        };
    } catch (error) {
        console.log("Error in findUserByLicensePlate service:", error);
        return { EC: -1, EM: "Error occurred", DT: null };
    }
};
// Hàm check xe ra
const checkVehicleOut = async (licensePlate) => {
    try {
        // Kiểm tra xe có trong bãi không
        const normalizedPlate = normalizeLicensePlate(licensePlate);
        const vehicle = await VehicleInfo.findOne({
            "vehicles.licensePlate": normalizedPlate,
            "vehicles.status": "active",
            "vehicles.inStation": { $ne: null },
        });
        if (vehicle) {
            return {
                EC: 1,
                EM: "Vehicle found",
                DT: vehicle,
            };
        } else {
            return {
                EC: 0,
                EM: "Vehicle not found",
                DT: null,
            };
        }
        // Check khuôn mặt
        // Check biển số
        // Update trạng thái xe trong bãi đã có handleUpdateSlot

        // Cập nhật lại lịch sử xe vào/ra const handleSaveInOutHistory
    } catch (error) {
        console.log("Error in checkVehicleOut service:", error);
        return {
            EC: -1,
            EM: "Error occurred",
            DT: null,
        };
    }
};

export default {
    registerVehicle,
    recognizePlate,
    getUserVehicles,
    deleteVehicle,
    updateVehicle,
    liveRecognition,
    upload,
    checkVehicleIn,
    checkVehicleOut,
    findUserByLicensePlate
};
