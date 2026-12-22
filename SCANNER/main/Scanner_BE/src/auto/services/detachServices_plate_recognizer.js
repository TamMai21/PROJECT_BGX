const axios = require('axios');
const fs = require('fs');
const crypto = require('crypto');
const FormData = require('form-data');
const { recognizePlateExecutor } = require("../services/executor/executorServices");
const { lookupParkingSession: lookupServerParkingSession, saveParkingSession: saveServerParkingSession } = require('../../services/scannerParkingSessionApi');
const { getLatestRfidData } = require('../../config/sockerConfig');
const { trainFaceFromLocalImage, verifyExitFaces, compareAndRemoveSimilarFace } = require('./executor/recognizeFaceServices');
const { enqueueFaceCleanup } = require('../../services/faceCleanupQueue');
const { time, log } = require('console');
const { type, userInfo } = require('os');
const { convertLicensePlateFormat } = require('../utils/convertImage');
const { uploadParkingImages } = require('./parkingImageStorage');
const MAIN_SERVER_URL = process.env.MAIN_SERVER_URL || 'https://smartpark.cellvany.id.vn';
const SCANNER_ORIGIN = process.env.SCANNER_ORIGIN || 'https://smartpark.cellvany.id.vn';
const PLATE_READER_URL = process.env.PLATE_READER_URL || 'http://localhost:5000';
const recentAutomaticRequests = new Map();
const inFlightAutomaticRequests = new Set();
const pendingAutoExitConfirmations = new Map();
const PENDING_CONFIRM_TTL_MS = 5 * 60 * 1000;

const _resetAutomaticRequestCache = () => {
    recentAutomaticRequests.clear();
    inFlightAutomaticRequests.clear();
    pendingAutoExitConfirmations.clear();
};

const cleanupExpiredConfirmations = () => {
    const now = Date.now();
    for (const [token, entry] of pendingAutoExitConfirmations.entries()) {
        if (now - entry.createdAt > PENDING_CONFIRM_TTL_MS) {
            pendingAutoExitConfirmations.delete(token);
        }
    }
};

const runAutoExitFaceCheck = async ({ imagePath, collectionId, region, recordData }) => {
    if (typeof verifyExitFaces === 'function') {
        return verifyExitFaces({
            imagePath,
            similarityThreshold: 90,
            collectionId,
            region,
            primaryFaceId: recordData?.primaryFaceId || null,
            secondaryFaceIds: recordData?.secondaryFaceIds || [],
            autoCleanupOnMatch: false,
        });
    }
    return compareAndRemoveSimilarFace(imagePath, 90, collectionId, region);
};

async function finalizeAutoExit({
    stationCode,
    licensePlate,
    recordData,
    userInfo,
    isCar,
    frontFile,
    backFile,
    commonHeaders,
    preliminaryKey,
    dataVehicleAndPeople,
    faceMatchType = null,
}) {
    const sessionId = recordData.sessionId;
    const sessionRedisKey = getStationSessionRedisKey(stationCode, sessionId);
    const collectionId = recordData?.collectionId;

    const imageS3Paths = await uploadParkingImages({
        files: {
            imageFront: frontFile,
            imageBack: backFile,
        },
        stationCode,
        licensePlate,
        sessionId,
        direction: 'out',
        flow: 'auto',
    });

    const parsedTimeIn = recordData.timeIn ? new Date(recordData.timeIn) : null;
    const hasValidTimeIn = parsedTimeIn instanceof Date && !Number.isNaN(parsedTimeIn.getTime());
    const timeOut = new Date();
    let hours = hasValidTimeIn ? Math.max(1, Math.ceil((timeOut - parsedTimeIn) / (1000 * 60 * 60))) : 0;
    let parkingDurationText = `${hours} giờ`;
    let parkingFee = 4000;

    if (!userInfo && isCar) {
        const carFee = calculateGuestCarFee(parsedTimeIn, timeOut);
        hours = carFee.durationHours;
        parkingDurationText = carFee.durationLabel;
        parkingFee = carFee.parkingFee;
        console.log(`🚗 Khách vãng lai Ô tô - Đỗ ${parkingDurationText} - Phí: ${parkingFee} VNĐ`);
    } else {
        console.log(`⏱️ Thời gian đỗ: ${hours} giờ - Phí: ${parkingFee} VNĐ`);
    }

    console.log('💰 Xe RA - Không trừ tiền (đã thanh toán khi xe vào)');

    recordData.status = 'COMPLETED';
    recordData.processedAt = timeOut.toISOString();
    recordData.timeOut = timeOut.toISOString();
    recordData.outFrontImagePath = imageS3Paths.frontImagePath;
    recordData.outBackImagePath = imageS3Paths.backImagePath;
    await saveAutoParkingSession(stationCode, licensePlate, recordData);
    console.log(`✅ Đánh dấu phiên đã hoàn tất trên Redis của Server: ${sessionRedisKey}`);

    // Đẩy vào hàng đợi bền vững để đảm bảo xóa sạch toàn bộ khuôn mặt & collection trên AWS (Cách 2)
    if (!isCar && collectionId) {
        const faceIdsToDelete = Array.isArray(recordData.allFaceIds) && recordData.allFaceIds.length > 0
            ? recordData.allFaceIds
            : [recordData.primaryFaceId, ...(recordData.secondaryFaceIds || [])].filter(Boolean);
        enqueueFaceCleanup({
            collectionId,
            region: recordData.collectionRegion || 'ap-southeast-1',
            faceIds: faceIdsToDelete,
        });
    }

    console.log('📊 Cập nhật số chỗ đỗ (tăng) & lưu lịch sử RA...');
    dataVehicleAndPeople.timeOut = timeOut.toISOString();
    dataVehicleAndPeople.type = 'OUT';
    dataVehicleAndPeople.userCode = userInfo ? userInfo?.userData?.userCode : null;

    await Promise.all([
        axios.post(`${MAIN_SERVER_URL}/api/parking-lot/change-slot`, {
            parkingLotId: stationCode,
            type: 'OUT',
        }, {
            headers: commonHeaders,
        }).then(() => {
            console.log('📊 Cập nhật slot: Thành công ✅');
        }).catch((slotError) => {
            console.log('⚠️ Không cập nhật được slot (bỏ qua để xe tiếp tục ra):', slotError.message);
        }),
        axios.post(`${MAIN_SERVER_URL}/api/employee/handleSaveInOutHistory/`, {
            licensePlate,
            userCode: userInfo ? userInfo?.userData?.userCode : `${licensePlate}`,
            timeIn: recordData.timeIn,
            timeOut: timeOut.toISOString(),
            type: 'OUT',
            stationId: stationCode,
            userInfo: userInfo || "Khách vãng lai",
            parkingDuration: parkingDurationText,
            parkingFee,
            ref: recordData.sessionId,
            exitMethod: 'AUTO',
            skipSlotUpdate: true,
        }, {
            headers: commonHeaders,
        }).then((historyResponse) => {
            console.log('📝 Response lưu lịch sử:', historyResponse.data);
        }).catch((historyError) => {
            console.log('⚠️ Không lưu được lịch sử:', historyError.message, '(vẫn cho xe ra)');
        }),
    ]);

    console.log('🟢 === XE RA THÀNH CÔNG ===');
    if (preliminaryKey) {
        recentAutomaticRequests.set(preliminaryKey, Date.now());
    }

    if (!userInfo) {
        const finalGuestFee = isCar ? parkingFee : (recordData.amountPaid ?? parkingFee);
        return {
            EM: "Cho phép xe ra!",
            EC: 2,
            DT: {
                mode: 'OUT',
                licensePlate,
                uid: recordData.uid,
                isCar,
                vehicleCategory: isCar ? 'car' : 'bike',
                timeIn: recordData.timeIn,
                timeOut: timeOut.toISOString(),
                parkingDuration: parkingDurationText,
                totalFee: finalGuestFee,
                parkingFee: finalGuestFee,
                amount: finalGuestFee,
                paymentMethod: recordData.paymentMethod || 'Tiền mặt / QR',
                plateMatch: true,
                faceMatch: isCar ? null : true,
                faceSkipped: isCar,
                matchType: faceMatchType,
            },
        };
    }

    return {
        EM: "Cho phép xe ra!",
        EC: 1,
        DT: {
            mode: 'OUT',
            licensePlate,
            uid: recordData.uid,
            isCar,
            vehicleCategory: isCar ? 'car' : 'bike',
            userInfo: dataVehicleAndPeople.userInfo,
            timeIn: recordData.timeIn,
            timeOut: timeOut.toISOString(),
            parkingDuration: parkingDurationText,
            totalFee: recordData.amountPaid ?? parkingFee,
            parkingFee: recordData.amountPaid ?? parkingFee,
            paymentMethod: recordData.paymentMethod || 'Ví điện tử',
            isTheSamePerson: isCar ? null : true,
            plateMatch: true,
            faceMatch: isCar ? null : true,
            faceSkipped: isCar,
            matchType: faceMatchType,
            dataUser: dataVehicleAndPeople,
        },
    };
}
// may tram, xem bien so co vaid voi chuan hoa ben server chinh ko
const isValidPlateFormat = (plate) => {
    const normalized = convertLicensePlateFormat(plate);
    return Boolean(
        normalized &&
        !['unknown', 'unknow'].includes(normalized) &&
        normalized.length >= 6 &&
        normalized.length <= 12 &&
        /^[0-9]{2}[a-z0-9]{1,3}[0-9]{3,6}$/i.test(normalized)
    );
};

const isCarTypeValue = (value) => /car|oto|ô\s*tô/i.test(String(value || ''));

const isCarVehicle = (dataFromFe, existingSession = null) => {
    const detections = Array.isArray(dataFromFe?.detections) ? dataFromFe.detections : [];
    const hasCarDetection = detections.some(
        (d) =>
            isCarTypeValue(d?.class_name) ||
            d?.class_id === 0 ||
            d?.class_id === 2 ||
            d?.class_id === '0' ||
            d?.class_id === '2'
    );
    return Boolean(
        hasCarDetection ||
        isCarTypeValue(dataFromFe?.vehicleTypes) ||
        isCarTypeValue(existingSession?.data?.[0]?.vehicle?.type) ||
        existingSession?.isCar === true ||
        existingSession?.vehicleCategory === 'car'
    );
};

const calculateGuestCarFee = (timeIn, timeOut = new Date()) => {
    const parsedIn = timeIn ? new Date(timeIn) : null;
    const parsedOut = timeOut instanceof Date ? timeOut : new Date(timeOut);
    if (!(parsedIn instanceof Date) || Number.isNaN(parsedIn.getTime()) || Number.isNaN(parsedOut.getTime())) {
        return { durationHours: 0, durationLabel: 'Dưới 4 giờ', parkingFee: 30000 };
    }
    const diffMs = Math.max(0, parsedOut.getTime() - parsedIn.getTime());
    const exactHours = diffMs / (1000 * 60 * 60);
    let parkingFee = 30000;
    if (exactHours < 4) {
        parkingFee = 30000;
    } else if (exactHours <= 8) {
        parkingFee = 60000;
    } else if (exactHours <= 24) {
        parkingFee = 100000;
    } else {
        const extraHours = Math.ceil(exactHours - 24);
        parkingFee = 100000 + extraHours * 5000;
    }
    const totalMinutes = Math.max(1, Math.round(diffMs / (1000 * 60)));
    const durationLabel = totalMinutes < 60
        ? `${totalMinutes} phút`
        : `${Math.floor(totalMinutes / 60)} giờ ${totalMinutes % 60} phút`;
    return { durationHours: Math.max(1, Math.ceil(exactHours)), durationLabel, parkingFee };
};

const isActiveRedisAutoSession = (record) => Boolean(
    record &&
    !['COMPLETED', 'PROCESSED'].includes(String(record.status || '').toUpperCase()) &&
    (record.collectionId || record.isCar === true || record.vehicleCategory === 'car') &&
    !String(record.sessionId || '').startsWith('mongo-')
);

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
        const stationCode = dataFromFe?.stationaryId;
        const isCarFromFe = isCarVehicle(dataFromFe);
        if (!data.frontImagePath) {
            return res.status(400).json({
                EM: 'Missing plate-camera image for automatic event verification',
                EC: -1,
                DT: []
            });
        }
        if (!data.backImagePath && !isCarFromFe) {
            return res.status(200).json({
                EM: 'Thiếu ảnh khuôn mặt từ camera khuôn mặt!',
                EC: -1,
                DT: { blocked: true, faceMatch: false }
            });
        }

        const fePlate = convertLicensePlateFormat(dataFromFe?.plateNumber);
        const hasValidFePlate = isValidPlateFormat(fePlate);

        // Xác nhận biển số bằng OCR server CHỈ KHI FE chưa đọc được biển số hợp lệ (tránh chạy OCR 2 lần liên tiếp cùng ảnh)
        let bePlate = '';
        let plateResponse = null;
        if (!hasValidFePlate) {
            try {
                const urlsToTry = [
                    PLATE_READER_URL ? `${PLATE_READER_URL.replace(/\/$/, '')}/detect` : null,
                    'http://localhost:5000/detect',
                    'http://localhost:8000/detect'
                ].filter((u, i, arr) => u && arr.indexOf(u) === i);

                for (const url of urlsToTry) {
                    try {
                        const plateForm = new FormData();
                        plateForm.append('image', fs.createReadStream(data.frontImagePath));
                        plateResponse = await axios.post(url, plateForm, {
                            headers: plateForm.getHeaders(),
                            timeout: 8000,
                            maxBodyLength: Infinity
                        });
                        const resPlate = String(plateResponse?.data?.plate || '').trim().toLowerCase();
                        if (+plateResponse?.data?.EC === 1 && resPlate && !['unknown', 'unknow'].includes(resPlate)) {
                            bePlate = convertLicensePlateFormat(plateResponse.data.plate);
                            break;
                        }
                    } catch (e) {
                        // Thử url tiếp theo
                    }
                }
            } catch (plateServiceError) {
                console.error('Plate reader connection failed:', plateServiceError.message);
                return res.status(502).json({
                    EM: 'Unable to connect to plate reader',
                    EC: -1,
                    DT: []
                });
            }
        }

        const hasValidBePlate = isValidPlateFormat(bePlate);
        if (!hasValidFePlate && !hasValidBePlate) {
            return res.status(200).json({
                EM: 'Không nhận diện được biển số',
                EC: -1,
                DT: plateResponse?.data || []
            });
        }

        // ============================================
        // BƯỚC 2: ĐỐI CHIẾU BIỂN SỐ & TRA CỨU REDIS
        // ============================================
        let licensePlate = hasValidFePlate ? fePlate : bePlate;
        let { record: existingSession } = await lookupAutoParkingSession(stationCode, licensePlate);
        let isActiveSession = isActiveRedisAutoSession(existingSession);

        // Nếu FE (port 8000) và BE (port 5000) đọc lệch nhau 1-2 ký tự, kiểm tra xem biển nào đang có phiên hoạt động trong Redis
        if (hasValidFePlate && hasValidBePlate && fePlate !== bePlate) {
            console.log(`⚠️ OCR lệch giữa FE ("${fePlate}") và BE ("${bePlate}") — kiểm tra phiên trong Redis...`);
            if (!isActiveSession) {
                const { record: beSession } = await lookupAutoParkingSession(stationCode, bePlate);
                if (isActiveRedisAutoSession(beSession)) {
                    licensePlate = bePlate;
                    existingSession = beSession;
                    isActiveSession = true;
                    console.log(`✅ Khớp phiên Redis theo BE plate: "${bePlate}"`);
                }
            } else {
                console.log(`✅ Khớp phiên Redis theo FE plate: "${fePlate}"`);
            }
        }

        console.log(`Plate resolved: "${licensePlate}" (FE="${fePlate || '-'}", BE="${bePlate || '-'}", inRedis=${isActiveSession})`);

        const preliminaryKey = `${licensePlate}-${stationCode}`;
        const previousRequestAt = recentAutomaticRequests.get(preliminaryKey) || 0;
        if (inFlightAutomaticRequests.has(preliminaryKey) || (Date.now() - previousRequestAt < 10000)) {
            console.log(`Duplicate automatic event ignored: ${preliminaryKey}`);
            return res.status(200).json({
                EM: 'Duplicate automatic event ignored',
                EC: 0,
                DT: { duplicate: true, licensePlate }
            });
        }
        inFlightAutomaticRequests.add(preliminaryKey);

        try {
            console.log('🔍 Tìm thông tin user qua biển số...');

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

            const isCar = isCarVehicle(dataFromFe, existingSession) || isCarTypeValue(plateResponse?.data?.vehicle_type);

            // ============================================
            // BƯỚC 3: XÁC ĐỊNH VÀO/RA QUA REDIS
            // ============================================
            const sessionId = isActiveSession
                ? (existingSession.sessionId || `${stationCode}-${licensePlate}-${Date.now()}`)
                : crypto.randomUUID();
            const sessionRedisKey = getStationSessionRedisKey(stationCode, sessionId);
            let imageS3Paths = null;

            if (isActiveSession) {
                // ========== RA (XE RA CỬA) ==========
                console.log('🔴 === XỬ LÝ XE RA ===');
                console.log('existing server session:', existingSession);
                const recordData = {
                    ...existingSession,
                    sessionId,
                    timeIn: existingSession.timeIn || existingSession.timestamp || existingSession?.dataVehicleAndPeople?.timeIn || null
                };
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

                // RA.1: Kiểm tra biển số trước để tránh gọi AWS nếu lệch biển
                const existedPlate = recordData.licensePlate || recordData.plate || recordData?.data?.[0]?.plate || '';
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

                const collectionId = recordData?.collectionId;
                let faceMatchType = null;

                if (isCar) {
                    console.log('🚗 Xe ô tô RA - Bỏ qua xác thực khuôn mặt, chỉ đối soát biển số.');
                } else {
                    // RA.2: So sánh khuôn mặt (ưu tiên chính vs chính -> chính vs phụ -> phụ vs chính/phụ)
                    console.log(`👤 So sánh khuôn mặt với collection "${collectionId}"...`);
                    if (!collectionId || !data.backImagePath) {
                        console.log('❌ CHẶN XE RA: Thiếu dữ liệu khuôn mặt để đối soát.');
                        return res.status(200).json({
                            EM: !data.backImagePath
                                ? 'Thiếu ảnh khuôn mặt lúc ra! Chặn không cho ra.'
                                : 'Thiếu dữ liệu khuôn mặt lúc vào để đối soát! Chặn không cho ra.',
                            EC: -1,
                            DT: {
                                mode: 'OUT',
                                blocked: true,
                                licensePlate,
                                existedPlate,
                                userInfo: userInfo || null,
                                timeIn: recordData.timeIn,
                                plateMatch: true,
                                faceMatch: false,
                                isTheSamePerson: false
                            }
                        });
                    }

                    const responseRecognizeFace = await runAutoExitFaceCheck({
                        imagePath: data.backImagePath,
                        collectionId,
                        region: recordData?.collectionRegion,
                        recordData,
                    });
                    console.log(`👤 Nhận diện mặt: EC=${responseRecognizeFace?.EC} (${responseRecognizeFace?.message || ''})`);

                    const isWarningConfirm = +responseRecognizeFace?.EC === 2 || Boolean(responseRecognizeFace?.DT?.warningConfirm);
                    if (isWarningConfirm) {
                        cleanupExpiredConfirmations();
                        const confirmToken = crypto.randomUUID();
                        const parsedTimeIn = recordData.timeIn ? new Date(recordData.timeIn) : null;
                        const timeOutPreview = new Date();
                        const hoursPreview = (parsedTimeIn && !Number.isNaN(parsedTimeIn.getTime()))
                            ? Math.max(1, Math.ceil((timeOutPreview - parsedTimeIn) / (1000 * 60 * 60)))
                            : 0;
                        const previewFee = !userInfo
                            ? (isCar ? calculateGuestCarFee(parsedTimeIn, timeOutPreview).parkingFee : (recordData.amountPaid ?? 4000))
                            : (recordData.amountPaid ?? 4000);

                        pendingAutoExitConfirmations.set(confirmToken, {
                            confirmToken,
                            stationCode,
                            licensePlate,
                            recordData,
                            userInfo,
                            isCar,
                            frontFile: req.files?.imageFront?.[0] || null,
                            backFile: req.files?.imageBack?.[0] || null,
                            commonHeaders,
                            preliminaryKey,
                            dataVehicleAndPeople,
                            faceMatchType: responseRecognizeFace?.DT?.matchType || 'PRIMARY_TO_SECONDARY',
                            createdAt: Date.now(),
                        });

                        return res.status(200).json({
                            EM: responseRecognizeFace?.message || 'Cảnh báo: Người điều khiển lúc ra khác với lúc vào. Vui lòng xác nhận cho xe ra!',
                            EC: 4,
                            DT: {
                                mode: 'OUT',
                                requireManualConfirm: true,
                                faceWarning: true,
                                confirmToken,
                                matchType: responseRecognizeFace?.DT?.matchType || 'PRIMARY_TO_SECONDARY',
                                similarity: responseRecognizeFace?.DT?.similarity || null,
                                licensePlate,
                                existedPlate,
                                userInfo: dataVehicleAndPeople.userInfo,
                                timeIn: recordData.timeIn,
                                parkingDuration: `${hoursPreview} giờ`,
                                totalFee: previewFee,
                                parkingFee: previewFee,
                                amount: previewFee,
                                isCar,
                                plateMatch: true,
                                faceMatch: true,
                                dataUser: dataVehicleAndPeople,
                            },
                        });
                    }

                    if (+responseRecognizeFace?.EC !== 1) {
                        console.log('❌ CHẶN XE RA: Khuôn mặt lúc ra không khớp với khuôn mặt lúc vào!');
                        return res.status(200).json({
                            EM: responseRecognizeFace?.message || 'Khuôn mặt lúc ra không khớp với lúc vào! Chặn không cho ra.',
                            EC: -1,
                            DT: {
                                mode: 'OUT',
                                blocked: true,
                                licensePlate,
                                existedPlate,
                                userInfo: userInfo || null,
                                timeIn: recordData.timeIn,
                                plateMatch: true,
                                faceMatch: false,
                                isTheSamePerson: false
                            }
                        });
                    }
                    faceMatchType = responseRecognizeFace?.DT?.matchType || 'PRIMARY_TO_PRIMARY';
                }

                const finalOutPayload = await finalizeAutoExit({
                    stationCode,
                    licensePlate,
                    recordData,
                    userInfo,
                    isCar,
                    frontFile: req.files?.imageFront?.[0],
                    backFile: req.files?.imageBack?.[0],
                    commonHeaders,
                    preliminaryKey,
                    dataVehicleAndPeople,
                    faceMatchType,
                });
                return res.status(200).json(finalOutPayload);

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

                // Collection ID gắn với từng session vào ("DD-MM-YYYY_biển-trạm_sessionId") để tránh lẫn khuôn mặt các lượt khác nhau trong ngày
                let collectionId = isCar ? null : `${dateStr}_${uid}_${sessionId}`.replace(/[^a-zA-Z0-9_.-]/g, '_');
                let responseSaveFaceImage = { success: true };

                if (isCar) {
                    console.log('🚗 Xe ô tô VÀO - Bỏ qua tạo collection và lưu khuôn mặt.');
                } else {
                    console.log(`📁 Collection ID: "${collectionId}"`);

                    // VÀO.2: Tạo collection và lưu khuôn mặt (tối đa 3 mặt: to nhất = mặt chính, còn lại = mặt phụ)
                    console.log(`👤 Tạo collection "${collectionId}" và lưu khuôn mặt...`);
                    responseSaveFaceImage = await trainFaceFromLocalImage(
                        data.backImagePath,
                        collectionId,
                        process.env.AUTO_REKOGNITION_REGION || 'ap-southeast-1'
                    );
                    console.log(`👤 Lưu khuôn mặt: ${responseSaveFaceImage?.success ? 'Thành công ✅' : 'Thất bại ❌'}`);
                    if (!responseSaveFaceImage?.success) {
                        return res.status(200).json({
                            EM: responseSaveFaceImage?.message || 'Không phát hiện khuôn mặt lúc vào! Vui lòng nhìn thẳng vào camera.',
                            EC: -1,
                            DT: {
                                mode: 'IN',
                                blocked: true,
                                licensePlate,
                                isSavingFaceSuccess: false
                            }
                        });
                    }
                }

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

                // VÀO.3: Lưu thông tin vào Redis
                const timeInNow = new Date().toISOString();
                const vehicleData = {
                    licensePlate,
                    uid,
                    sessionId,
                    flow: 'auto',
                    status: 'IN_PROGRESS',
                    isCar,
                    vehicleCategory: isCar ? 'car' : 'bike',
                    vehicleTypes: dataFromFe?.vehicleTypes || (isCar ? 'Ô tô' : 'Xe máy'),
                    userCode: userInfo ? userInfo?.userData?.userCode : "KHACH VANG LAI",
                    isRegisteredUser: Boolean(userInfo),
                    isGuest: !userInfo,
                    timeIn: timeInNow,
                    frontImagePath: imageS3Paths.frontImagePath,
                    backImagePath: imageS3Paths.backImagePath,
                    plateData: licensePlate,
                    stationCode,
                    collectionId,
                    collectionRegion: isCar ? null : (process.env.AUTO_REKOGNITION_REGION || 'ap-southeast-1'),
                    primaryFaceId: isCar ? null : (responseSaveFaceImage?.primaryFaceId || responseSaveFaceImage?.faceId || null),
                    secondaryFaceIds: isCar ? [] : (responseSaveFaceImage?.secondaryFaceIds || []),
                    allFaceIds: isCar ? [] : (responseSaveFaceImage?.allFaceIds || (responseSaveFaceImage?.faceId ? [responseSaveFaceImage.faceId] : [])),
                    faceCount: isCar ? 0 : (responseSaveFaceImage?.faceCount || (responseSaveFaceImage?.faceId ? 1 : 0))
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

                vehicleData.amountPaid = isPackageActive
                    ? 0
                    : (!userInfo && isCar ? null : 4000);
                vehicleData.paymentMethod = isPackageActive
                    ? (userInfo?.userData?.activePackage?.packageName || 'Gói hội viên')
                    : (userInfo ? 'Ví điện tử' : 'Tiền mặt / QR');
                await saveAutoParkingSession(stationCode, licensePlate, vehicleData);

                // VÀO.5 & VÀO.6: Song song cập nhật số chỗ đỗ (giảm) và lưu lịch sử VÀO
                dataVehicleAndPeople.timeIn = timeInNow;
                dataVehicleAndPeople.type = 'IN';
                dataVehicleAndPeople.userCode = userInfo ? userInfo?.userData?.userCode : null;

                console.log('📊 Cập nhật số chỗ đỗ (giảm) & lưu lịch sử VÀO...');
                await Promise.all([
                    axios.post(`${MAIN_SERVER_URL}/api/parking-lot/change-slot`, {
                        parkingLotId: stationCode,
                        type: 'IN'
                    }, {
                        headers: commonHeaders
                    }).then(() => {
                        console.log('📊 Cập nhật slot: Thành công ✅');
                    }).catch((slotError) => {
                        console.log('⚠️ Không cập nhật được slot (bỏ qua để xe tiếp tục vào):', slotError.message);
                    }),
                    axios.post(`${MAIN_SERVER_URL}/api/employee/handleSaveInOutHistory/`, {
                        licensePlate: licensePlate,
                        userCode: userInfo ? userInfo?.userData?.userCode : `${licensePlate}`,
                        timeIn: timeInNow,
                        timeOut: null,
                        type: 'IN',
                        stationId: stationCode,
                        userInfo: userInfo || "Khách vãng lai",
                        ref: sessionId,
                        entryMethod: 'AUTO',
                        skipSlotUpdate: true,
                    }, {
                        headers: commonHeaders
                    }).then((historyResponse) => {
                        console.log('📝 Response lưu lịch sử:', historyResponse.data);
                        if (historyResponse.data?.EC !== 1) {
                            console.log('⚠️ Lưu lịch sử thất bại ❌ (vẫn cho xe vào)');
                        } else {
                            console.log('📝 Lưu lịch sử: Thành công ✅');
                        }
                    }).catch((historyError) => {
                        console.log('⚠️ Không lưu được lịch sử:', historyError.message, '(vẫn cho xe vào)');
                    }),
                ]);

                console.log('🟢 === XE VÀO THÀNH CÔNG ===');
                recentAutomaticRequests.set(preliminaryKey, Date.now());
                if (!userInfo) {
                    return res.status(200).json({
                        EM: responseDeduct.status === 200 ? "Xe vào thành công" : "Thanh toán thất bại",
                        EC: 3,
                        DT: {
                            mode: 'IN',
                            licensePlate,
                            uid,
                            isCar,
                            vehicleCategory: isCar ? 'car' : 'bike',
                            userInfo: 'Khách vãng lai',
                            timeIn: timeInNow,
                            amount: isCar ? null : 4000,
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
                        isCar,
                        vehicleCategory: isCar ? 'car' : 'bike',
                        userInfo: dataVehicleAndPeople.userInfo,
                        timeIn: timeInNow,
                        isSavingFaceSuccess: isCar ? null : responseSaveFaceImage.success,
                        faceSkipped: isCar,
                        deducted: responseDeduct.status === 200,
                        amount: isPackageActive ? 0 : 4000,
                        paymentMethod: vehicleData.paymentMethod,
                        packageName: isPackageActive ? userInfo?.userData?.activePackage?.packageName : null,
                        dataUser: dataVehicleAndPeople
                    }
                });
            }
        } finally {
            inFlightAutomaticRequests.delete(preliminaryKey);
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

const confirmAutoExit = async (req, res) => {
    try {
        cleanupExpiredConfirmations();
        const { confirmToken, approve = true } = req.body || {};
        if (!confirmToken || !pendingAutoExitConfirmations.has(confirmToken)) {
            return res.status(404).json({
                EC: -1,
                EM: 'Phiên xác nhận đã hết hạn hoặc không tồn tại.',
                DT: null,
            });
        }

        const pending = pendingAutoExitConfirmations.get(confirmToken);
        pendingAutoExitConfirmations.delete(confirmToken);

        if (!approve) {
            return res.status(200).json({
                EC: -1,
                EM: 'Bảo vệ đã chặn lượt xe ra do sai lệch khuôn mặt người điều khiển.',
                DT: {
                    blocked: true,
                    mode: 'OUT',
                    licensePlate: pending.licensePlate,
                },
            });
        }

        const payload = await finalizeAutoExit(pending);
        return res.status(200).json(payload);
    } catch (error) {
        console.error('❌ Error at confirmAutoExit:', error.message);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi khi xác nhận cho xe ra',
            DT: { error: error.message },
        });
    }
};

// Keep the historical export name mapped to the current isolated Auto flow.
module.exports = {
    recognizePlate: recognizePlate2,
    recognizePlate2,
    confirmAutoExit,
    isValidPlateFormat,
    isActiveRedisAutoSession,
    isCarVehicle,
    calculateGuestCarFee,
    _resetAutomaticRequestCache,
};
