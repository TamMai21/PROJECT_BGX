const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const { recognizePlateExecutor } = require("../services/executor/executorServices");
const crypto = require('crypto');
const { uploadParkingImages } = require('../auto/services/parkingImageStorage');
const { lookupParkingSession, saveParkingSession } = require('./scannerParkingSessionApi');
const { getLatestRfidData } = require('../config/sockerConfig');
const { trainFaceFromLocalImage, compareAndRemoveSimilarFace } = require('./executor/recognizeFaceServices');
const { time } = require('console');
const { type } = require('os');
const normalizePlate = (str) => (str || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
const DETACH_SERVICE_URL = process.env.DETACH_SERVICE_URL || 'http://localhost:5000';
const MAIN_SERVER_URL = process.env.MAIN_SERVER_URL || 'https://smartpark.cellvany.id.vn';
const SCANNER_ORIGIN = process.env.SCANNER_ORIGIN || 'https://smartpark.cellvany.id.vn';

const recognizePlateDetachYolo = async (backImagePath) => {
    if (!backImagePath || !fs.existsSync(backImagePath)) return null;
    const urlsToTry = [
        DETACH_SERVICE_URL ? `${DETACH_SERVICE_URL.replace(/\/$/, '')}/detect` : null,
        'http://localhost:5000/detect',
        'http://localhost:5000/detect'
    ].filter((u, i, arr) => u && arr.indexOf(u) === i);

    for (const url of urlsToTry) {
        try {
            console.log('🔄 Đang nhận diện biển số bằng Scanner_Detect_plate_v8:', url);
            const formData = new FormData();
            formData.append('image', fs.createReadStream(backImagePath));

            const res = await axios.post(url, formData, {
                headers: formData.getHeaders(),
                timeout: 15000
            });
            const detectedPlate = res.data?.plate || res.data?.DT?.plate;
            if (detectedPlate && detectedPlate !== 'unknown') {
                const cleanedPlate = normalizePlate(detectedPlate);
                const detectedVehicleType = res.data?.vehicle?.type || res.data?.DT?.vehicle?.type || 'Xe máy';
                const confidence = res.data?.vehicle?.score || res.data?.DT?.vehicle?.score || 0.9;
                console.log(`✅ Scanner_Detect_plate_v8 (${url}) nhận diện THÀNH CÔNG biển số:`, detectedPlate, `[${detectedVehicleType}] -> Chuẩn hóa:`, cleanedPlate);
                return {
                    plate: cleanedPlate || detectedPlate,
                    rawPlate: detectedPlate,
                    confidence,
                    vehicle: { type: detectedVehicleType, score: confidence },
                    timestamp: new Date().toISOString()
                };
            }
        } catch (err) {
            // thử tiếp url khác
        }
    }
    return null;
};

const recognizePlate = async (req, res) => {
    try {
        // console.log('TOken from heaDEr: ', req.headers.authorization);

        let responseSaveFaceImage = {}  //kết quả lưu khuôn mặt (VÀO)
        let responseRecognizeFace = {}  //kết quả nhận diện     (RA)

        // Cách 1: Lấy IP từ request
        const cardData = req.body.cardData
            ? (typeof req.body.cardData === 'string' ? JSON.parse(req.body.cardData) : req.body.cardData)
            : null;
        const rfidData = cardData || getLatestRfidData(req);

        if (!rfidData) {
            return res.status(400).json({
                EM: 'Không tìm thấy dữ liệu RFID gần nhất từ client.',
                EC: -1,
                DT: []
            });
        }

        const { uid, mode } = rfidData;

        // Chuẩn bị dữ liệu từ request
        const data = {
            uid, mode,
            frontImagePath: req.files['imageFront'] ? req.files['imageFront'][0].path : null,
            backImagePath: req.files['imageBack'] ? req.files['imageBack'][0].path : null
        };

        let dataDetached = [];
        let response = {};

        // BƯỚC 1: Ưu tiên số 1: Nhận diện biển số xe bằng Local Detach Service (Port 5000)
        console.log('🚀 [BƯỚC 1] Đang ưu tiên nhận diện bằng Scanner_Detect_plate_v8...');
        if (data.backImagePath) {
            const detachResult = await recognizePlateDetachYolo(data.backImagePath);
            if (detachResult) {
                dataDetached = [detachResult];
                response = { EC: 1, EM: "Cho phép xe vào", DT: { results: dataDetached } };
            }
        }

        // BƯỚC 2: Dự phòng (Fallback): Gọi Plate Recognizer Cloud API nếu Port 5000 chưa nhận diện được
        if (!dataDetached || dataDetached.length === 0) {
            console.log('🌐 [BƯỚC 2] Scanner_Detect_plate_v8 chưa tìm thấy biển số. Chuyển sang Plate Recognizer Cloud API...');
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
                    Authorization: req.headers.authorization,
                                Cookie: req.headers.cookie || ''
                }
            });
            userInfo = resUser?.data?.DT;
            console.log(`✅ [THÔNG TIN NGƯỜI DÙNG TỪ ${MAIN_SERVER_URL}]:`, JSON.stringify(userInfo, null, 2));
        } catch (err) {
            console.log(`Chưa lấy được thông tin người dùng từ ${MAIN_SERVER_URL}:`, err.message);
        }

        // Load and store scan sessions in the main server Redis via the internal API.
        const stationCode = String(req.body.stationCode || 'unknown');
        const resultData = {
            uid,
            mode,
            flow: 'scan',
            stationCode,
            frontImagePath: data.frontImagePath,
            backImagePath: data.backImagePath,
            timestamp: new Date().toISOString(),
            data: dataDetached
        };

        let existingResult = await lookupParkingSession({ flow: 'scan', stationCode, vehicleKey: uid });
        if (existingResult) {
            if (mode === 'IN' && ['COMPLETED', 'PROCESSED'].includes(String(existingResult.status || '').toUpperCase())) {
                existingResult = null;
            }
        }
        console.log('Server parking session found: ', existingResult);

        // data tra ve cho FE de load len UI
        const dataVehicleAndPeople = {
            vehicleInfo: dataDetached,
            userInfo: userInfo || "Khách vãng lai",
            timeIn: null,
            timeOut: null,
            stationId: stationCode
        };

        // KIỂM TRA: Nếu quét không thành công / không có biển số -> KHÔNG LƯU REDIS, báo lỗi ra Toast
        if (!response || +response.EC !== 1 || !dataDetached || dataDetached.length === 0) {
            console.log('❌ Quét / Nhận diện biển số THẤT BẠI. Không lưu session lên Server!');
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
                const sessionId = crypto.randomUUID();
                const inEvidence = await uploadParkingImages({
                    files: {
                        imageFront: req.files?.imageFront?.[0],
                        imageBack: req.files?.imageBack?.[0],
                    },
                    stationCode,
                    licensePlate: dataDetached[0]?.plate || uid,
                    sessionId,
                    direction: 'in',
                    flow: 'scan',
                });
                Object.assign(resultData, inEvidence, { sessionId, status: 'IN_PROGRESS' });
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

                // Lưu session lên Server trước để flow xe RA có thể tra cứu.
                await saveParkingSession({ flow: 'scan', stationCode, vehicleKey: uid, session: resultData });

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
                                Authorization: req.headers.authorization,
                                Cookie: req.headers.cookie || ''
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
                        console.log(`⚠️ Thẻ RFID không liên kết với tài khoản nào trên ${MAIN_SERVER_URL} ➔ Coi là KHÁCH VÃNG LAI`);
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
                    
                    // Cập nhật session trên Server và bỏ thông tin user của khách vãng lai.
                    const guestResultData = {
                        ...resultData,
                        isGuest: true,
                        dataVehicleAndPeople: {
                            ...dataVehicleAndPeople,
                            userInfo: null
                        }
                    };
                    dataVehicleAndPeople.timeIn = resultData.timestamp;
                    dataVehicleAndPeople.type = 'IN';
                    dataVehicleAndPeople.ref = sessionId;
                    guestResultData.sessionId = sessionId;
                    guestResultData.status = 'IN_PROGRESS';
                    guestResultData.dataVehicleAndPeople = { ...dataVehicleAndPeople, userInfo: null };
                    await saveParkingSession({ flow: 'scan', stationCode, vehicleKey: uid, session: guestResultData });

                    return res.status(200).json({
                        EM: "KHÁCH VÃNG LAI - Vui lòng thu tiền mặt / quét mã QR và BẤM NÚT CHO XE VÀO ở trạm!",
                        EC: 1,
                        DT: {
                            isGuest: true,
                            requireManualConfirm: true,
                            sessionId,
                            ref: sessionId,
                            detachedPlate: detectedPlateRaw,
                            dataUser: { ...dataVehicleAndPeople, userInfo: null }
                        }
                    });
                }

                // NGƯỜI DÙNG ĐĂNG KÝ → tiếp tục xử lý

                // KIỂM TRA GÓI GIỮ XE THÀNH VIÊN (activePackage)
                const activePkg = userInfo?.activePackage;
                const isPkgActive = activePkg &&
                                    ['ACTIVE', 'APPROVED', 'CANCELLED', 'CANCELED'].includes(String(activePkg.status || '').toUpperCase()) &&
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
                                Authorization: req.headers.authorization,
                                Cookie: req.headers.cookie || ''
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
                dataVehicleAndPeople.ref = sessionId;

                // Lấy tên bãi đỗ xe từ API theo stationCode/stationId
                try {
                    const parkingLotRes = await axios.get(`${MAIN_SERVER_URL}/api/parking-lot/${encodeURIComponent(dataVehicleAndPeople.stationId)}`, {
                        headers: {
                            Origin: SCANNER_ORIGIN,
                            'Content-Type': 'application/json',
                            Authorization: req.headers.authorization,
                                Cookie: req.headers.cookie || ''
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
                            Authorization: req.headers.authorization,
                                Cookie: req.headers.cookie || ''
                        }
                    });
                } catch (err) {
                    console.log(`Chưa lưu lịch sử xe vào (${MAIN_SERVER_URL}):`, err.message);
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
                const parsedData = existingResult;
                if (['COMPLETED', 'PROCESSED'].includes(String(parsedData.status || '').toUpperCase())) {
                    return res.status(200).json({ EM: 'Phiên xe này đã được xử lý ra trước đó.', EC: -1, DT: { ref: parsedData.sessionId } });
                }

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
                    const completedSessionId = parsedData.sessionId || crypto.randomUUID();
                    const outEvidence = await uploadParkingImages({
                        files: {
                            imageFront: req.files?.imageFront?.[0],
                            imageBack: req.files?.imageBack?.[0],
                        },
                        stationCode,
                        licensePlate: existedPlate,
                        sessionId: completedSessionId,
                        direction: 'out',
                        flow: 'scan',
                    });
                    Object.assign(parsedData, {
                        outFrontImagePath: outEvidence.frontImagePath,
                        outBackImagePath: outEvidence.backImagePath,
                        sessionId: completedSessionId,
                        status: 'COMPLETED',
                        processedAt: new Date().toISOString(),
                    });
                    dataVehicleAndPeople.ref = parsedData.sessionId;
                    await saveParkingSession({ flow: 'scan', stationCode, vehicleKey: uid, session: parsedData });

                    let dataFace = {
                        faceBeforeURL: parsedData.frontImagePath,
                        faceNowURL: response?.DT?.frontImagePath
                    }
                    // let responseRecognizeFace = recognizeFaceExecutor(dataFace)
                    try {
                        await axios.post(`${MAIN_SERVER_URL}/api/employee/handleSaveInOutHistory/`, {
                            userData: dataVehicleAndPeople
                        }, {
                            headers: {
                                Origin: SCANNER_ORIGIN,
                                'Content-Type': 'application/json',
                                Authorization: req.headers.authorization,
                                Cookie: req.headers.cookie || ''
                            }
                        });
                    } catch (err) {
                        console.log(`Chưa lưu lịch sử xe ra (${MAIN_SERVER_URL}):`, err.message);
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
