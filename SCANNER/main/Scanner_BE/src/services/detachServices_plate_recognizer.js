const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const { recognizePlateExecutor } = require("../services/executor/executorServices");
const crypto = require('crypto');
const { uploadParkingImages } = require('../auto/services/parkingImageStorage');
const { lookupParkingSession, saveParkingSession } = require('./scannerParkingSessionApi');
const { getLatestRfidData } = require('../config/sockerConfig');
const { trainFaceFromLocalImage, verifyExitFaces, compareAndRemoveSimilarFace, DEFAULT_SCAN_REGION } = require('./executor/recognizeFaceServices');
const { enqueueFaceCleanup } = require('./faceCleanupQueue');
const { time } = require('console');
const { type } = require('os');
const normalizePlate = (str) => (str || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
const DETACH_SERVICE_URL = process.env.DETACH_SERVICE_URL || 'http://localhost:5000';
const MAIN_SERVER_URL = process.env.MAIN_SERVER_URL || 'https://smartpark.cellvany.id.vn';
const SCANNER_ORIGIN = process.env.SCANNER_ORIGIN || 'https://smartpark.cellvany.id.vn';
const pendingScanExitConfirmations = new Map();
const PENDING_SCAN_CONFIRM_TTL_MS = 5 * 60 * 1000;

const cleanupExpiredScanConfirmations = () => {
    const now = Date.now();
    for (const [token, entry] of pendingScanExitConfirmations.entries()) {
        if (now - entry.createdAt > PENDING_SCAN_CONFIRM_TTL_MS) {
            pendingScanExitConfirmations.delete(token);
        }
    }
};

const runScanExitFaceCheck = async ({ imagePath, threshold, collectionId, region, parsedData }) => {
    if (typeof verifyExitFaces === 'function') {
        return verifyExitFaces({
            imagePath,
            similarityThreshold: threshold,
            collectionId,
            region,
            primaryFaceId: parsedData?.primaryFaceId || null,
            secondaryFaceIds: parsedData?.secondaryFaceIds || [],
            autoCleanupOnMatch: false,
        });
    }
    return compareAndRemoveSimilarFace(imagePath, threshold, collectionId, region);
};

async function finalizeScanExit({
    parsedData,
    existedPlate,
    detachedPlate,
    stationCode,
    uid,
    isCar,
    frontFile,
    backFile,
    dataVehicleAndPeople,
    userInfo,
    headers,
    faceMatchType = null,
}) {
    const completedSessionId = parsedData.sessionId || crypto.randomUUID();
    let outEvidence = {};
    try {
        outEvidence = await uploadParkingImages({
            files: {
                // Luồng Scan: imageBack là ảnh biển số, imageFront là ảnh khuôn mặt (ngược với quy ước của uploadParkingImages)
                imageFront: backFile,
                imageBack: frontFile,
            },
            stationCode,
            licensePlate: existedPlate,
            sessionId: completedSessionId,
            direction: 'out',
            flow: 'scan',
        });
    } catch (uploadErr) {
        console.error('⚠️ Không tải được ảnh lên AWS S3 (mode OUT):', uploadErr.message);
    }

    Object.assign(parsedData, {
        outFrontImagePath: outEvidence?.frontImagePath || null,
        outBackImagePath: outEvidence?.backImagePath || null,
        sessionId: completedSessionId,
        status: 'COMPLETED',
        processedAt: new Date().toISOString(),
    });
    dataVehicleAndPeople.ref = completedSessionId;

    await saveParkingSession({ flow: 'scan', stationCode, vehicleKey: uid, session: parsedData });
    if (parsedData.uid && parsedData.uid !== uid) {
        try {
            await saveParkingSession({ flow: 'scan', stationCode, vehicleKey: parsedData.uid, session: parsedData });
        } catch (eUidSave) {
            console.log('Xóa active session theo UID cũ:', eUidSave.message);
        }
    }
    if (detachedPlate) {
        try {
            await saveParkingSession({ flow: 'scan', stationCode, vehicleKey: detachedPlate, session: parsedData });
        } catch (ePlateSave) {
            console.log('Xóa active session theo biển số:', ePlateSave.message);
        }
    }

    // Đảm bảo xóa sạch toàn bộ mặt & collection qua hàng đợi bền vững (Cách 2)
    if (!isCar && parsedData?.collectionId) {
        const faceIdsToDelete = Array.isArray(parsedData.allFaceIds) && parsedData.allFaceIds.length > 0
            ? parsedData.allFaceIds
            : [parsedData.primaryFaceId, ...(parsedData.secondaryFaceIds || [])].filter(Boolean);
        enqueueFaceCleanup({
            collectionId: parsedData.collectionId,
            region: parsedData.collectionRegion || DEFAULT_SCAN_REGION,
            faceIds: faceIdsToDelete,
        });
    }

    try {
        await axios.post(`${MAIN_SERVER_URL}/api/employee/handleSaveInOutHistory/`, {
            userData: dataVehicleAndPeople,
        }, { headers });
    } catch (err) {
        console.log(`Chưa lưu lịch sử xe ra (${MAIN_SERVER_URL}):`, err.message);
    }

    return {
        EM: "Cho phép xe ra!",
        EC: 1,
        DT: {
            existedPlate,
            detachedPlate,
            ref: completedSessionId,
            sessionId: completedSessionId,
            matchType: faceMatchType,
            dataUser: dataVehicleAndPeople,
            userInfo,
        },
    };
}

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

        // BƯỚC 0: Nếu nhân viên bấm NHẬP THỦ CÔNG biển số từ giao diện:
        const manualPlate = req.body.manualPlate ? String(req.body.manualPlate).trim() : "";
        if (manualPlate) {
            console.log('✍️ [BƯỚC 0 - NHẬP THỦ CÔNG] Nhân viên nhập biển số:', manualPlate);
            const cleanPlate = manualPlate.toLowerCase().replace(/[^a-z0-9]/g, '');
            dataDetached = [{
                plate: cleanPlate,
                rawPlate: manualPlate.toUpperCase(),
                confidence: 1.0,
                vehicle: {
                    type: req.body.vehicleType || "Xe máy",
                    score: 1.0
                },
                timestamp: new Date().toISOString()
            }];
            response = { EC: 1, EM: "Cho phép xe vào", DT: { results: dataDetached } };
        } else {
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
        }

        console.log('🚘 [LOG NHẬN DIỆN BIỂN SỐ XE]:', JSON.stringify({
            plate: dataDetached?.[0]?.plate || "Không nhận diện được biển số",
            confidence: dataDetached?.[0]?.confidence ? `${(dataDetached[0].confidence * 100).toFixed(1)}%` : "0%",
            vehicleType: dataDetached?.[0]?.vehicle?.type || "Unknown",
            allResults: dataDetached
        }, null, 2));

        // userInfo từ thẻ RFID (cardOwnerUserInfo)
        let cardOwnerUserInfo = null;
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
            cardOwnerUserInfo = resUser?.data?.DT || null;
            userInfo = cardOwnerUserInfo;
            console.log(`✅ [THÔNG TIN NGƯỜI DÙNG TỪ ${MAIN_SERVER_URL}]:`, JSON.stringify(userInfo, null, 2));
        } catch (err) {
            console.log(`Chưa lấy được thông tin người dùng từ ${MAIN_SERVER_URL}:`, err.message);
        }

        // Chỉ tra cứu chủ xe theo biển số khi KHÔNG có tài khoản gắn trên thẻ và đang ở chế độ nhập thủ công (hoặc chế độ RA hỗ trợ)
        if (!cardOwnerUserInfo && (manualPlate || mode === 'OUT') && dataDetached?.[0]?.plate) {
            try {
                const resPlate = await axios.post(`${MAIN_SERVER_URL}/api/user/findByLicensePlate`, {
                    licensePlate: dataDetached[0].plate
                }, {
                    headers: {
                        Origin: SCANNER_ORIGIN,
                        'Content-Type': 'application/json',
                        Authorization: req.headers.authorization,
                        Cookie: req.headers.cookie || ''
                    }
                });
                if (resPlate?.data?.EC === 1 && resPlate?.data?.DT?.userData) {
                    userInfo = resPlate.data.DT.userData;
                    if (resPlate.data.DT.vehicleData) {
                        dataDetached[0].vehicleDetails = resPlate.data.DT.vehicleData;
                        dataDetached[0].vehicle = {
                            type: resPlate.data.DT.vehicleData.type || dataDetached[0].vehicle?.type || "Xe máy",
                            score: 1.0
                        };
                    }
                    console.log(`✅ [TÌM THẤY CHỦ XE THEO BIỂN SỐ]:`, userInfo.name, `(${userInfo.userCode})`);
                }
            } catch (errPlate) {
                console.log(`Không tìm thấy chủ xe theo biển số:`, errPlate.message);
            }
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
        // Fallback tra cứu session theo biển số xe nếu UID chưa tìm thấy (đặc biệt khi nhập thủ công)
        if (!existingResult && dataDetached?.[0]?.plate) {
            try {
                const byPlate = await lookupParkingSession({ flow: 'scan', stationCode, vehicleKey: dataDetached[0].plate });
                if (byPlate && (mode !== 'IN' || !['COMPLETED', 'PROCESSED'].includes(String(byPlate.status || '').toUpperCase()))) {
                    existingResult = byPlate;
                    console.log('✅ Tìm thấy session xe trong bãi theo BIỂN SỐ:', dataDetached[0].plate);
                }
            } catch (e) {
                console.log('Tra cứu session theo biển số:', e.message);
            }
        }

        // Nếu xe đang vào (IN) nhưng Redis báo đã tồn tại: đối soát lại với MongoDB
        // Nếu trên MongoDB xe đã ra khỏi bãi rồi (không có lượt IN nào đang mở) -> Cho xe vào bình thường!
        if (existingResult && mode === 'IN' && dataDetached?.[0]?.plate) {
            try {
                const checkMongo = await axios.post(`${MAIN_SERVER_URL}/api/employee/findActiveParkingByPlate`, {
                    licensePlate: dataDetached[0].plate
                }, {
                    headers: {
                        Origin: SCANNER_ORIGIN,
                        'Content-Type': 'application/json',
                        Authorization: req.headers.authorization,
                        Cookie: req.headers.cookie || ''
                    }
                });
                if (!checkMongo?.data?.DT) {
                    console.log(`🧹 Biển số ${dataDetached[0].plate} KHÔNG CÒN trong bãi theo MongoDB -> Xóa cờ tồn tại cũ để cho xe vào!`);
                    existingResult = null;
                }
            } catch (errMongoCheck) {
                console.log('Lỗi kiểm tra trạng thái xe trên MongoDB:', errMongoCheck.message);
            }
        }

        // Fallback tra cứu trực tiếp từ MongoDB qua endpoint nếu Redis không còn lưu
        if (!existingResult && mode === 'OUT' && dataDetached?.[0]?.plate) {
            try {
                const activeRes = await axios.post(`${MAIN_SERVER_URL}/api/employee/findActiveParkingByPlate`, {
                    licensePlate: dataDetached[0].plate
                }, {
                    headers: {
                        Origin: SCANNER_ORIGIN,
                        'Content-Type': 'application/json',
                        Authorization: req.headers.authorization,
                        Cookie: req.headers.cookie || ''
                    }
                });
                if (activeRes?.data?.EC === 1 && activeRes.data.DT) {
                    const activeData = activeRes.data.DT;
                    existingResult = {
                        sessionId: activeData.ref || crypto.randomUUID(),
                        ref: activeData.ref,
                        licensePlate: activeData.plate,
                        plate: activeData.plate,
                        stationCode: activeData.stationId || stationCode,
                        data: [{ plate: activeData.plate, vehicle: { type: activeData.vehicleType || 'Xe máy' } }],
                        dataVehicleAndPeople: {
                            vehicleInfo: [{ plate: activeData.plate, vehicle: { type: activeData.vehicleType || 'Xe máy' } }],
                            userInfo: activeData.userInfo || null
                        },
                        status: 'IN_PROGRESS'
                    };
                    if (activeData.userInfo && activeData.userInfo.userCode && activeData.userInfo.userCode !== 'Khách vãng lai') {
                        userInfo = activeData.userInfo;
                    }
                    console.log(`✅ [TÌM THẤY LƯỢT XE ĐANG GỬI TỪ MONGODB]:`, activeData.plate, 'ref:', existingResult.ref);
                }
            } catch (errActive) {
                console.log('Lỗi gọi findActiveParkingByPlate:', errActive.message);
            }
        }
        console.log('Server parking session found: ', existingResult);

        const isManual = Boolean(manualPlate || req.body.isManual === true || req.body.isManual === 'true');
        // data tra ve cho FE de load len UI
        const dataVehicleAndPeople = {
            vehicleInfo: dataDetached,
            userInfo: userInfo || "Khách vãng lai",
            timeIn: null,
            timeOut: null,
            stationId: stationCode,
            isManual: isManual,
            entryMethod: isManual ? "MANUAL" : "RFID"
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
                const detectedPlateRaw = dataDetached[0]?.plate || '';
                const normalizedDetected = normalizePlate(detectedPlateRaw);

                // KIỂM TRA CHẶT THẺ TÀI KHOẢN: Nếu thẻ gắn với tài khoản -> bắt buộc xe đi vào phải thuộc biển số đã đăng ký trên thẻ này
                let isRegisteredVehicle = false;
                if (cardOwnerUserInfo?.userCode) {
                    try {
                        const vehicleRes = await axios.get(`${MAIN_SERVER_URL}/api/user/vehicles-by-usercode?userCode=${encodeURIComponent(cardOwnerUserInfo.userCode)}`, {
                            headers: {
                                Origin: SCANNER_ORIGIN,
                                'Content-Type': 'application/json',
                                Authorization: req.headers.authorization,
                                Cookie: req.headers.cookie || ''
                            }
                        });
                        const vehiclesData = vehicleRes?.data?.DT || [];
                        const vehiclePlates = [];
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

                        isRegisteredVehicle = Boolean(
                            normalizedDetected &&
                            vehiclePlates.some(p => normalizePlate(p) === normalizedDetected)
                        );
                        console.log(`🔍 Xe của chủ thẻ ${cardOwnerUserInfo.userCode}: [${vehiclePlates.join(', ')}] vs biển quét ${detectedPlateRaw} -> ${isRegisteredVehicle ? 'HỢP LỆ ✅' : 'KHÔNG KHỚP ❌'}`);
                    } catch (err) {
                        console.log('⚠️ Lỗi kiểm tra danh sách xe của thẻ:', err.message);
                        isRegisteredVehicle = false;
                    }

                    if (!isRegisteredVehicle) {
                        return res.status(200).json({
                            EM: "Phương tiện chưa được đăng ký trên thẻ này",
                            EC: -1,
                            DT: {
                                blocked: true,
                                unregisteredForCard: true,
                                uid,
                                mode,
                                detachedPlate: detectedPlateRaw,
                                userCode: cardOwnerUserInfo.userCode,
                                dataUser: dataVehicleAndPeople
                            }
                        });
                    }
                } else {
                    isRegisteredVehicle = Boolean(isManual && dataDetached[0]?.vehicleDetails);
                    console.log(`⚠️ Thẻ RFID ${uid} không liên kết với tài khoản nào -> Xử lý ${isRegisteredVehicle ? 'theo biển thủ công' : 'Khách vãng lai'}`);
                }

                let inEvidence = {};
                try {
                    inEvidence = await uploadParkingImages({
                        files: {
                            // Luồng Scan: imageBack là ảnh biển số, imageFront là ảnh khuôn mặt
                            imageFront: req.files?.imageBack?.[0],
                            imageBack: req.files?.imageFront?.[0],
                        },
                        stationCode,
                        licensePlate: detectedPlateRaw || uid,
                        sessionId,
                        direction: 'in',
                        flow: 'scan',
                    });
                } catch (uploadErr) {
                    console.error('⚠️ Không tải được ảnh lên AWS S3 (mode IN):', uploadErr.message);
                }

                // Kiểm tra xem có phải xe ô tô không (từ AI hoặc từ nút Switch Cổng Ô tô trên UI)
                const isCarSwitch = req.body.isCarMode === true || req.body.isCarMode === 'true';
                const vehicleTypeStr = (dataDetached[0]?.vehicle?.type || '').toLowerCase();
                const isCar = isCarSwitch || vehicleTypeStr.includes('car') || vehicleTypeStr.includes('ô tô') || vehicleTypeStr.includes('auto');

                const today = new Date();
                const dateStr = `${String(today.getDate()).padStart(2, '0')}-${String(today.getMonth() + 1).padStart(2, '0')}-${today.getFullYear()}`;
                const collectionId = isCar
                    ? null
                    : `scan_${dateStr}_${uid}_${sessionId}`.replace(/[^a-zA-Z0-9_.-]/g, '_');
                const collectionRegion = isCar ? null : DEFAULT_SCAN_REGION;

                if (!isCar) {
                    // đẩy ảnh để ghi nhớ khuôn mặt vào collection riêng của phiên (hỗ trợ ra chéo Auto <-> Scan)
                    try {
                        if (data.frontImagePath) {
                            responseSaveFaceImage = await trainFaceFromLocalImage(data.frontImagePath, collectionId, collectionRegion);
                        }
                    } catch (err) {
                        console.log('Bỏ qua lưu khuôn mặt AWS:', err.message);
                        responseSaveFaceImage = { success: false, EC: 1, message: err.message };
                    }
                } else {
                    console.log('🚗 XE Ô TÔ: Bỏ qua train khuôn mặt AWS, chỉ lưu vết thẻ RFID + Biển số!');
                }

                Object.assign(resultData, inEvidence, {
                    sessionId,
                    status: 'IN_PROGRESS',
                    licensePlate: detectedPlateRaw,
                    plate: detectedPlateRaw,
                    timeIn: resultData.timestamp,
                    userCode: isRegisteredVehicle ? (userInfo?.userCode || null) : "GUEST_KHACH_VANGLAI",
                    isRegisteredUser: Boolean(isRegisteredVehicle),
                    isGuest: !isRegisteredVehicle,
                    isCar,
                    vehicleCategory: isCar ? 'car' : 'bike',
                    collectionId,
                    collectionRegion,
                    primaryFaceId: isCar ? null : (responseSaveFaceImage?.primaryFaceId || responseSaveFaceImage?.faceId || null),
                    secondaryFaceIds: isCar ? [] : (responseSaveFaceImage?.secondaryFaceIds || []),
                    allFaceIds: isCar ? [] : (responseSaveFaceImage?.allFaceIds || (responseSaveFaceImage?.faceId ? [responseSaveFaceImage.faceId] : [])),
                    faceCount: isCar ? 0 : (responseSaveFaceImage?.faceCount || (responseSaveFaceImage?.faceId ? 1 : 0)),
                });

                if (!isRegisteredVehicle) {
                    // KHÁCH VÃNG LAI (thẻ chưa gắn tài khoản)
                    console.log(`👤 KHÁCH VÃNG LAI (thẻ ${uid}) - Biển số ${detectedPlateRaw} ➔ Chờ thu tiền mặt / QR!`);

                    dataVehicleAndPeople.timeIn = resultData.timestamp;
                    dataVehicleAndPeople.type = 'IN';
                    dataVehicleAndPeople.ref = sessionId;
                    const guestResultData = {
                        ...resultData,
                        isGuest: true,
                        isRegisteredUser: false,
                        dataVehicleAndPeople: {
                            ...dataVehicleAndPeople,
                            userInfo: null
                        }
                    };
                    await saveParkingSession({ flow: 'scan', stationCode, vehicleKey: uid, session: guestResultData });
                    if (detectedPlateRaw) {
                        try {
                            await saveParkingSession({ flow: 'scan', stationCode, vehicleKey: detectedPlateRaw, session: guestResultData });
                        } catch (ePlateSave) {
                            console.log('Lưu session khách theo biển số:', ePlateSave.message);
                        }
                    }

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

                // Lưu session lên Server để cả Scan và Auto có thể tra cứu khi RA (theo UID thẻ và theo biển số)
                await saveParkingSession({ flow: 'scan', stationCode, vehicleKey: uid, session: resultData });
                if (detectedPlateRaw) {
                    try {
                        await saveParkingSession({ flow: 'scan', stationCode, vehicleKey: detectedPlateRaw, session: resultData });
                    } catch (ePlateSave) {
                        console.log('Lưu session theo biển số:', ePlateSave.message);
                    }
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
                        ref: sessionId,
                        sessionId,
                        isSavingFaceSuccess: responseSaveFaceImage?.success || null,
                        dataUser: {
                            ...dataVehicleAndPeople,
                            userInfo: userInfo
                        }
                    }
                });

            } else if (existingResult && (existingResult.isGuest || existingResult.dataVehicleAndPeople?.userInfo === "Khách vãng lai") && existingResult.status === 'IN_PROGRESS') {
                return res.status(200).json({
                    EM: "KHÁCH VÃNG LAI - Đang chờ bảo vệ thu tiền và bấm nút cho xe vào!",
                    EC: 1,
                    DT: {
                        isGuest: true,
                        requireManualConfirm: true,
                        sessionId: existingResult.sessionId,
                        ref: existingResult.ref || existingResult.sessionId,
                        detachedPlate: existingResult.licensePlate || existingResult.data?.[0]?.plate || (dataDetached?.[0]?.plate || ''),
                        dataUser: existingResult.dataVehicleAndPeople || { userInfo: null }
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

                // Kiểm tra loại xe (từ AI, từ session vào, hoặc từ nút Switch Cổng Ô tô trên UI)
                const isCarSwitch = req.body.isCarMode === true || req.body.isCarMode === 'true';
                const vehicleTypeStr = (dataDetached[0]?.vehicle?.type || '').toLowerCase();
                const savedVehicleType = (parsedData?.dataVehicleAndPeople?.vehicleInfo?.[0]?.vehicle?.type || parsedData?.vehicleTypes || '').toLowerCase();
                const isCar = isCarSwitch || Boolean(parsedData?.isCar) || parsedData?.vehicleCategory === 'car' ||
                              vehicleTypeStr.includes('car') || vehicleTypeStr.includes('ô tô') || vehicleTypeStr.includes('auto') ||
                              savedVehicleType.includes('car') || savedVehicleType.includes('ô tô') || savedVehicleType.includes('auto');

                // Khách vãng lai vào từ Auto (không có tài khoản / thẻ) không thể ra bằng cổng thẻ tự động
                const sessionUserCode = parsedData?.userCode || parsedData?.dataVehicleAndPeople?.userInfo?.userCode || '';
                const isSessionGuest = Boolean(
                    parsedData?.isGuest ||
                    ['KHACH VANG LAI', 'GUEST_KHACH_VANGLAI'].includes(String(sessionUserCode).toUpperCase())
                );
                if (!isManual && (parsedData?.flow === 'auto' || parsedData?.originFlow === 'auto') && isSessionGuest) {
                    return res.status(200).json({
                        EM: "Khách vãng lai vào bằng làn tự động không thể ra bằng thẻ!",
                        EC: -1,
                        DT: { blocked: true, uid, mode }
                    });
                }

                // Nếu phiên thuộc người dùng đã đăng ký và quẹt bằng thẻ gắn tài khoản khác -> chặn
                if (!isManual && !isSessionGuest && sessionUserCode && cardOwnerUserInfo?.userCode &&
                    String(cardOwnerUserInfo.userCode) !== String(sessionUserCode)) {
                    return res.status(200).json({
                        EM: "Thẻ không khớp với tài khoản đã đưa xe vào bãi!",
                        EC: -1,
                        DT: { blocked: true, uid, mode }
                    });
                }

                const existedPlate = parsedData?.data?.[0]?.plate || parsedData?.licensePlate || parsedData?.plate || '';
                let detachedPlate = dataDetached?.[0]?.plate || '';

                console.log('biển đã có trong db: ', existedPlate, '. biển mới quét: ', detachedPlate);

                dataVehicleAndPeople.timeOut = response?.DT?.rawResponse?.timestamp || null;
                dataVehicleAndPeople.type = 'OUT';
                dataVehicleAndPeople.stationId = req.body.stationCode;

                if (parsedData.isGuest) {
                    dataVehicleAndPeople.userInfo = null;
                    console.log('👤 LƯỢT XE RA CỦA KHÁCH VÃNG LAI (Không gửi thông báo ví thành viên)');
                }

                if (normalizePlate(existedPlate) !== normalizePlate(detachedPlate)) {
                    dataVehicleAndPeople.ref = parsedData?.sessionId || null;
                    return res.status(200).json({
                        EM: `Biển số không khớp! Biển cũ trong bãi: ${existedPlate}, biển mới quét: ${detachedPlate}`,
                        EC: -1,
                        DT: {
                            existedPlate,
                            detachedPlate,
                            ref: parsedData?.sessionId || null,
                            sessionId: parsedData?.sessionId || null,
                            dataUser: dataVehicleAndPeople,
                            userInfo: userInfo
                        }
                    });
                }

                let faceMatchType = null;
                if (!isCar) {
                    // Đối với Xe máy: Kiểm tra đa khuôn mặt (Chính vs Chính -> Chính vs Phụ -> Phụ vs Chính/Phụ)
                    const faceCollectionId = parsedData?.collectionId || undefined;
                    const faceCollectionRegion = parsedData?.collectionRegion || undefined;
                    const faceThreshold = (parsedData?.flow === 'auto' || parsedData?.originFlow === 'auto') ? 90 : 95;
                    try {
                        responseRecognizeFace = await runScanExitFaceCheck({
                            imagePath: data.frontImagePath,
                            threshold: faceThreshold,
                            collectionId: faceCollectionId,
                            region: faceCollectionRegion,
                            parsedData,
                        });
                    } catch (eFace) {
                        console.log('Lỗi khi so khớp mặt AWS:', eFace.message);
                        responseRecognizeFace = { EC: manualPlate ? 1 : -1, message: eFace.message };
                    }

                    const isWarningConfirm = +responseRecognizeFace?.EC === 2 || Boolean(responseRecognizeFace?.DT?.warningConfirm);
                    if (isWarningConfirm && !manualPlate) {
                        cleanupExpiredScanConfirmations();
                        const confirmToken = crypto.randomUUID();
                        const historyHeaders = {
                            Origin: SCANNER_ORIGIN,
                            'Content-Type': 'application/json',
                            Authorization: req.headers.authorization,
                            Cookie: req.headers.cookie || ''
                        };
                        pendingScanExitConfirmations.set(confirmToken, {
                            confirmToken,
                            parsedData,
                            existedPlate,
                            detachedPlate,
                            stationCode,
                            uid,
                            isCar,
                            frontFile: req.files?.imageFront?.[0] || null,
                            backFile: req.files?.imageBack?.[0] || null,
                            dataVehicleAndPeople,
                            userInfo,
                            headers: historyHeaders,
                            faceMatchType: responseRecognizeFace?.DT?.matchType || 'PRIMARY_TO_SECONDARY',
                            createdAt: Date.now(),
                        });

                        return res.status(200).json({
                            EM: responseRecognizeFace?.message || 'Cảnh báo: Người lái lúc ra khác với lúc vào. Vui lòng xác nhận cho xe ra!',
                            EC: 4,
                            DT: {
                                requireManualConfirm: true,
                                faceWarning: true,
                                confirmToken,
                                matchType: responseRecognizeFace?.DT?.matchType || 'PRIMARY_TO_SECONDARY',
                                similarity: responseRecognizeFace?.DT?.similarity || null,
                                existedPlate,
                                detachedPlate,
                                mode: 'OUT',
                                dataUser: dataVehicleAndPeople,
                                userInfo,
                            },
                        });
                    }

                    if (+responseRecognizeFace.EC !== 1 && +responseRecognizeFace.EC !== 2) {
                        if (manualPlate) {
                            console.log('⚠️ Nhập biển thủ công: Khuôn mặt không khớp nhưng cho phép nhân viên bảo vệ tiếp tục.');
                        } else {
                            return res.status(200).json({
                                EM: responseRecognizeFace.message || "Khuôn mặt lúc ra không khớp với lúc vào!",
                                EC: responseRecognizeFace.EC || -1,
                                DT: {}
                            });
                        }
                    }
                    faceMatchType = responseRecognizeFace?.DT?.matchType || 'PRIMARY_TO_PRIMARY';
                    console.log('is responseRecognizeFace success: ', responseRecognizeFace);
                } else {
                    console.log('🚗 XE Ô TÔ: Bỏ qua kiểm tra khuôn mặt khi xe RA, xác nhận theo Thẻ RFID + Biển số xe!');
                }

                const historyHeaders = {
                    Origin: SCANNER_ORIGIN,
                    'Content-Type': 'application/json',
                    Authorization: req.headers.authorization,
                    Cookie: req.headers.cookie || ''
                };
                const finalPayload = await finalizeScanExit({
                    parsedData,
                    existedPlate,
                    detachedPlate,
                    stationCode,
                    uid,
                    isCar,
                    frontFile: req.files?.imageFront?.[0],
                    backFile: req.files?.imageBack?.[0],
                    dataVehicleAndPeople,
                    userInfo,
                    headers: historyHeaders,
                    faceMatchType,
                });
                return res.status(200).json(finalPayload);

            } else {
                console.log('❌ Xe chưa có lượt VÀO trong hệ thống (hoặc xe đã ra rồi)!');
                const detachedPlate = dataDetached[0]?.plate || manualPlate || '';
                return res.status(200).json({
                    EM: `Không tìm thấy xe biển số "${manualPlate || detachedPlate}" đang gửi trong bãi đỗ!`,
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

const confirmScanExit = async (req, res) => {
    try {
        cleanupExpiredScanConfirmations();
        const { confirmToken, approve = true } = req.body || {};
        if (!confirmToken || !pendingScanExitConfirmations.has(confirmToken)) {
            return res.status(404).json({
                EC: -1,
                EM: 'Phiên xác nhận đã hết hạn hoặc không tồn tại.',
                DT: null,
            });
        }
        const pending = pendingScanExitConfirmations.get(confirmToken);
        pendingScanExitConfirmations.delete(confirmToken);

        if (!approve) {
            return res.status(200).json({
                EC: -1,
                EM: 'Bảo vệ đã chặn lượt xe ra do sai lệch khuôn mặt người điều khiển.',
                DT: { blocked: true, mode: 'OUT', existedPlate: pending.existedPlate },
            });
        }

        const payload = await finalizeScanExit(pending);
        return res.status(200).json(payload);
    } catch (error) {
        console.error('❌ Error at confirmScanExit:', error.message);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi khi xác nhận cho xe ra',
            DT: { error: error.message },
        });
    }
};

module.exports = { recognizePlate, confirmScanExit };
