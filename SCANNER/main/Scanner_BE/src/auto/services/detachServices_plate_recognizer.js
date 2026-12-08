const axios = require('axios');
const fs = require('fs');
const crypto = require('crypto');
const FormData = require('form-data');
const { recognizePlateExecutor } = require("../services/executor/executorServices");
const { lookupParkingSession: lookupServerParkingSession, saveParkingSession: saveServerParkingSession } = require('../../services/scannerParkingSessionApi');
const { getLatestRfidData } = require('../../config/sockerConfig');
const { trainFaceFromLocalImage, compareAndRemoveSimilarFace, checkCollectionExists, checkOrCreateCollection } = require('./executor/recognizeFaceServices');
const { time, log } = require('console');
const { type, userInfo } = require('os');
const { convertLicensePlateFormat } = require('../utils/convertImage');
const { uploadParkingImages } = require('./parkingImageStorage');
const MAIN_SERVER_URL = process.env.MAIN_SERVER_URL || 'https://smartpark.cellvany.id.vn';
const SCANNER_ORIGIN = process.env.SCANNER_ORIGIN || 'https://smartpark.cellvany.id.vn';
const PLATE_READER_URL = process.env.PLATE_READER_URL || 'http://localhost:5000';
const recentAutomaticRequests = new Map();

const getStationSessionRedisKey = (stationCode, sessionId) =>
    `bgx:station:${encodeURIComponent(String(stationCode || 'unknown'))}:auto:session:${encodeURIComponent(String(sessionId || 'unknown'))}`;

const lookupAutoParkingSession = async (stationCode, licensePlate) => {
    return { record: await lookupServerParkingSession({ flow: 'auto', stationCode, vehicleKey: licensePlate }) };
};
const saveAutoParkingSession = async (stationCode, licensePlate, session) => {
    return saveServerParkingSession({ flow: 'auto', stationCode, vehicleKey: licensePlate, session });
};

const hasActiveParkingPackage = (userInfo) => {
    const activePackage = userInfo?.userData?.activePackage;
    if (!activePackage) return false;
    const validStatus = ['ACTIVE', 'APPROVED', 'CANCELLED', 'CANCELED'].includes(String(activePackage.status || '').toUpperCase());
    const expiresAt = activePackage.expiresAt ? new Date(activePackage.expiresAt) : null;
    return validStatus && expiresAt instanceof Date && !Number.isNaN(expiresAt.getTime()) && expiresAt >= new Date();
};

const recognizePlate2 = async (req, res) => {
    try {
        console.log('🚗 === START recognizePlate2 (Fully Automated) ===');
        console.log('req.body:', req.body);

        const authHeader = req.headers.authorization || (process.env.SCANNER_TOKEN ? (process.env.SCANNER_TOKEN.startsWith('Bearer ') ? process.env.SCANNER_TOKEN : `Bearer ${process.env.SCANNER_TOKEN}`) : undefined);
        const commonHeaders = {
            Origin: SCANNER_ORIGIN,
            'Content-Type': 'application/json',
            ...(authHeader ? { Authorization: authHeader } : {}),
            Cookie: req.headers.cookie || ''
        };

        // ============================================
        // BƯỚC 1: NHẬN DIỆN BIỂN SỐ
        // ============================================
        const data = {
            frontImagePath: req.files['imageFront'] ? req.files['imageFront'][0].path : null,
            backImagePath: req.files['imageBack'] ? req.files['imageBack'][0].path : null
        };

        const captureDataString = req.body.data;
        const dataFromFe = JSON.parse(captureDataString);
        if (!data.frontImagePath) {
            return res.status(400).json({
                EM: 'Missing plate-camera image for automatic event verification',
                EC: -1,
                DT: []
            });
        }

        // recognize-plate luôn xác nhận biển số bằng Scanner_Detect_plate_v8 (port 5000) hoặc Scanner_auto_detect (port 8000).
        let plateFromUpdateScan = '';
        try {
            const urlsToTry = [
                PLATE_READER_URL ? `${PLATE_READER_URL.replace(/\/$/, '')}/detect` : null,
                'http://localhost:5000/detect',
                'http://localhost:5000/detect',
                'http://localhost:8000/detect'
            ].filter((u, i, arr) => u && arr.indexOf(u) === i);

            let plateResponse = null;

            for (const url of urlsToTry) {
                try {
                    const plateForm = new FormData();
                    plateForm.append('image', fs.createReadStream(data.frontImagePath));
                    plateResponse = await axios.post(url, plateForm, {
                        headers: plateForm.getHeaders(),
                        timeout: 15000,
                        maxBodyLength: Infinity
                    });
                    const resPlate = String(plateResponse?.data?.plate || '').trim().toLowerCase();
                    if (+plateResponse?.data?.EC === 1 && resPlate && !['unknown', 'unknow'].includes(resPlate)) {
                        break;
                    }
                } catch (e) {
                    // Thử url tiếp theo
                }
            }

            const detectedPlateStr = String(plateResponse?.data?.plate || '').trim().toLowerCase();
            if (+plateResponse?.data?.EC === 1 && detectedPlateStr && !['unknown', 'unknow'].includes(detectedPlateStr)) {
                plateFromUpdateScan = convertLicensePlateFormat(plateResponse.data.plate);
                console.log(`Plate reader detected plate: ${plateFromUpdateScan}`);
            } else {
                return res.status(200).json({
                    EM: 'Không nhận diện được biển số',
                    EC: -1,
                    DT: plateResponse?.data || []
                });
            }
        } catch (plateServiceError) {
            console.error('Plate reader connection failed:', plateServiceError.message);
            return res.status(502).json({
                EM: 'Unable to connect to plate reader',
                EC: -1,
                DT: []
            });
        }

        // ============================================
        // BƯỚC 2: TÌM USER QUA BIỂN SỐ
        // ============================================
        console.log('🔍 Tìm thông tin user qua biển số...');
        // console.log('data from FE:', dataFromFe);

        const licensePlate = convertLicensePlateFormat(plateFromUpdateScan);
        const isValidPlate = licensePlate &&
            !['unknown', 'unknow'].includes(licensePlate) &&
            licensePlate.length >= 6 && licensePlate.length <= 12 &&
            /^[0-9]{2}[a-z0-9]{1,3}[0-9]{3,6}$/i.test(licensePlate);

        if (!isValidPlate) {
            console.log(`❌ Biển số "${licensePlate}" (gốc: "${dataFromFe?.plateNumber}") không hợp lệ, dừng xử lý.`);
            return res.status(200).json({
                EM: `Biển số không hợp lệ: ${dataFromFe?.plateNumber || licensePlate || 'unknown'}`,
                EC: -1,
                DT: []
            });
        }
        const stationCode = dataFromFe?.stationaryId;
        // Chỉ dedupe sau khi plate reader đã xác nhận ảnh; tránh một lần đọc lỗi
        // hoặc khuôn mặt bị nhận nhầm chiếm khóa "unknown" của cả trạm.
        const preliminaryKey = `${licensePlate}-${stationCode}`;
        const previousRequestAt = recentAutomaticRequests.get(preliminaryKey) || 0;
        if (Date.now() - previousRequestAt < 10000) {
            console.log(`Duplicate automatic event ignored: ${preliminaryKey}`);
            return res.status(200).json({
                EM: 'Duplicate automatic event ignored',
                EC: 2,
                DT: { duplicate: true, licensePlate }
            });
        }
        recentAutomaticRequests.set(preliminaryKey, Date.now());

        let uid = `${licensePlate}-${stationCode}`;
        let userInfo = null;

        try {
            const userResponse = await axios.post(`${MAIN_SERVER_URL}/api/user/findByLicensePlate`, {
                licensePlate: licensePlate
            }, {
                headers: commonHeaders
            });

            // console.log('response: ', userResponse);

            if (userResponse?.data?.EC === 1 && userResponse.data.DT) {
                userInfo = userResponse.data.DT;
                console.log('✅ Tìm thấy user, userData:', userInfo);
            } else {
                console.log('⚠️ Không tìm thấy user - Khách vãng lai');
            }
        } catch (error) {
            console.log('⚠️ findByLicensePlate (không tìm thấy hoặc chưa login / 401):', error.message, '-> Coi là Khách vãng lai');
            userInfo = null;
        }

        // ============================================
        // BƯỚC 3: XÁC ĐỊNH VÀO/RA QUA API SERVER (Redis trung tâm)
        // ============================================
        const { record: existingSession } = await lookupAutoParkingSession(stationCode, licensePlate);
        const isActiveSession = Boolean(
            existingSession && !['COMPLETED', 'PROCESSED'].includes(String(existingSession.status || '').toUpperCase())
        );
        const sessionId = isActiveSession
            ? (existingSession.sessionId || `${stationCode}-${licensePlate}-${Date.now()}`)
            : crypto.randomUUID();
        const sessionRedisKey = getStationSessionRedisKey(stationCode, sessionId);
        const direction = isActiveSession ? 'out' : 'in';
        let imageS3Paths = null;
        if (!isActiveSession) {
            imageS3Paths = await uploadParkingImages({
                files: {
                    imageFront: req.files?.imageFront?.[0],
                    imageBack: req.files?.imageBack?.[0]
                },
                stationCode,
                licensePlate,
                sessionId,
                direction: 'in',
                flow: 'auto'
            });
        }

        if (isActiveSession) {
            // ========== RA (XE RA CỬA) ==========
            console.log('🔴 === XỬ LÝ XE RA ===');
            console.log('existing server session:', existingSession);
            const recordData = { ...existingSession, sessionId };
            console.log(`📋 Thông tin xe VÀO lúc: ${recordData.timeIn}`);

            // Data chung để trả về frontend
            const dataVehicleAndPeople = {
                vehicleInfo: licensePlate,
                userInfo: userInfo || "Khách vãng lai",
                licensePlate: licensePlate,
                timeIn: recordData.timeIn,
                timeOut: null,
                stationId: stationCode
            };

            // RA.1: Tạo collection ID duy nhất = ngày + uid (chuẩn hóa)
            const today = new Date();
            const dateStr = `${String(today.getDate()).padStart(2, '0')}-${String(today.getMonth() + 1).padStart(2, '0')}-${today.getFullYear()}`;

            // Collection ID = "DD-MM-YYYY_biển-trạm" (VD: "23-10-2025_78f114581-M001")
            // const collectionId = `${dateStr}_${uid}`.replace(/[^a-zA-Z0-9_.-]/g, '_');
            // console.log(`📁 Collection ID: "${collectionId}"`);

            const collectionId = recordData?.collectionId;

            // RA.2: So sánh khuôn mặt với collection này (nếu có)
            console.log(`👤 So sánh khuôn mặt với collection "${collectionId}"...`);
            let responseRecognizeFace = { EC: 0, success: false };
            try {
                if (collectionId && data.backImagePath) {
                    responseRecognizeFace = await compareAndRemoveSimilarFace(data.backImagePath, 90, collectionId);
                    console.log(`👤 Nhận diện mặt: ${responseRecognizeFace.EC === 1 ? 'KHỚP ✅' : 'KHÔNG KHỚP / BỎ QUA ⚠️'}`);
                }
            } catch (faceError) {
                console.log('⚠️ Bỏ qua so sánh khuôn mặt (tiếp tục đối soát biển số):', faceError.message);
            }

            // RA.3: So sánh biển số
            const existedPlate = recordData.licensePlate;
            console.log(`🚗 So sánh biển: VÀO="${existedPlate}" vs RA="${licensePlate}"`);

            if (convertLicensePlateFormat(existedPlate) !== convertLicensePlateFormat(licensePlate)) {
                console.log('❌ BIỂN SỐ KHÔNG KHỚP!');
                return res.status(200).json({
                    EM: "Biển số không khớp!",
                    EC: -1,
                    DT: {
                        mode: 'OUT',
                        existedPlate,
                        detectedPlate: licensePlate,
                        plateMatch: false
                    }
                });
            }
            console.log('✅ Biển số khớp!');

            imageS3Paths = await uploadParkingImages({
                files: {
                    imageFront: req.files?.imageFront?.[0],
                    imageBack: req.files?.imageBack?.[0]
                },
                stationCode,
                licensePlate,
                sessionId,
                direction: 'out',
                flow: 'auto'
            });

            // RA.4: Tính thời gian đỗ xe
            const parsedTimeIn = recordData.timeIn ? new Date(recordData.timeIn) : null;
            const hasValidTimeIn = parsedTimeIn instanceof Date && !Number.isNaN(parsedTimeIn.getTime());
            const timeOut = new Date();
            const hours = hasValidTimeIn ? Math.max(1, Math.ceil((timeOut - parsedTimeIn) / (1000 * 60 * 60))) : 0;
            const parkingFee = 4000; // ✅ Phí cố định 4000 VND

            console.log(`⏱️ Thời gian đỗ: ${hours} giờ - Phí: ${parkingFee} VNĐ`);

            // RA.5: Phi da duoc xu ly mot lan khi xe VAO. Xe RA khong tru tien.
            console.log('💰 Xe RA - Không trừ tiền (đã thanh toán khi xe vào)');

            // RA.6: Giữ bản ghi phiên và đánh dấu đã xử lý để tra soát.
            recordData.status = 'COMPLETED';
            recordData.processedAt = timeOut.toISOString();
            recordData.timeOut = timeOut.toISOString();
            recordData.outFrontImagePath = imageS3Paths.frontImagePath;
            recordData.outBackImagePath = imageS3Paths.backImagePath;
            await saveAutoParkingSession(stationCode, licensePlate, recordData);
            console.log(`✅ Đánh dấu phiên đã hoàn tất trên Redis của Server: ${sessionRedisKey}`);

            // RA.7: Face đã được xóa khỏi collection bởi compareAndRemoveSimilarFace
            console.log(`🗑️ Face đã được xóa khỏi collection "${collectionId}"`);

            // RA.8: Cập nhật số chỗ đỗ (tăng)
            console.log('📊 Cập nhật số chỗ đỗ (tăng)...');
            try {
                await axios.post(`${MAIN_SERVER_URL}/api/parking-lot/change-slot`, {
                    parkingLotId: stationCode,
                    type: 'OUT'
                }, {
                    headers: commonHeaders
                });
                console.log('📊 Cập nhật slot: Thành công ✅');
            } catch (slotError) {
                console.log('⚠️ Không cập nhật được slot (bỏ qua để xe tiếp tục ra):', slotError.message);
            }

            // RA.9: Lưu lịch sử RA
            dataVehicleAndPeople.timeOut = timeOut.toISOString();
            dataVehicleAndPeople.type = 'OUT';
            dataVehicleAndPeople.userCode = userInfo ? userInfo?.userData?.userCode : null;

            console.log('📝 Lưu lịch sử RA...');
            try {
                const historyResponse = await axios.post(`${MAIN_SERVER_URL}/api/employee/handleSaveInOutHistory/`, {
                    licensePlate: licensePlate,
                    userCode: userInfo ? userInfo?.userData?.userCode : `${licensePlate}`,
                    timeIn: recordData.timeIn,
                    timeOut: timeOut.toISOString(),
                    type: 'OUT',
                    stationId: stationCode,
                    userInfo: userInfo || "Khách vãng lai",
                    parkingDuration: `${hours} giờ`,
                    parkingFee: parkingFee,
                    ref: recordData.sessionId
                }, {
                    headers: commonHeaders
                });
                console.log('📝 Response lưu lịch sử:', historyResponse.data);
                if (historyResponse.data?.EC !== 1) {
                    console.log('⚠️ Lưu lịch sử thất bại ❌ (vẫn cho xe ra)');
                } else {
                    console.log('📝 Lưu lịch sử: Thành công ✅');
                }
            } catch (historyError) {
                console.log('⚠️ Không lưu được lịch sử:', historyError.message, '(vẫn cho xe ra)');
            }

            console.log('🟢 === XE RA THÀNH CÔNG ===');
            if (!userInfo) {
                return res.status(200).json({
                    EM: "Cho phép xe ra!",
                    EC: 2,
                    DT: {
                        mode: 'OUT',
                        licensePlate,
                        uid: recordData.uid,
                        // userInfo: dataVehicleAndPeople.userInfo,
                        timeIn: recordData.timeIn,
                        timeOut: timeOut.toISOString(),
                        parkingDuration: `${hours} giờ`,
                        totalFee: recordData.amountPaid ?? parkingFee,
                        parkingFee: recordData.amountPaid ?? parkingFee,
                        paymentMethod: recordData.paymentMethod || 'Tiền mặt / QR',
                        // isTheSamePerson: responseRecognizeFace.success,
                        plateMatch: true,
                        faceMatch: true,
                        // dataUser: dataVehicleAndPeople
                    }
                });
            }
            return res.status(200).json({
                EM: "Cho phép xe ra!",
                EC: 1,
                DT: {
                    mode: 'OUT',
                    licensePlate,
                    uid: recordData.uid,
                    userInfo: dataVehicleAndPeople.userInfo,
                    timeIn: recordData.timeIn,
                    timeOut: timeOut.toISOString(),
                    parkingDuration: `${hours} giờ`,
                    totalFee: recordData.amountPaid ?? parkingFee,
                    parkingFee: recordData.amountPaid ?? parkingFee,
                    paymentMethod: recordData.paymentMethod || 'Ví điện tử',
                    isTheSamePerson: responseRecognizeFace.success,
                    plateMatch: true,
                    faceMatch: true,
                    dataUser: dataVehicleAndPeople
                }
            });

        } else {
            // ========== VÀO (XE VÀO CỬA) ==========
            console.log('🔵 === XỬ LÝ XE VÀO ===');

            // Data chung để trả về frontend
            const dataVehicleAndPeople = {
                vehicleInfo: licensePlate,
                userInfo: userInfo || "Khách vãng lai",
                licensePlate: licensePlate,
                timeIn: null,
                timeOut: null,
                stationId: stationCode
            };

            // VÀO.1: Tạo collection ID duy nhất = ngày + uid (chuẩn hóa)
            const today = new Date();
            const dateStr = `${String(today.getDate()).padStart(2, '0')}-${String(today.getMonth() + 1).padStart(2, '0')}-${today.getFullYear()}`;

            // Collection ID = "DD-MM-YYYY_biển-trạm" (VD: "23-10-2025_78f114581-M001")
            const collectionId = `${dateStr}_${uid}`.replace(/[^a-zA-Z0-9_.-]/g, '_');
            console.log(`📁 Collection ID: "${collectionId}"`);

            // VÀO.2: Tạo collection và lưu khuôn mặt vào (nếu có ảnh và có mặt)
            console.log(`👤 Tạo collection "${collectionId}" và lưu khuôn mặt...`);
            let responseSaveFaceImage = { success: false };
            try {
                if (data.backImagePath || data.frontImagePath) {
                    await checkOrCreateCollection(collectionId);
                    const imageToTrain = data.backImagePath || data.frontImagePath;
                    responseSaveFaceImage = await trainFaceFromLocalImage(imageToTrain, collectionId);
                    if (!responseSaveFaceImage?.success && data.frontImagePath && data.frontImagePath !== imageToTrain) {
                        responseSaveFaceImage = await trainFaceFromLocalImage(data.frontImagePath, collectionId);
                    }
                    console.log(`👤 Lưu khuôn mặt: ${responseSaveFaceImage?.success ? 'Thành công ✅' : 'Không có khuôn mặt rõ (bỏ qua để xe tiếp tục vào)'}`);
                }
            } catch (faceError) {
                console.log('⚠️ Bỏ qua lưu khuôn mặt AWS:', faceError.message);
                responseSaveFaceImage = { success: false, message: faceError.message };
            }

            // VÀO.3: Lưu thông tin vào Redis
            const timeInNow = new Date().toISOString();
            const vehicleData = {
                licensePlate,
                uid,
                sessionId,
                flow: 'auto',
                status: 'IN_PROGRESS',
                userCode: userInfo ? userInfo?.userData?.userCode : "KHACH VANG LAI",
                timeIn: timeInNow,
                frontImagePath: imageS3Paths.frontImagePath,
                backImagePath: imageS3Paths.backImagePath,
                plateData: licensePlate,
                stationCode,
                collectionId
            };

            await saveAutoParkingSession(stationCode, licensePlate, vehicleData);
            console.log(`💾 Lưu phiên vào Redis của Server theo trạm: ${sessionRedisKey}`);

            // VÀO.4: Trừ tiền nếu có user
            let responseDeduct = { status: 200 };
            console.log('userCode');

            const isPackageActive = hasActiveParkingPackage(userInfo);
            if (userInfo && !isPackageActive) {
                console.log('💰 Trừ tiền vào cửa (4000 VNĐ)...');
                try {
                    responseDeduct = await axios.post(`${MAIN_SERVER_URL}/api/user/deductEwallet`, {
                        userCode: userInfo?.userData?.userCode,
                        amount: 4000
                    }, {
                        headers: commonHeaders
                    });
                    console.log(`💰 Trừ tiền: ${responseDeduct.status === 200 ? 'Thành công ✅' : 'Thất bại ❌'}`);
                } catch (deductError) {
                    console.log('⚠️ Không trừ được tiền - Khách vãng lai hoặc lỗi');
                    responseDeduct.status = 400;
                }
            } else if (isPackageActive) {
                responseDeduct = { status: 200, packageUsed: true };
                console.log(`🎫 Gói hội viên đang hoạt động (${userInfo?.userData?.activePackage?.packageName || 'Gói giữ xe'}) - miễn phí lượt vào`);
            } else {
                console.log('⚠️ Khách vãng lai - Không trừ tiền');
            }

            vehicleData.amountPaid = isPackageActive ? 0 : 4000;
            vehicleData.paymentMethod = isPackageActive
                ? (userInfo?.userData?.activePackage?.packageName || 'Gói hội viên')
                : (userInfo ? 'Ví điện tử' : 'Tiền mặt / QR');
            await saveAutoParkingSession(stationCode, licensePlate, vehicleData);

            // VÀO.5: Cập nhật số chỗ đỗ (giảm)
            console.log('📊 Cập nhật số chỗ đỗ (giảm)...');
            try {
                await axios.post(`${MAIN_SERVER_URL}/api/parking-lot/change-slot`, {
                    parkingLotId: stationCode,
                    type: 'IN'
                }, {
                    headers: commonHeaders
                });
                console.log('📊 Cập nhật slot: Thành công ✅');
            } catch (slotError) {
                console.log('⚠️ Không cập nhật được slot (bỏ qua để xe tiếp tục vào):', slotError.message);
            }

            // VÀO.6: Lưu lịch sử VÀO
            dataVehicleAndPeople.timeIn = timeInNow;
            dataVehicleAndPeople.type = 'IN';
            dataVehicleAndPeople.userCode = userInfo ? userInfo?.userData?.userCode : null;

            console.log('📝 Lưu lịch sử VÀO...');
            try {
                const historyResponse = await axios.post(`${MAIN_SERVER_URL}/api/employee/handleSaveInOutHistory/`, {
                    licensePlate: licensePlate,
                    userCode: userInfo ? userInfo?.userData?.userCode : `${licensePlate}`,
                    timeIn: timeInNow,
                    timeOut: null,
                    type: 'IN',
                    stationId: stationCode,
                    userInfo: userInfo || "Khách vãng lai",
                    ref: sessionId
                }, {
                    headers: commonHeaders
                });
                console.log('📝 Response lưu lịch sử:', historyResponse.data);

                if (historyResponse.data?.EC !== 1) {
                    console.log('⚠️ Lưu lịch sử thất bại ❌ (vẫn cho xe vào)');
                } else {
                    console.log('📝 Lưu lịch sử: Thành công ✅');
                }
            } catch (historyError) {
                console.log('⚠️ Không lưu được lịch sử:', historyError.message, '(vẫn cho xe vào)');
            }

            console.log('🟢 === XE VÀO THÀNH CÔNG ===');
            if (!userInfo) {
                return res.status(200).json({
                    EM: responseDeduct.status === 200 ? "Xe vào thành công" : "Thanh toán thất bại",
                    EC: 3,
                    DT: {
                        mode: 'IN',
                        licensePlate,
                        uid,
                        userInfo: 'Khách vãng lai',
                        timeIn: timeInNow,
                        amount: 4000,
                        paymentMethod: 'Tiền mặt / QR',
                        // isSavingFaceSuccess: responseSaveFaceImage.success,
                        // deducted: responseDeduct.status === 200,
                        // amount: 4000,
                        // dataUser: dataVehicleAndPeople
                    }
                });
            }
            return res.status(200).json({
                EM: responseDeduct.status === 200 ? "Xe vào thành công" : "Thanh toán thất bại",
                EC: 1,
                DT: {
                    mode: 'IN',
                    licensePlate,
                    uid,
                    userInfo: dataVehicleAndPeople.userInfo,
                    timeIn: timeInNow,
                    isSavingFaceSuccess: responseSaveFaceImage.success,
                    deducted: responseDeduct.status === 200,
                    amount: isPackageActive ? 0 : 4000,
                    paymentMethod: vehicleData.paymentMethod,
                    packageName: isPackageActive ? userInfo?.userData?.activePackage?.packageName : null,
                    dataUser: dataVehicleAndPeople
                }
            });
        }
    } catch (error) {
        console.error('❌ Error at recognizePlate2:', error.message, {
            status: error.response?.status,
            response: error.response?.data,
        });
        return res.status(500).json({
            EM: 'Error at recognizePlate2',
            EC: -1,
            DT: { error: error.message }
        });
    }
};

const recognizePlate = async (req, res) => {
    try {
        // console.log('TOken from heaDEr: ', req.headers.authorization);

        let responseSaveFaceImage = {}  //kết quả lưu khuôn mặt (VÀO)
        let responseRecognizeFace = {}  //kết quả nhận diện     (RA)

        // Cách 1: Lấy IP từ request
        const rfidData = getLatestRfidData(req);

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
        // console.log('images: ', data);

        // Gọi hàm xử lý logic chính
        // console.log('data 1: ', data);

        let response = await recognizePlateExecutor(data);
        let dataDetached = response?.DT?.results
        console.log('response after detach: ', dataDetached, '.\n Response: ', response);

        // userInfo
        // Thay đổi từ params sang truyền userCode vào URL
        let userInfo = null;
        try {
            userInfo = await axios.post(`${MAIN_SERVER_URL}/api/user/infomation`, {
                userCode: data?.uid  // Gửi userCode trong body
            }, {
                headers: {
                    Origin: SCANNER_ORIGIN,
                    'Content-Type': 'application/json',
                    Authorization: req.headers.authorization,
                    Cookie: req.headers.cookie || ''
                }
            });
        } catch (err) {
            console.log('Chưa lấy được thông tin user:', err.message);
        }

        // console.log('userInfo found: ', userInfo?.data?.DT || "Khách vãng lai");


        // if (response.EC === -1) {
        //     return res.status(400).json({
        //         EM: response.EM,
        //         EC: response.EC,
        //         DT: {
        //             ...response.DT,
        //             uid,
        //             mode
        //         }
        //     });
        // }

        const stationCode = String(req.body.stationCode || 'unknown');
        const resultData = {    //data chuan bi de luu neu chua ton tai bien so trong reids
            uid,
            mode,
            sessionId: crypto.randomUUID(),
            status: 'IN_PROGRESS',
            frontImagePath: data.frontImagePath,
            backImagePath: data.backImagePath,
            timestamp: new Date().toISOString(),
            data: dataDetached
        };

        const existingResult = await lookupServerParkingSession({ flow: 'scan', stationCode, vehicleKey: uid });
        console.log('Server parking session found: ', existingResult);

        // data tra ve cho FE de load len UI
        const dataVehicleAndPeople = {
            vehicleInfo: dataDetached,
            userInfo: userInfo?.data?.DT || "Khách vãng lai",
            timeIn: null,
            timeOut: null
        }


        // IN
        if (data?.mode === "IN") {          // VÀO
            if (!existingResult) {   // xe VÀO Nếu chưa tồn tại mới lưu ( xe VÀO )
                console.log('data mới');
                // đẩy ảnh để ghi nhớ khuôn mặt
                responseSaveFaceImage = await trainFaceFromLocalImage(data.backImagePath)
                console.log('is responseSaveFaceImage success? : ', responseSaveFaceImage.success);

                if (responseSaveFaceImage.EC !== 1) {
                    return res.status(200).json({
                        EM: responseSaveFaceImage.message,
                        EC: -1,
                        DT: {
                            // dataVehicleAndPeople
                        }
                    });
                }
                await saveServerParkingSession({ flow: 'scan', stationCode, vehicleKey: uid, session: resultData });
                // console.log('responseSaveFaceImage: ', responseSaveFaceImage);

                // goi su kien tru tien o day
                let responseDeduct = { status: 400 };
                try {
                    responseDeduct = await axios.post(`${MAIN_SERVER_URL}/api/user/deductEwallet`, {
                        userCode: data?.uid,
                        amount: 4000
                    }, {
                        headers: {
                            Origin: SCANNER_ORIGIN,
                            'Content-Type': 'application/json',
                            Authorization: req.headers.authorization,
                            Cookie: req.headers.cookie || ''
                        }
                    });
                    console.log('response tru tien: ', responseDeduct?.status);
                } catch (deductErr) {
                    console.log('Không trừ được tiền (coi như khách vãng lai):', deductErr.message);
                }

                dataVehicleAndPeople.timeIn = response?.DT?.rawResponse?.timestamp || null
                dataVehicleAndPeople.type = 'IN'
                dataVehicleAndPeople.stationId = req.body.stationCode

                try {
                    const responseChangeCapacity = await axios.post(`${MAIN_SERVER_URL}/api/parking-lot/change-slot`, {
                        parkingLotId: dataVehicleAndPeople.stationId,
                        type: 'IN'
                    }, {
                        headers: {
                            Origin: SCANNER_ORIGIN,
                            'Content-Type': 'application/json',
                            Authorization: req.headers.authorization,
                            Cookie: req.headers.cookie || ''
                        }
                    });
                    console.log('status after change capacity VAO: ', responseChangeCapacity?.data);
                } catch (slotErr) {
                    console.log('Không đổi được slot VAO:', slotErr.message);
                }

                // KHÁCH VÃNG LAI
                if (responseDeduct.status !== 200) {
                    return res.status(200).json({
                        EM: "KHÁCH VÃNG LAI",
                        EC: 1,
                        DT: {}
                    });
                }
                console.log('log before save history: ', dataVehicleAndPeople);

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
                } catch (histErr) {
                    console.log('Không lưu được lịch sử VAO:', histErr.message);
                }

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
            if (existingResult) {
                // xe RA
                const parsedData = existingResult;

                //test nhan dien mat
                responseRecognizeFace = await compareAndRemoveSimilarFace(data.frontImagePath)
                if (+responseRecognizeFace.EC !== 1) {
                    return res.status(200).json({
                        EM: responseRecognizeFace.message,
                        EC: responseRecognizeFace.EC,
                        DT: {

                        }
                    });
                }
                console.log('is responseRecognizeFace success: ', responseRecognizeFace);

                //endtest

                console.log('data already exist:', parsedData);

                const existedPlate = parsedData.data[0].plate
                let detachedPlate = dataDetached[0].plate

                console.log('biển đã có trong db: ', existedPlate, '. biển mới quét: ', detachedPlate);

                // lay lich su vao tu db



                dataVehicleAndPeople.timeOut = response?.DT?.rawResponse?.timestamp || null
                dataVehicleAndPeople.type = 'OUT'
                dataVehicleAndPeople.stationId = req.body.stationCode

                if (convertLicensePlateFormat(existedPlate) === convertLicensePlateFormat(detachedPlate)) {   //khớp biển
                    // sau nay co the co them nhan dien khuon mat o trong day
                    let dataFace = {
                        faceBeforeURL: parsedData.frontImagePath,
                        faceNowURL: response?.DT?.frontImagePath
                    }
                    // let responseRecognizeFace = recognizeFaceExecutor(dataFace)
                    parsedData.status = 'COMPLETED';
                    parsedData.processedAt = new Date().toISOString();
                    await saveServerParkingSession({ flow: 'scan', stationCode, vehicleKey: uid, session: parsedData });
                    // LƯU LỊCH SỬ RA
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
                    } catch (histOutErr) {
                        console.log('Không lưu được lịch sử RA:', histOutErr.message);
                    }

                    try {
                        const responseChangeCapacity = await axios.post(`${MAIN_SERVER_URL}/api/parking-lot/change-slot`, {
                            parkingLotId: dataVehicleAndPeople.stationId,
                            type: 'OUT'
                        }, {
                            headers: {
                                Origin: SCANNER_ORIGIN,
                                'Content-Type': 'application/json',
                                Authorization: req.headers.authorization,
                                Cookie: req.headers.cookie || ''
                            }
                        });
                        console.log('status after change capacity RA: ', responseChangeCapacity?.data);
                    } catch (slotOutErr) {
                        console.log('Không đổi được slot RA:', slotOutErr.message);
                    }


                    return res.status(200).json({
                        EM: "Cho phép xe ra!",
                        EC: 1,
                        DT: {
                            existedPlate,
                            detachedPlate,
                        }
                    });
                } else {    //ko khớp biển
                    return res.status(200).json({
                        EM: "Biển số không khớp!",
                        EC: -1,
                        DT: {
                            existedPlate,
                            detachedPlate
                        }
                    });
                }

            } else {
                console.log('run Không tìm thấy dữ liệu thẻ đối với xe đang ra!');
                return res.status(200).json({
                    EM: "Không tìm thấy dữ liệu thẻ đối với xe đang ra!",
                    EC: -1,
                    DT: {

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
            return res.status(400).json({
                EM: response.EM,
                EC: response.EC,
                DT: {
                    ...response.DT,
                    uid,
                    mode,
                    isSavingFaceSuccess: responseSaveFaceImage?.success || null,// có lưu ảnh khuôn mặt thành công ko (dành cho trg hợp vào)
                    isTheSamePerson: responseRecognizeFace?.success || null     // có nhận diện là cùng 1 người ko (dành cho trường hợp ra)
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

// Keep the historical export name mapped to the current isolated Auto flow.
module.exports = { recognizePlate: recognizePlate2, recognizePlate2 };
