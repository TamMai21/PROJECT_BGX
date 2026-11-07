const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const { recognizePlateExecutor, handleSaveData, recognizeFaceExecutor } = require("../services/executor/executorServices");
const redis = require('../config/connecRedis');
const { trainFaceFromLocalImage, compareAndRemoveSimilarFace } = require('./executor/recognizeFaceServices');
const { time } = require('console');
const { type } = require('os');
const normalizePlate = (str) => (str || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
const MAIN_SERVER_URL = process.env.MAIN_SERVER_URL || 'https://smartpark.cellvany.id.vn';
const SCANNER_ORIGIN = process.env.SCANNER_ORIGIN || 'https://smartpark.cellvany.id.vn';

const recognizePlateDetachYolo = async (backImagePath) => {
    if (!backImagePath || !fs.existsSync(backImagePath)) return null;
    try {
        console.log('🔄 Đang thử nhận diện biển số bằng Local Detach service (Port 5000)...');
        const formData = new FormData();
        formData.append('image', fs.createReadStream(backImagePath));
        
        const yoloUrls = [
            'http://localhost:5000/detect',
            'http://127.0.0.1:5000/detect',
            'http://scanner_vision:5000/detect'
        ];
        for (const url of yoloUrls) {
            try {
                const res = await axios.post(url, formData, {
                    headers: formData.getHeaders(),
                    timeout: 5000
                });
                const detectedPlate = res.data?.plate || res.data?.DT?.plate;
                if (detectedPlate && detectedPlate !== 'unknown') {
                    const cleanedPlate = normalizePlate(detectedPlate);
                    const detectedVehicleType = res.data?.vehicle?.type || res.data?.DT?.vehicle?.type || 'Xe máy';
                    console.log(`✅ Detach Local 5000 (${url}) nhận diện THÀNH CÔNG biển số:`, detectedPlate, `[${detectedVehicleType}] -> Chuẩn hóa:`, cleanedPlate);
                    return {
                        plate: cleanedPlate || detectedPlate,
                        rawPlate: detectedPlate,
                        confidence: 0.9,
                        vehicle: { type: detectedVehicleType, score: 0.9 },
                        timestamp: new Date().toISOString()
                    };
                }
            } catch (err) {
                // Tiếp tục thử URL tiếp theo
            }
        }
    } catch (err) {
        console.log('⚠️ Lỗi Detach service Port 5000:', err.message);
    }
    return null;
};

const recognizePlate = async (req, res) => {
    try {
        // console.log('TOken from heaDEr: ', req.headers.authorization);

        let responseSaveFaceImage = {}  //kết quả lưu khuôn mặt (VÀO)
        let responseRecognizeFace = {}  //kết quả nhận diện     (RA)

        // Cách 1: Lấy IP từ request
        const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;

        // Cách 2: Lấy từ body nếu có clientId
        // const clientId = req.body.clientId || 'default';

        const key = `rfid:${clientIp}`;
        const cardData = req.body.cardData ? JSON.parse(req.body.cardData) : null;
        const rfidData = cardData ? JSON.stringify(cardData) : await redis.get(key);

        if (!rfidData) {
            return res.status(400).json({
                EM: 'Không tìm thấy dữ liệu RFID gần nhất từ client.',
                EC: -1,
                DT: []
            });
        }

        const { uid, mode } = JSON.parse(rfidData);

        // Chuẩn bị dữ liệu từ request
        const data = {
            uid, mode,
            frontImagePath: req.files['imageFront'] ? req.files['imageFront'][0].path : null,
            backImagePath: req.files['imageBack'] ? req.files['imageBack'][0].path : null
        };

        let dataDetached = [];
        let response = {};

        // BƯỚC 1: Ưu tiên số 1: Nhận diện biển số xe bằng Local Detach Service (Port 5000)
        console.log('🚀 [BƯỚC 1] Đang ưu tiên nhận diện bằng Local Detach Service (Port 5000)...');
        if (data.backImagePath) {
            const detachResult = await recognizePlateDetachYolo(data.backImagePath);
            if (detachResult) {
                dataDetached = [detachResult];
                response = { EC: 1, EM: "Cho phép xe vào", DT: { results: dataDetached } };
            }
        }

        // BƯỚC 2: Dự phòng (Fallback): Gọi Plate Recognizer Cloud API nếu Port 5000 chưa nhận diện được
        if (!dataDetached || dataDetached.length === 0) {
            console.log('🌐 [BƯỚC 2] Port 5000 chưa tìm thấy biển số. Chuyển sang Plate Recognizer Cloud API...');
            response = await recognizePlateExecutor(data);
            dataDetached = response?.DT?.results || [];

            if (dataDetached && dataDetached.length > 0) {
                console.log('✅ [PLATE RECOGNIZER CLOUD API] Nhận diện THÀNH CÔNG biển số:', dataDetached[0].plate);
            }
        }

        console.log('🚘 [LOG NHẬN DIỆN BIỂN SỐ XE]:', JSON.stringify({
            plate: dataDetached?.[0]?.plate || "Không nhận diện được biển số",
            confidence: dataDetached?.[0]?.confidence ? `${(dataDetached[0].confidence * 100).toFixed(1)}%` : "0%",
            vehicleType: dataDetached?.[0]?.vehicle?.type || "Unknown",
            allResults: dataDetached
        }, null, 2));

        // userInfo
        let userInfo = null;
        try {
            const resUser = await axios.post(`${MAIN_SERVER_URL}/api/user/infomation`, {
                userCode: data?.uid
            }, {
                headers: {
                    Origin: SCANNER_ORIGIN,
                    'Content-Type': 'application/json',
                    Authorization: req.headers.authorization
                }
            });
            userInfo = resUser?.data?.DT;
            console.log(`✅ [LOG THÔNG TIN NGƯỜI DÙNG TỪ ${MAIN_SERVER_URL}]:`, JSON.stringify(userInfo, null, 2));
        } catch (err) {
            console.log(`Chưa lấy được thông tin người dùng từ ${MAIN_SERVER_URL}:`, err.message);
        }

        /// luu vao redis
        const resultKey = `result:${uid}`;
        const resultData = {
            uid,
            mode,
            frontImagePath: data.frontImagePath,
            backImagePath: data.backImagePath,
            timestamp: new Date().toISOString(),
            data: dataDetached
        };

        const existingResult = await redis.get(resultKey);
        console.log('redis result tìm: ', existingResult);

        // data tra ve cho FE de load len UI
        const dataVehicleAndPeople = {
            vehicleInfo: dataDetached,
            userInfo: userInfo || "Khách vãng lai",
            timeIn: null,
            timeOut: null
        };

        // KIỂM TRA: Nếu quét không thành công / không có biển số -> KHÔNG LƯU REDIS, báo lỗi ra Toast
        if (!response || +response.EC !== 1 || !dataDetached || dataDetached.length === 0) {
            console.log('❌ Quét / Nhận diện biển số THẤT BẠI. Không lưu vào Redis!');
            return res.status(200).json({
                EM: response?.EM || "Không nhận diện được biển số xe. Vui lòng quét lại!",
                EC: -1,
                DT: {
                    uid,
                    mode,
                    dataUser: dataVehicleAndPeople
                }
            });
        }

        // IN
        if (data?.mode === "IN") {          // VÀO
            if (!existingResult) {   // xe VÀO Nếu chưa tồn tại mới lưu ( xe VÀO )
                // Kiểm tra xem có phải xe ô tô không (từ AI hoặc từ nút Switch Cổng Ô tô trên UI)
                const isCarSwitch = req.body.isCarMode === true || req.body.isCarMode === 'true';
                const vehicleTypeStr = (dataDetached[0]?.vehicle?.type || '').toLowerCase();
                const isCar = isCarSwitch || vehicleTypeStr.includes('car') || vehicleTypeStr.includes('ô tô') || vehicleTypeStr.includes('auto');

                if (!isCar) {
                    // đẩy ảnh để ghi nhớ khuôn mặt (Chỉ áp dụng cho Xe máy)
                    try {
                        if (data.frontImagePath) {
                            responseSaveFaceImage = await trainFaceFromLocalImage(data.frontImagePath);
                        }
                    } catch (err) {
                        console.log('Bỏ qua lưu khuôn mặt AWS:', err.message);
                        responseSaveFaceImage = { success: false, EC: 1, message: err.message };
                    }
                } else {
                    console.log('🚗 XE Ô TÔ: Bỏ qua train khuôn mặt AWS, chỉ lưu vết thẻ RFID + Biển số!');
                }

                // Lưu vào Redis trước (cần thiết cho flow xe RA sau này)
                await redis.set(resultKey, JSON.stringify(resultData), 'EX', 300);

                // KIỂM TRA BIỂN SỐ CÓ TRONG DB KHÔNG → Xác định KHÁCH VÃNG LAI hay NGƯỜI DÙNG ĐĂNG KÝ
                let isRegisteredVehicle = false;
                const detectedPlateRaw = dataDetached[0]?.plate || '';
                const rfidUserCode = userInfo?.userCode || '';
                try {
                    if (rfidUserCode) {
                        // Gọi endpoint mới lấy xe theo userCode của người quẹt thẻ RFID
                        const vehicleRes = await axios.get(`${MAIN_SERVER_URL}/api/user/vehicles-by-usercode?userCode=${encodeURIComponent(rfidUserCode)}`, {
                            headers: {
                                Origin: SCANNER_ORIGIN,
                                'Content-Type': 'application/json',
                                Authorization: req.headers.authorization
                            }
                        });
                        const vehiclesData = vehicleRes?.data?.DT || [];
                        const normalizedDetected = normalizePlate(detectedPlateRaw);

                        let vehiclePlates = [];
                        if (Array.isArray(vehiclesData)) {
                            vehiclesData.forEach(v => {
                                if (v.licensePlate || v.plate) {
                                    vehiclePlates.push(v.licensePlate || v.plate);
                                }
                                if (Array.isArray(v.vehicles)) {
                                    v.vehicles.forEach(subV => {
                                        if (subV.licensePlate || subV.plate) {
                                            vehiclePlates.push(subV.licensePlate || subV.plate);
                                        }
                                    });
                                }
                            });
                        }

                        if (vehiclePlates.length > 0) {
                            isRegisteredVehicle = vehiclePlates.some(p => normalizePlate(p) === normalizedDetected);
                        }

                        console.log(`🔍 Xe của user ${rfidUserCode}: ${vehiclePlates.length} xe (${vehiclePlates.join(', ')}). Biển ${detectedPlateRaw} (${normalizedDetected}): ${isRegisteredVehicle ? 'THÀNH CÔNG → Xe đăng ký' : 'Không khớp → Khách vãng lai'}`);
                    } else {
                        console.log(`⚠️ Thẻ RFID không liên kết với tài khoản nào trên Server (${MAIN_SERVER_URL}) ➔ Coi là KHÁCH VÃNG LAI`);
                        isRegisteredVehicle = false;
                    }
                } catch (err) {
                    console.log('Chưa kiểm tra được biển số trong DB:', err.message);
                    // Nếu lỗi hoặc không check được → mặc định coi là KHÁCH VÃNG LAI để KHÔNG trừ tiền ví
                    isRegisteredVehicle = false;
                }

                if (!isRegisteredVehicle) {
                    // KHÁCH VÃNG LAI: biển số không đăng ký dưới tài khoản này
                    console.log(`👤 KHÁCH VÃNG LAI - Biển số ${detectedPlateRaw} không thuộc xe đăng ký của user ${rfidUserCode} ➔ KHÔNG TRỪ TIỀN VÍ!`);
                    
                    // Cập nhật lại Redis đánh dấu đây là lượt VÀO của Khách vãng lai (xoá userInfo khỏi Redis)
                    const guestResultData = {
                        ...resultData,
                        isGuest: true,
                        dataVehicleAndPeople: {
                            ...dataVehicleAndPeople,
                            userInfo: null
                        }
                    };
                    await redis.set(resultKey, JSON.stringify(guestResultData), 'EX', 300);

                    return res.status(200).json({
                        EM: "KHÁCH VÃNG LAI - Vui lòng thu tiền mặt / quét mã QR và BẤM NÚT CHO XE VÀO ở trạm!",
                        EC: 1,
                        DT: {
                            isGuest: true,
                            requireManualConfirm: true,
                            detachedPlate: detectedPlateRaw,
                            dataUser: { ...dataVehicleAndPeople, userInfo: null }
                        }
                    });
                }

                // NGƯỜI DÙNG ĐĂNG KÝ → tiếp tục xử lý

                // KIỂM TRA GÓI GIỮ XE THÀNH VIÊN (activePackage)
                const activePkg = userInfo?.activePackage;
                const isPkgActive = activePkg &&
                                    (activePkg.status === 'ACTIVE' || activePkg.status === 'APPROVED') &&
                                    new Date(activePkg.expiresAt) >= new Date();

                let responseDeduct = null;
                if (isPkgActive) {
                    console.log(`🎫 THÀNH VIÊN ĐÃ ĐĂNG KÝ GÓI GIỮ XE: ${activePkg.packageName || 'Gói xe tháng'} (Hiệu lực đến ${new Date(activePkg.expiresAt).toLocaleDateString('vi-VN')}) ➔ MIỄN PHÍ GỬI XE!`);
                } else {
                    try {
                        responseDeduct = await axios.post(`${MAIN_SERVER_URL}/api/user/deductEwallet`, {
                            userCode: userInfo?.userCode || data?.uid,
                            amount: 4000
                        }, {
                            headers: {
                                Origin: SCANNER_ORIGIN,
                                'Content-Type': 'application/json',
                                Authorization: req.headers.authorization
                            }
                        });
                        console.log('💰 deductEwallet response:', responseDeduct?.status, JSON.stringify(responseDeduct?.data));
                    } catch (err) {
                        console.log('Chưa trừ tiền ví điện tử:', err.message);
                    }
                }

                dataVehicleAndPeople.timeIn = response?.DT?.rawResponse?.timestamp || new Date().toISOString();
                dataVehicleAndPeople.type = 'IN';
                dataVehicleAndPeople.stationId = req.body.stationCode;
                dataVehicleAndPeople.cost = isPkgActive ? 0 : 4000;
                dataVehicleAndPeople.paymentMethod = isPkgActive ? (activePkg?.packageName || 'Gói xe thành viên') : 'Ví điện tử';
                dataVehicleAndPeople.packageName = isPkgActive ? (activePkg?.packageName || 'Gói xe thành viên') : null;

                // Lấy tên bãi đỗ xe từ API theo stationCode/stationId
                try {
                    const parkingLotRes = await axios.get(`${MAIN_SERVER_URL}/api/parking-lot/${encodeURIComponent(dataVehicleAndPeople.stationId)}`, {
                        headers: {
                            Origin: SCANNER_ORIGIN,
                            'Content-Type': 'application/json',
                            Authorization: req.headers.authorization
                        }
                    });
                    const parkingLot = parkingLotRes?.data?.DT || parkingLotRes?.data;
                    dataVehicleAndPeople.parkingLotName = parkingLot?.description || parkingLot?.name || parkingLot?.parkingLotName || `Bãi đỗ ${dataVehicleAndPeople.stationId}`;
                    console.log('🏢 Tên bãi đỗ:', dataVehicleAndPeople.parkingLotName);
                } catch (err) {
                    console.log('Chưa lấy được tên bãi đỗ xe:', err.message);
                    dataVehicleAndPeople.parkingLotName = `Bãi đỗ ${dataVehicleAndPeople.stationId || 'chính'}`;
                }



                // LƯU LỊCH SỬ VÀO
                try {
                    await axios.post(`${MAIN_SERVER_URL}/api/employee/handleSaveInOutHistory/`, {
                        userData: dataVehicleAndPeople
                    }, {
                        headers: {
                            Origin: SCANNER_ORIGIN,
                            'Content-Type': 'application/json',
                            Authorization: req.headers.authorization
                        }
                    });
                } catch (err) {
                    console.log(`Chưa lưu lịch sử xe vào (${MAIN_SERVER_URL}):`, err.message);
                }

                // GỬI THÔNG BÁO TỚI NGƯỜI DÙNG QUA server_notification (Port 3001)
                if (userInfo && (userInfo.userCode || userInfo.userId)) {
                    const notiUrls = ['http://server_notification:3001/api/notifications', 'http://localhost:3001/api/notifications'];
                    const targetUserCode = userInfo.userCode || String(userInfo.userId);
                    for (const notiUrl of notiUrls) {
                        try {
                            await axios.post(notiUrl, {
                                userId: targetUserCode,
                                mirrorUserId: String(userInfo.userId),
                                title: 'Xe vào bãi thành công',
                                message: `Xe (${dataDetached[0]?.plate || ''}) đã vào bãi thành công lúc ${new Date().toLocaleTimeString('vi-VN')}`,
                                type: 'PARKING_IN'
                            }, { timeout: 3000 });
                            console.log('🔔 [SERVER NOTIFICATION] Đã gửi thông báo XE VÀO cho userCode/userId:', targetUserCode);
                            break;
                        } catch (notiErr) {
                            console.log('❌ Gửi notification thất bại:', notiUrl, notiErr.message);
                        }
                    }
                }

                return res.status(200).json({
                    EM: 'Xe vào bãi thành công!',
                    EC: 1,
                    DT: {
                        uid,
                        mode,
                        isSavingFaceSuccess: responseSaveFaceImage?.success || null,
                        dataUser: {
                            ...dataVehicleAndPeople,
                            userInfo: userInfo
                        }
                    }
                });

            } else {
                return res.status(200).json({
                    EM: "Đã tồn tại db trong redis trong trường hợp mode IN",
                    EC: -1,
                    DT: {

                    }
                });
            }

        } else if (data?.mode === "OUT") {  // RA
            console.log('chạy vào OUT');
            if (existingResult !== null) {
                // xe RA
                const parsedData = JSON.parse(existingResult);

                // Kiểm tra loại xe (từ AI hoặc từ nút Switch Cổng Ô tô trên UI)
                const isCarSwitch = req.body.isCarMode === true || req.body.isCarMode === 'true';
                const vehicleTypeStr = (dataDetached[0]?.vehicle?.type || '').toLowerCase();
                const savedVehicleType = (parsedData?.dataVehicleAndPeople?.vehicleInfo?.[0]?.vehicle?.type || '').toLowerCase();
                const isCar = isCarSwitch || vehicleTypeStr.includes('car') || vehicleTypeStr.includes('ô tô') || vehicleTypeStr.includes('auto') ||
                              savedVehicleType.includes('car') || savedVehicleType.includes('ô tô') || savedVehicleType.includes('auto');

                if (!isCar) {
                    // Đối với Xe máy: Bắt buộc so sánh khuôn mặt lúc RA
                    responseRecognizeFace = await compareAndRemoveSimilarFace(data.frontImagePath);
                    if (+responseRecognizeFace.EC !== 1) {
                        return res.status(200).json({
                            EM: responseRecognizeFace.message,
                            EC: responseRecognizeFace.EC,
                            DT: {}
                        });
                    }
                    console.log('is responseRecognizeFace success: ', responseRecognizeFace);
                } else {
                    console.log('🚗 XE Ô TÔ: Bỏ qua kiểm tra khuôn mặt khi xe RA, xác nhận theo Thẻ RFID + Biển số xe!');
                }

                console.log('data already exist:', parsedData);

                const existedPlate = parsedData.data[0].plate;
                let detachedPlate = dataDetached[0].plate;

                console.log('biển đã có trong db: ', existedPlate, '. biển mới quét: ', detachedPlate);

                dataVehicleAndPeople.timeOut = response?.DT?.rawResponse?.timestamp || null
                dataVehicleAndPeople.type = 'OUT'
                dataVehicleAndPeople.stationId = req.body.stationCode

                if (parsedData.isGuest) {
                    dataVehicleAndPeople.userInfo = null;
                    console.log('👤 LƯỢT XE RA CỦA KHÁCH VÃNG LAI (Không gửi thông báo ví thành viên)');
                }

                if (normalizePlate(existedPlate) === normalizePlate(detachedPlate)) {   //khớp biển (bỏ qua dấu gạch -, chấm ., khoảng trắng)
                    // sau nay co the co them nhan dien khuon mat o trong day
                    let dataFace = {
                        faceBeforeURL: parsedData.frontImagePath,
                        faceNowURL: response?.DT?.frontImagePath
                    }
                    // let responseRecognizeFace = recognizeFaceExecutor(dataFace)
                    // xóa db trong redis vì đã ra
                    await redis.del(resultKey);
                    try {
                        await axios.post(`${MAIN_SERVER_URL}/api/employee/handleSaveInOutHistory/`, {
                            userData: dataVehicleAndPeople
                        }, {
                            headers: {
                                Origin: SCANNER_ORIGIN,
                                'Content-Type': 'application/json',
                                Authorization: req.headers.authorization
                            }
                        });
                    } catch (err) {
                        console.log(`Chưa lưu lịch sử xe ra (${MAIN_SERVER_URL}):`, err.message);
                    }



                    // GỬI THÔNG BÁO TỚI NGƯỜI DÙNG QUA server_notification (Port 3001)
                    if (userInfo && (userInfo.userCode || userInfo.userId)) {
                        const notiUrls = ['http://server_notification:3001/api/notifications', 'http://localhost:3001/api/notifications'];
                        const targetUserCode = userInfo.userCode || String(userInfo.userId);
                        for (const notiUrl of notiUrls) {
                            try {
                                await axios.post(notiUrl, {
                                    userId: targetUserCode,
                                    mirrorUserId: String(userInfo.userId),
                                    title: 'Xe ra khỏi bãi thành công',
                                    message: `Xe (${detachedPlate || existedPlate || ''}) đã rời bãi xe thành công lúc ${new Date().toLocaleTimeString('vi-VN')}`,
                                    type: 'PARKING_OUT'
                                }, { timeout: 3000 });
                                console.log('🔔 [SERVER NOTIFICATION] Đã gửi thông báo XE RA cho userCode/userId:', targetUserCode);
                                break;
                            } catch (notiErr) { }
                        }
                    }

                    return res.status(200).json({
                        EM: "Cho phép xe ra!",
                        EC: 1,
                        DT: {
                            existedPlate,
                            detachedPlate,
                            dataUser: dataVehicleAndPeople,
                            userInfo: userInfo
                        }
                    });
                } else {    //ko khớp biển
                    return res.status(200).json({
                        EM: `Biển số không khớp! Biển cũ trong bãi: ${existedPlate}, biển mới quét: ${detachedPlate}`,
                        EC: -1,
                        DT: {
                            existedPlate,
                            detachedPlate,
                            dataUser: dataVehicleAndPeople,
                            userInfo: userInfo
                        }
                    });
                }

            } else {
                console.log('❌ Thẻ/Xe chưa có lượt VÀO trong Redis (hoặc xe đã ra rồi)!');
                const detachedPlate = dataDetached[0]?.plate || '';
                return res.status(200).json({
                    EM: "🔴 Thẻ chưa có dữ liệu quẹt VÀO trong bãi (hoặc xe đã ra khỏi bãi trước đó)! Vui lòng kiểm tra lại.",
                    EC: -1,
                    DT: {
                        detachedPlate,
                        dataUser: dataVehicleAndPeople,
                        userInfo: null
                    }
                });
            }
        } else {
            console.log('UNKNOW MODE');
            return res.status(500).json({
                EM: "Internal server error!",
                EC: -1,
                DT: {

                }
            });
        }


        if (response && +response.EC === 1) {
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: {
                    ...response.DT,
                    uid,
                    mode,
                    isSavingFaceSuccess: responseSaveFaceImage?.success || null,// có lưu ảnh khuôn mặt thành công ko (dành cho trg hợp vào)
                    isTheSamePerson: responseRecognizeFace?.success || null,     // có nhận diện là cùng 1 người ko (dành cho trường hợp ra),
                    dataUser: dataVehicleAndPeople,
                }
            });
        } else {
            return res.status(200).json({
                EM: response?.EM || "Không thể nhận diện biển số!",
                EC: response?.EC || -1,
                DT: {
                    ...response?.DT,
                    uid,
                    mode,
                    isSavingFaceSuccess: responseSaveFaceImage?.success || null,
                    isTheSamePerson: responseRecognizeFace?.success || null
                }
            });
        }
    } catch (error) {
        console.log('Error at recognizePlate in controller: ', error);
        return res.status(500).json({
            EM: 'Error at recognizePlate',
            EC: -1,
            DT: []
        });
    }
};

module.exports = { recognizePlate };
