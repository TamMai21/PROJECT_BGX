import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Camera, Square, Wifi, WifiOff, Zap, CheckCircle, Car, X, Video, Monitor, Webcam, Eye, Trash2, HelpCircle } from 'lucide-react'
import { useSelector } from 'react-redux';
import { base64ToBlob } from '../../util/convertImgFile';
import { recognizePlateAutomatic, confirmAutoExit } from '../../services/api';
import { haandleGetParkingLotInfo } from '../../services/employeeServices';
import { toast } from 'react-toastify';
import { announceVehicleStatus, playGateAlert } from '../../util/vehicleAudio';

// The browser camera (left) and OpenCV/YOLO camera (right) are independent.
// OpenCV source 0 is the computer's built-in camera.
const YOLO_CAMERA_SOURCE = '0';
const isDroidCam = (camera) => /droid\s*cam/i.test(camera?.label || '');
const findPreferredDroidCam = (cameras) =>
    cameras.find(camera => /droid\s*cam\s*video/i.test(camera?.label || '')) ||
    cameras.find(camera => /droid\s*cam/i.test(camera?.label || '') && !/source\s*2/i.test(camera?.label || '')) ||
    cameras.find(isDroidCam);

const logAvailableCameras = (cameras, stage) => {
    console.group(`Available cameras - ${stage}`);
    console.table(cameras.map(camera => ({
        index: camera.index,
        label: camera.label,
        deviceId: camera.deviceId,
        isDroidCam: isDroidCam(camera)
    })));
    console.groupEnd();
};

const formatVehicleTypeLabel = (rawType) => {
    const value = String(rawType || '').trim();
    if (!value) return 'Không xác định';
    if (/bike|motorbike|motorcycle/i.test(value)) return 'Xe máy';
    if (/car|auto|oto|ô\s*tô/i.test(value)) return 'Ô tô';
    return value;
};

const formatVehicleTypes = (detections = []) => {
    const labels = (Array.isArray(detections) ? detections : [])
        .map(d => formatVehicleTypeLabel(d?.class_name))
        .filter(Boolean);
    const uniqueLabels = Array.from(new Set(labels));
    return uniqueLabels.length > 0 ? uniqueLabels.join(', ') : 'Không xác định';
};

const formatTurnLabel = (mode) => {
    const normalized = String(mode || '').trim().toUpperCase();
    if (normalized === 'IN' || normalized === 'VÀO') return 'VÀO';
    if (normalized === 'OUT' || normalized === 'RA') return 'RA';
    return mode || 'Đang xử lý';
};

const formatEventFeeLabel = (event) => {
    if (!event) return '---';
    const isGuest = !event.user && /vãng lai/i.test(String(event.customerType || ''));
    const numericFee = event.fee == null ? null : Number(event.fee);
    if (isGuest) {
        const vLabel = formatVehicleTypes(event.detections);
        const isCar = /ô\s*tô|car/i.test(vLabel);
        if (isCar && (numericFee == null || numericFee <= 0)) {
            return 'Thu phí theo giờ khi ra';
        }
        const feeVal = numericFee != null && numericFee > 0 ? numericFee : 4000;
        return `Thu phí ${feeVal.toLocaleString('vi-VN')} VNĐ khi ra`;
    }
    if (numericFee === 0) return 'Không thu phí';
    if (numericFee == null) return '---';
    return `${numericFee.toLocaleString('vi-VN')} VNĐ`;
};

function useVideoSocket(serverUrl, roomId, maxFps = 25) {

    const [socket, setSocket] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [receivedFrame, setReceivedFrame] = useState(null);
    const [detections, setDetections] = useState([]);
    const [arrival, setArrival] = useState(null);
    const [inferenceMs, setInferenceMs] = useState(null);
    const [detectionCount, setDetectionCount] = useState(0);
    const [status, setStatus] = useState(null);
    const [lastError, setLastError] = useState(null);
    const fpsGateRef = useRef(0);

    useEffect(() => {
        let disposed = false;
        let activeSocket = null;
        const loadSocketIO = () => {
            return new Promise((resolve, reject) => {
                if (window.io) {
                    resolve(window.io);
                    return;
                }

                const script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/socket.io/4.7.2/socket.io.js';
                script.onload = () => resolve(window.io);
                script.onerror = reject;
                document.head.appendChild(script);
            });
        };

        loadSocketIO().then((io) => {
            if (disposed) return;
            const socketTarget = (!serverUrl || serverUrl.startsWith('/') || serverUrl.includes('/cellvany/')) ? undefined : serverUrl;
            const s = io(socketTarget, {
                transports: ['polling', 'websocket'],
                timeout: 10000,
                reconnection: true,
                reconnectionAttempts: 5,
                reconnectionDelay: 2000,
            });
            activeSocket = s;
            setSocket(s);

            s.on('connect', () => {
                setIsConnected(true);
                s.emit('join', roomId);
            });

            s.on('disconnect', () => {
                setIsConnected(false);
                setReceivedFrame(null);
            });

            s.on('connect_error', (err) => {
                setIsConnected(false);
                setLastError({ msg: String(err?.message || err) });
            });

            const onStatus = (payload) => {
                if (payload?.room_id && payload.room_id !== roomId) return;
                setStatus(payload);
            };

            const onError = (payload) => {
                if (payload?.room_id && payload.room_id !== roomId) return;
                setLastError(payload);
                console.error('Server error:', payload);
            };

            const onFrame = (payload) => {
                const now = performance.now();
                const minInterval = 1000 / Math.max(1, maxFps);
                if (now - fpsGateRef.current < minInterval) return;
                fpsGateRef.current = now;

                if (payload?.image) {
                    setReceivedFrame(`data:image/jpeg;base64,${payload.image}`);
                }
            };

            const onDetections = (payload) => {
                if (payload?.room_id && payload.room_id !== roomId) return;
                setDetections(payload?.detections || []);
                setDetectionCount(payload?.detection_count ?? 0);
                setInferenceMs(payload?.inference_ms ?? null);
            };

            const onArrival = (payload) => {
                if (payload?.room_id && payload.room_id !== roomId) return;
                setArrival(payload);
                setTimeout(() => setArrival(null), 5000);
                if (payload?.inference_ms != null) setInferenceMs(payload.inference_ms);
            };

            s.on('status', onStatus);
            s.on('error', onError);
            s.on('frame', onFrame);
            s.on('detections', onDetections);
            s.on('vehicle_arrival', onArrival);
            s.on('pong', (d) => console.log('pong:', d));

        }).catch((error) => {
            if (disposed) return;
            console.error('Failed to load Socket.IO:', error);
            setLastError({ msg: 'Failed to load Socket.IO library' });
        });

        return () => {
            disposed = true;
            if (activeSocket) {
                try {
                    activeSocket.emit('stop_stream', { room_id: roomId });
                } catch (e) { }
                activeSocket.removeAllListeners();
                activeSocket.disconnect();
                activeSocket = null;
            }
        };
    }, [serverUrl, roomId, maxFps]);

    return {
        socket,
        isConnected,
        receivedFrame,
        setReceivedFrame,
        detections,
        arrival,
        status,
        lastError,
        inferenceMs,
        detectionCount,
    };
}

const showToast = (message, type = 'success') => {
    const toast = document.createElement('div');
    toast.className = `fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg z-50 ${type === 'success' ? 'bg-green-600' : 'bg-blue-600'
        } text-white font-medium`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.remove();
    }, 3000);
};

export default function SmartGateSystem({
    serverUrl = 'http://localhost:8000',
    plateDetectionUrl = serverUrl
}) {
    const stationaryId = useSelector(state => state.user.stationaryId)
    const localVideoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const frameBufferRef = useRef([]);
    const processedArrivalRef = useRef(null);
    const receivedFrameRef = useRef(null); // Ref để lưu receivedFrame mới nhất
    const maxFrameBufferSize = 5;

    const [roomId] = useState(() => `room_${Date.now()}`);
    const [isLocalStreaming, setIsLocalStreaming] = useState(false);
    const [isServerStreaming, setIsServerStreaming] = useState(false);
    const [error, setError] = useState(null);
    const [lastInferenceTime, setLastInferenceTime] = useState(0);

    const [imageBack, setImageBack] = useState(null);
    const [stationaryData, setStationaryData] = useState({});

    const [availableCameras, setAvailableCameras] = useState([]);
    const [selectedCamera, setSelectedCamera] = useState('0');
    const [showCameraSelector, setShowCameraSelector] = useState(false);

    const [catchEventHistory, setCatchEventHistory] = useState([]);
    const [showCatchEventModal, setShowCatchEventModal] = useState(false);
    const [latestCatchEvent, setLatestCatchEvent] = useState(null);
    const [selectedHistoryEvent, setSelectedHistoryEvent] = useState(null);
    const [showClearAllConfirm, setShowClearAllConfirm] = useState(false);
    const [showFeeTooltip, setShowFeeTooltip] = useState(false);
    const [pendingConfirmExit, setPendingConfirmExit] = useState(null);
    const [isConfirmingExit, setIsConfirmingExit] = useState(false);

    const [isDetectingPlate, setIsDetectingPlate] = useState(false);
    const [isProcessingEvent, setIsProcessingEvent] = useState(false);
    const isProcessingRef = useRef(false);
    const pendingConfirmRef = useRef(false);
    const lastProcessedPlateRef = useRef({ plate: '', time: 0 });
    const [lastPlateResult, setLastPlateResult] = useState(null);

    const [config] = useState({
        maxFps: 25,
        confidence: 0.25,
        enableSound: true,
        notificationTimeout: 10000,
        enableCatchEventAlert: true,
        syncMode: true,
        autoDetectPlate: true
    });

    const {
        socket, isConnected, receivedFrame, setReceivedFrame,
        detections, arrival, status, lastError, inferenceMs, detectionCount
    } = useVideoSocket(serverUrl, roomId, config.maxFps);

    // Cập nhật ref mỗi khi receivedFrame thay đổi
    useEffect(() => {
        receivedFrameRef.current = receivedFrame;
    }, [receivedFrame]);

    const refreshStationaryData = useCallback(async () => {
        if (!stationaryId) return {};
        try {
            const response = await haandleGetParkingLotInfo(stationaryId);
            const value = response?.DT || {};
            setStationaryData(value);
            return value;
        } catch (stationError) {
            console.error('Không lấy được thông tin máy trạm/bãi đỗ:', stationError);
            return {};
        }
    }, [stationaryId]);

    useEffect(() => {
        refreshStationaryData();
    }, [refreshStationaryData]);

    // chụp frame từ local video stream
    const captureFrameAsBase64 = useCallback(() => {
        if (!localVideoRef.current || !canvasRef.current || !isLocalStreaming) {
            return null;
        }

        try {
            const canvas = canvasRef.current;
            const video = localVideoRef.current;
            const context = canvas.getContext("2d");
            // chup frame
            const sourceWidth = video.videoWidth;
            const sourceHeight = video.videoHeight;
            const scale = Math.min(1, 640 / sourceWidth);
            canvas.width = Math.round(sourceWidth * scale);
            canvas.height = Math.round(sourceHeight * scale);
            context.drawImage(video, 0, 0, canvas.width, canvas.height);

            return canvas.toDataURL("image/jpeg", 0.85);
        } catch (err) {
            console.error("Lỗi khi chụp frame:", err);
            return null;
        }
    }, [isLocalStreaming]);

    const captureAndDetectPlate = useCallback(async () => {
        if (!localVideoRef.current || !isLocalStreaming) {
            console.warn('Camera chưa sẵn sàng để chụp ảnh');
            return null;
        }

        setIsDetectingPlate(true);

        try {
            // Dùng canvas riêng tách khỏi canvasRef của vòng lặp stream 200ms để không bị ghi đè/thu nhỏ khung hình khi đang chờ detect
            const captureCanvas = document.createElement("canvas");
            const video = localVideoRef.current;
            const context = captureCanvas.getContext("2d");

            // Scale tối ưu (max width 640px) để OCR ONNX chạy nhanh mà vẫn nét biển số
            const sourceWidth = video.videoWidth || 640;
            const sourceHeight = video.videoHeight || 480;
            const scale = Math.min(1, 640 / sourceWidth);
            captureCanvas.width = Math.round(sourceWidth * scale);
            captureCanvas.height = Math.round(sourceHeight * scale);

            context.drawImage(video, 0, 0, captureCanvas.width, captureCanvas.height);
            const capturedImage = captureCanvas.toDataURL("image/jpeg", 0.85);

            return new Promise((resolve) => {
                captureCanvas.toBlob(async (blob) => {
                    if (!blob) {
                        console.error("Không thể tạo ảnh");
                        setIsDetectingPlate(false);
                        resolve(null);
                        return;
                    }

                    const formData = new FormData();
                    formData.append("image", blob, "capture.jpg");

                    try {
                        const res = await fetch(`${plateDetectionUrl}/detect`, {
                            method: "POST",
                            body: formData,
                        });

                        if (!res.ok) {
                            throw new Error(`HTTP error! status: ${res.status}`);
                        }

                        const data = await res.json();
                        console.log('Plate detection result:', data);
                        setLastPlateResult(data);
                        setIsDetectingPlate(false);
                        resolve({ ...data, capturedImage });
                    } catch (err) {
                        console.error("Lỗi khi detect biển số:", err);
                        setIsDetectingPlate(false);
                        resolve(null);
                    }
                }, "image/jpeg", 0.85);
            });
        } catch (err) {
            console.error("Lỗi khi chụp ảnh:", err);
            setIsDetectingPlate(false);
            return null;
        }
    }, [isLocalStreaming, plateDetectionUrl]);

    useEffect(() => {
        const getCameras = async () => {
            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                const videoDevices = devices.filter(device => device.kind === 'videoinput');
                const cameras = videoDevices.map((device, index) => ({
                    deviceId: device.deviceId,
                    label: device.label || `Camera ${index + 1}`,
                    index: index.toString()
                }));
                setAvailableCameras(cameras);
                logAvailableCameras(cameras, 'initial enumeration');

                // Always prefer DroidCam for the local (left) preview.
                const droidCam = findPreferredDroidCam(cameras);
                if (droidCam) setSelectedCamera(droidCam.index);
            } catch (error) {
                console.error('Error getting cameras:', error);
                setAvailableCameras([
                    { deviceId: '0', label: 'Camera 1', index: '0' },
                    { deviceId: '1', label: 'Camera 2', index: '1' }
                ]);
            }
        };
        getCameras();
    }, []);

    useEffect(() => {
        if (!isLocalStreaming) return;

        const interval = setInterval(() => {
            const frame = captureFrameAsBase64();
            if (frame) {
                frameBufferRef.current.push({
                    timestamp: Date.now(),
                    image: frame
                });

                if (frameBufferRef.current.length > maxFrameBufferSize) {
                    frameBufferRef.current.shift();
                }
            }
        }, 200);

        return () => clearInterval(interval);
    }, [isLocalStreaming, captureFrameAsBase64]);

    // useEffect(() => {
    //     console.log('run update backImage');

    //     if (latestCatchEvent?.plateImage) {
    //         setImageBack(`data:image/jpeg;base64,${latestCatchEvent.plateImage}`);
    //     }
    // }, [receivedFrame]);


    // SỬA
    const runCatchEvent = useCallback(async (eventData) => {
        if (isProcessingRef.current || pendingConfirmRef.current) {
            console.log('runCatchEvent đang bận xử lý hoặc chờ xác nhận, bỏ qua trigger arrival');
            return;
        }
        let didCommitEvent = false;
        isProcessingRef.current = true;
        setIsProcessingEvent(true);
        console.log('runCatchEvent triggered:', eventData);

        try {
            // Chụp imageBack: Ảnh từ YOLO Stream (khuôn mặt lái xe - đang fetch liên tục)
            const imageBackData = receivedFrameRef.current || null;
            console.log('imageBackData (YOLO Stream - Face Recognition):', imageBackData ? `✅ Có (${imageBackData.substring(0, 30)}...)` : '❌ Không có');

            // YOLO only suggests a possible vehicle. Confirm a valid plate from
            // the independent plate camera before recording any arrival event.
            if (!config.autoDetectPlate || !isLocalStreaming) {
                console.info('Ignoring YOLO arrival: plate camera/detection is unavailable.');
                return;
            }
            let plateInfo = null;
            try {
                console.log('Verifying the plate before committing the vehicle event...');
                plateInfo = await captureAndDetectPlate();
            } catch (plateError) {
                console.error('Plate verification failed; ignoring YOLO arrival:', plateError);
            }

            // Dùng đúng khung hình vừa nhận diện thành công làm imageFront gửi về Scanner_BE
            const imageFront = plateInfo?.capturedImage || captureFrameAsBase64();
            console.log('imageFront (Camera Local - Biển số):', imageFront ? `✅ Có (${imageFront.substring(0, 30)}...)` : '❌ Không có');
            if (!imageFront) {
                console.info('Ignoring YOLO arrival: failed to capture plate frame.');
                return;
            }

            const normalizedPlate = String(plateInfo?.plate || '')
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, '');
            const isValidPlate = normalizedPlate.length >= 7
                && normalizedPlate.length <= 12
                && !['UNKNOWN', 'UNKNOW'].includes(normalizedPlate)
                && /^[0-9]{2}[A-Z][A-Z0-9]{0,2}[0-9]{3,6}$/.test(normalizedPlate);
            if (!isValidPlate) {
                console.info('Ignoring YOLO arrival because no valid plate was read:', plateInfo?.plate || 'unknown');
                return;
            }

            // Chặn xe đứng yên (trùng biển số trong 40 giây)
            const detectedPlateClean = normalizedPlate;
            const nowTime = Date.now();
            if (detectedPlateClean && detectedPlateClean === lastProcessedPlateRef.current.plate && (nowTime - lastProcessedPlateRef.current.time) < 40000) {
                console.log(`⚠️ Xe đang đứng yên tại cổng (biển số ${detectedPlateClean} vừa xử lý cách đây ${Math.round((nowTime - lastProcessedPlateRef.current.time) / 1000)}s), bỏ qua không tạo lượt mới.`);
                return;
            }

            const eventInfo = {
                id: Date.now(),
                timestamp: new Date().toLocaleTimeString('vi-VN'),
                fullTimestamp: new Date().toLocaleString('vi-VN'),
                vehicleCount: eventData.count || 0,
                detections: eventData.detections || [],
                inferenceTime: eventData.inference_ms || 0,
                roomId: eventData.room_id || roomId,
                plate: normalizedPlate,
                plateImage: plateInfo?.image || null,
                imageFront: imageFront,      // Ảnh từ camera local
                imageBack: imageBackData,    // Ảnh từ YOLO processing
                stationId: stationaryId,
                station: stationaryData,
                mode: 'Đang xử lý',
                status: 'Đang xử lý',
                isSuccess: null,
                rawData: eventData
            };

            setLatestCatchEvent(eventInfo);
            setCatchEventHistory(prev => [eventInfo, ...prev.slice(0, 9)]);

            const vehicleTypes = formatVehicleTypes(eventData.detections);
            const plateText = `\nBiển số: ${normalizedPlate}`;

            const alertMessage = `PHÁT HIỆN XE VÀO!\n\n` +
                `Thời gian: ${eventInfo.fullTimestamp}\n` +
                `Số lượng: ${eventInfo.vehicleCount} chiếc\n` +
                `Loại xe: ${vehicleTypes}` +
                plateText + `\n` +
                `Thời gian xử lý: ${eventInfo.inferenceTime.toFixed(2)}ms\n` +
                `Camera: ${parseInt(selectedCamera) + 1}\n` +
                `Room: ${eventInfo.roomId}`;

            if (config.enableCatchEventAlert) {
                const captureData = {
                    stationaryId: stationaryId,
                    message: alertMessage,
                    timestamp: eventInfo.fullTimestamp,
                    vehicleCount: eventInfo.vehicleCount,
                    vehicleTypes: vehicleTypes,
                    plateNumber: normalizedPlate,
                    inferenceTime: eventInfo.inferenceTime,
                    camera: parseInt(selectedCamera) + 1,
                    roomId: eventInfo.roomId,
                    detections: eventData.detections || [],
                    capturedAt: new Date().toISOString()
                };

                console.log('============ SỰ KIỆN XE VÀO ============');
                console.log('Thông tin:', captureData);

                // Gửi data lên backend
                let formData = new FormData();
                const blobFront = (imageFront && imageFront.startsWith('data:image')) ? base64ToBlob(imageFront) : null;
                const blobBack = (imageBackData && imageBackData.startsWith('data:image')) ? base64ToBlob(imageBackData) : null;

                if (blobFront) formData.append("imageFront", blobFront, "front.jpg");
                if (blobBack) formData.append("imageBack", blobBack, "back.jpg");

                formData.append("data", JSON.stringify(captureData));

                captureData.plateNumber = normalizedPlate;
                formData.set("data", JSON.stringify(captureData));

                didCommitEvent = true;
                let response = await recognizePlateAutomatic(formData);
                console.log('res: ', response);

                if (!response) {
                    toast.error('❌ Lỗi kết nối hệ thống', { toastId: 'gate-event' });
                    if (config.enableSound) playGateAlert('error');
                    return;
                }

                const responseData = response?.DT || {};
                if (responseData?.duplicate) {
                    setCatchEventHistory(prev => prev.filter(item => item.id !== eventInfo.id));
                    return;
                }
                const rawUserInfo = responseData?.userInfo || responseData?.dataUser?.userInfo;
                const eventUser = rawUserInfo?.userData ||
                    (rawUserInfo && typeof rawUserInfo === 'object' ? rawUserInfo : null);
                const activePackage = eventUser?.activePackage;
                const packageActive = activePackage &&
                    ['ACTIVE', 'APPROVED', 'CANCELLED', 'CANCELED'].includes(String(activePackage.status || '').toUpperCase()) &&
                    activePackage.expiresAt && new Date(activePackage.expiresAt) >= new Date();
                const newestStationData = await refreshStationaryData();
                const isSuccessEc = [1, 2, 3].includes(+response.EC);
                const responseMsg = response?.EM || response?.message || (response?.EC === 1 ? 'Thành công' : 'Thất bại');
                const resolvedPlate = responseData?.licensePlate
                    ? String(responseData.licensePlate).toUpperCase()
                    : eventInfo.plate;
                const eventResult = {
                    plate: resolvedPlate,
                    mode: formatTurnLabel(responseData?.mode) || '---',
                    status: isSuccessEc ? 'Thành công' : `Bị chặn: ${responseMsg}`,
                    isSuccess: isSuccessEc,
                    user: eventUser,
                    customerType: eventUser ? (packageActive ? 'Hội viên' : 'Có tài khoản') : 'Khách vãng lai',
                    timeIn: responseData?.timeIn || null,
                    timeOut: responseData?.timeOut || null,
                    fee: responseData?.amount ?? responseData?.totalFee ?? responseData?.parkingFee ?? null,
                    paymentMethod: responseData?.paymentMethod || (packageActive
                        ? (activePackage.packageName || 'Gói hội viên')
                        : (eventUser ? 'Ví điện tử' : 'Tiền mặt / QR')),
                    stationId: stationaryId,
                    station: newestStationData
                };
                setCatchEventHistory(prev => prev.map(item =>
                    item.id === eventInfo.id ? { ...item, ...eventResult } : item
                ));
                setLatestCatchEvent(prev => prev?.id === eventInfo.id ? { ...prev, ...eventResult } : prev);

                if (isSuccessEc) {
                    // Chỉ khóa 40s đối với biển số vừa xử lý thành công để tránh xử lý trùng khi xe đứng yên
                    lastProcessedPlateRef.current = { plate: resolvedPlate, time: Date.now() };
                }

                const isOut = responseData?.mode === 'OUT';
                const isCarEvent = Boolean(responseData?.isCar) || /ô\s*tô|car/i.test(vehicleTypes);

                // Cảnh báo VÀNG + Popup xác nhận khi mặt người lái lúc ra khác lúc vào (ví dụ đi 2 người lúc vào, đổi lái lúc ra)
                if (+response.EC === 4 || (responseData?.requireManualConfirm && responseData?.faceWarning)) {
                    pendingConfirmRef.current = true;
                    setCatchEventHistory(prev => prev.map(item =>
                        item.id === eventInfo.id ? { ...item, status: 'Chờ xác nhận (Lệch mặt người lái)', isSuccess: null } : item
                    ));
                    setLatestCatchEvent(prev => prev?.id === eventInfo.id ? { ...prev, status: 'Chờ xác nhận (Lệch mặt người lái)', isSuccess: null } : prev);
                    setPendingConfirmExit({
                        eventId: eventInfo.id,
                        confirmToken: responseData.confirmToken,
                        plate: resolvedPlate,
                        message: responseMsg,
                        matchType: responseData.matchType,
                        similarity: responseData.similarity,
                        customerType: eventUser ? (packageActive ? 'Hội viên' : 'Có tài khoản') : 'Khách vãng lai',
                        user: eventUser,
                        fee: responseData?.totalFee ?? responseData?.parkingFee ?? null,
                        isCar: isCarEvent,
                        imageFront,
                        imageBack: imageBackData,
                    });
                    toast.warning(`⚠️ ${resolvedPlate} - ${responseMsg}`, { toastId: 'gate-event' });
                    if (config.enableSound) playGateAlert('warning');
                    return;
                }

                // Toast XANH (Hội viên / Hợp lệ) -> Phát success.mp3
                if (+response.EC === 1) {
                    toast.success(`✅ ${resolvedPlate} - ${isOut ? 'Xe ra' : 'Xe vào'} thành công!`, { toastId: 'gate-event' });
                    if (config.enableSound) playGateAlert('success');
                    return;
                }
                // Khách vãng lai ra (Toast VÀNG) -> Chỉ phát warning.mp3
                else if (+response.EC === 2) {
                    const exitFee = responseData?.parkingFee ?? responseData?.totalFee ?? responseData?.amount ?? (isCarEvent ? 30000 : 4000);
                    const feeText = `${Number(exitFee).toLocaleString('vi-VN')}đ`;
                    const durationText = isCarEvent && responseData?.parkingDuration ? ` (${responseData.parkingDuration})` : '';
                    toast.warning(`⚠️ ${resolvedPlate} - Xe ra (Khách vãng lai${isCarEvent ? ' - Ô tô' : ''}${durationText} - Phí ${feeText})`, { toastId: 'gate-event' });
                    if (config.enableSound) playGateAlert('warning');
                    return;
                }
                // Khách vãng lai vào (Toast VÀNG) -> Chỉ phát warning.mp3
                else if (+response.EC === 3) {
                    toast.warning(`⚠️ ${resolvedPlate} - Xe vào thành công (Khách vãng lai${isCarEvent ? ' - Ô tô' : ''})`, { toastId: 'gate-event' });
                    if (config.enableSound) playGateAlert('warning');
                    return;
                }
                // Toast ĐỎ (Thất bại / Bị chặn ra) -> Phát error.mp3
                else {
                    toast.error(`❌ ${resolvedPlate} - ${responseMsg}`, { toastId: 'gate-event' });
                    if (config.enableSound) playGateAlert('error');
                    return;
                }
            }

            setShowCatchEventModal(true);
        } finally {
            // Chỉ giữ khóa cooldown khi đã xử lý 1 lượt xe thật; nếu chưa đọc được biển hợp lệ thì mở khóa ngay để thử lại nhanh
            if (didCommitEvent) {
                await new Promise(resolve => setTimeout(resolve, 1500));
            }
            isProcessingRef.current = false;
            setIsProcessingEvent(false);
        }
    }, [config.enableCatchEventAlert, config.enableSound, config.autoDetectPlate,
        isLocalStreaming, roomId, selectedCamera, captureAndDetectPlate, captureFrameAsBase64,
        stationaryId, stationaryData, refreshStationaryData]);
    // BỎ receivedFrame khỏi dependencies vì nó thay đổi liên tục (mỗi frame mới từ YOLO)
    // receivedFrame sẽ được đọc trực tiếp khi hàm chạy

    const playVehicleArrivalSound = () => {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const beepTimes = [0, 0.2, 0.4];
            beepTimes.forEach((time) => {
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                oscillator.frequency.value = 1000;
                oscillator.type = 'square';
                gainNode.gain.setValueAtTime(0.5, audioContext.currentTime + time);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + time + 0.1);
                oscillator.start(audioContext.currentTime + time);
                oscillator.stop(audioContext.currentTime + time + 0.1);
            });
        } catch (e) {
            console.warn("Could not play vehicle arrival sound:", e);
        }
    };

    useEffect(() => {
        if (!arrival) return;
        if (isProcessingRef.current) {
            console.log('Đang bận xử lý xe trước, bỏ qua trigger arrival mới');
            return;
        }
        const arrivalKey = `${arrival.room_id || roomId}-${arrival.timestamp || ''}`;
        if (processedArrivalRef.current === arrivalKey) {
            console.log('Duplicate vehicle_arrival ignored:', arrivalKey);
            return;
        }
        processedArrivalRef.current = arrivalKey;
        runCatchEvent(arrival);
    }, [arrival, roomId, runCatchEvent]);

    useEffect(() => {
        if (socket && isConnected) {
            socket.emit('join', roomId);
            const onStatus = (data) => {
                if (data?.msg?.includes('Joined room')) {
                    console.log('Confirm room join:', roomId);
                }
            };
            socket.on('status', onStatus);
            return () => socket.off('status', onStatus);
        }
    }, [socket, isConnected, roomId]);

    const startLocalCamera = useCallback(async () => {
        try {
            // Camera labels can be hidden until permission has been granted. Refresh
            // them at start time and bind the left preview to DroidCam's deviceId.
            let refreshedDevices = await navigator.mediaDevices.enumerateDevices();
            let refreshedCameras = refreshedDevices
                .filter(device => device.kind === 'videoinput')
                .map((device, index) => ({
                    deviceId: device.deviceId,
                    label: device.label || `Camera ${index + 1}`,
                    index: index.toString()
                }));
            logAvailableCameras(refreshedCameras, 'before permission');
            let selectedDevice = findPreferredDroidCam(refreshedCameras);

            if (!selectedDevice && refreshedCameras.some(camera => /^Camera \d+$/.test(camera.label))) {
                const permissionStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                permissionStream.getTracks().forEach(track => track.stop());
                refreshedDevices = await navigator.mediaDevices.enumerateDevices();
                refreshedCameras = refreshedDevices
                    .filter(device => device.kind === 'videoinput')
                    .map((device, index) => ({
                        deviceId: device.deviceId,
                        label: device.label || `Camera ${index + 1}`,
                        index: index.toString()
                    }));
                logAvailableCameras(refreshedCameras, 'after permission');
                selectedDevice = findPreferredDroidCam(refreshedCameras);
            }

            setAvailableCameras(refreshedCameras);
            if (!selectedDevice) {
                throw new Error('Khong tim thay DroidCam. Hay mo DroidCam Client truoc khi bat camera.');
            }
            setSelectedCamera(selectedDevice.index);
            console.log('Selected left camera:', {
                label: selectedDevice.label,
                index: selectedDevice.index,
                deviceId: selectedDevice.deviceId
            });
            const constraints = {
                video: {
                    ...(selectedDevice?.deviceId ? { deviceId: { exact: selectedDevice.deviceId } } : {}),
                    width: { ideal: 1200 },
                    height: { ideal: 720 },
                    frameRate: { ideal: config.maxFps }
                },
                audio: false,
            };

            let stream;
            try {
                stream = await navigator.mediaDevices.getUserMedia(constraints);
            } catch (cameraError) {
                // Never silently fall back to the laptop camera: the left side is
                // reserved for DroidCam and using another source would swap roles.
                throw new Error(`Khong the mo DroidCam: ${cameraError.message}`);
            }
            if (localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
                streamRef.current = stream;
                localVideoRef.current.onloadedmetadata = () => {
                    console.log('Camera ready:', {
                        width: localVideoRef.current.videoWidth,
                        height: localVideoRef.current.videoHeight,
                        camera: selectedDevice.label,
                        deviceId: selectedDevice.deviceId
                    });
                };
            }
            setIsLocalStreaming(true);
            setError(null);

            if (config.syncMode && socket && isConnected) {
                setTimeout(() => {
                    startServerStream();
                }, 1000);
            }
        } catch (e) {
            setError('Không thể truy cập camera: ' + e.message);
            console.error('Camera error:', e);
        }
    }, [config.maxFps, availableCameras, config.syncMode, socket, isConnected]);

    const stopLocalStream = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (localVideoRef.current) localVideoRef.current.srcObject = null;
        setIsLocalStreaming(false);
        frameBufferRef.current = [];

        if (config.syncMode) {
            stopServerStream();
        }
    }, [config.syncMode]);

    const startServerStream = useCallback(() => {
        if (!socket || !isConnected) {
            setError('Chưa kết nối đến server. Vui lòng kiểm tra kết nối.');
            return;
        }
        socket.emit('join', roomId);
        setTimeout(() => {
            socket.emit('start_stream', {
                room_id: roomId,
                source: YOLO_CAMERA_SOURCE
            });
        }, 200);
        setIsServerStreaming(true);
        setError(null);
    }, [socket, isConnected, roomId]);

    const stopServerStream = useCallback(() => {
        if (!socket) return;
        socket.emit('stop_stream', { room_id: roomId });
        setIsServerStreaming(false);
        setReceivedFrame(null);
    }, [socket, roomId]);

    const handleCameraChange = useCallback(async (newCameraIndex) => {
        setSelectedCamera(newCameraIndex);

        if (isLocalStreaming) {
            stopLocalStream();
            setTimeout(() => {
                startLocalCamera();
            }, 500);
        }

        // This selector controls only the local camera. YOLO keeps source 0.
    }, [isLocalStreaming, stopLocalStream, startLocalCamera]);

    useEffect(() => {
        if (arrival && arrival.inference_ms) {
            setLastInferenceTime(arrival.inference_ms);
        }
    }, [arrival]);

    // Lưu ý: Với Phương án 2 Camera độc lập (Camera 1: DroidCam/Biển số, Camera 2: Laptop Webcam/YOLO):
    // Không gửi frame camera local qua socket `client_frame` nữa để tránh xung đột với luồng camera 2 (OpenCV source 0) phát từ server.

    useEffect(() => {
        return () => {
            stopServerStream();
            stopLocalStream();
            try {
                const targetServerUrl = (!serverUrl || serverUrl.startsWith('/') || serverUrl.includes('/cellvany/')) ? '' : serverUrl;
                fetch(`${targetServerUrl}/api/camera/release`, { method: 'POST', keepalive: true }).catch(() => { });
            } catch (e) { }
        };
    }, [stopServerStream, stopLocalStream, serverUrl]);

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
            {isProcessingEvent && (
                <div className="fixed inset-0 z-[100] bg-slate-800/35 backdrop-blur-[1px] flex items-center justify-center">
                    <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 px-0 py-6 flex flex-col items-center gap-4">
                        <div className="w-12 h-12 rounded-full border-4 border-blue-100 border-t-blue-600 animate-spin" />
                        <div className="text-center">
                            <div className="font-bold text-slate-800">Đã phát hiện xe</div>
                            <div className="text-sm text-slate-500 mt-1">Đang nhận diện và xử lý lượt xe...</div>
                        </div>
                    </div>
                </div>
            )}
            <div className="mx-auto" style={{ maxWidth: '1500px' }}>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div className="hidden lg:block lg:flex-1" />
                    <h1 className="text-4xl font-bold text-slate-800 flex items-center justify-center gap-3 mb-0">
                        <Car className="text-blue-600" size={40} />
                        <span>Nhận diện tự động</span>
                        <span
                            style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}
                            onMouseEnter={() => setShowFeeTooltip(true)}
                            onMouseLeave={() => setShowFeeTooltip(false)}
                        >
                            <button
                                type="button"
                                aria-label="Bảng giá khách vãng lai"
                                onClick={() => setShowFeeTooltip(prev => !prev)}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    width: '28px',
                                    height: '28px',
                                    borderRadius: '9999px',
                                    border: '1px solid #cbd5e1',
                                    backgroundColor: showFeeTooltip ? '#eff6ff' : '#ffffff',
                                    color: showFeeTooltip ? '#2563eb' : '#64748b',
                                    cursor: 'pointer',
                                    padding: 0
                                }}
                            >
                                <HelpCircle size={18} />
                            </button>
                            {showFeeTooltip && (
                                <div
                                    style={{
                                        position: 'absolute',
                                        top: '100%',
                                        left: '50%',
                                        transform: 'translateX(-50%)',
                                        marginTop: '8px',
                                        width: '560px',
                                        maxWidth: '92vw',
                                        maxHeight: '80vh',
                                        overflowY: 'auto',
                                        backgroundColor: '#ffffff',
                                        color: '#1e293b',
                                        border: '1px solid #cbd5e1',
                                        borderRadius: '12px',
                                        padding: '14px 16px',
                                        boxShadow: '0 10px 25px rgba(15, 23, 42, 0.16)',
                                        fontSize: '13px',
                                        fontWeight: 400,
                                        lineHeight: 1.5,
                                        textAlign: 'left',
                                        zIndex: 1100
                                    }}
                                >
                                    <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '6px', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>
                                        Cách tính tiền khách vãng lai
                                    </div>
                                    <div style={{ marginBottom: '6px' }}>
                                        <strong>Xe máy:</strong> 4.000đ / lượt
                                    </div>
                                    <div>
                                        <strong>Ô tô (tính theo giờ khi ra):</strong>
                                        <ul style={{ margin: '4px 0 0 18px', padding: 0, listStyleType: 'disc' }}>
                                            <li>Dưới 4 giờ: <strong>30.000đ</strong></li>
                                            <li>Từ 4 – 8 giờ: <strong>60.000đ</strong></li>
                                            <li>Từ 8 giờ – 1 ngày (24h): <strong>100.000đ</strong></li>
                                            <li>Sau 24h: <strong>+5.000đ / mỗi giờ</strong></li>
                                        </ul>
                                    </div>

                                    <div style={{ fontWeight: 700, color: '#0f172a', marginTop: '12px', marginBottom: '8px', borderTop: '1px solid #e2e8f0', paddingTop: '10px' }}>
                                        Mô phỏng cổng bãi xe
                                    </div>
                                    <div style={{ borderRadius: '8px', border: '1px solid #e2e8f0', overflow: 'hidden', backgroundColor: '#ffffff' }}>
                                        <img
                                            src={`${process.env.PUBLIC_URL || ''}/img/image.png`}
                                            alt="Mô phỏng cổng bãi xe"
                                            style={{ width: '100%', height: 'auto', display: 'block' }}
                                        />
                                    </div>
                                </div>
                            )}
                        </span>
                    </h1>
                    <div className="lg:flex-1 flex justify-end">
                        <div
                            className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 shadow-sm"
                            style={{ fontSize: '12px', lineHeight: 1.35 }}
                        >
                            <div className="font-semibold text-slate-800">
                                Giá vãng lai: <span className="font-normal">Xe máy <strong>4.000đ</strong>/lượt</span>
                            </div>
                            <div className="text-slate-600">
                                <strong>Ô tô:</strong> &lt;4h: <strong>30k</strong> · 4–8h: <strong>60k</strong> · 8–24h: <strong>100k</strong> · &gt;24h: <strong>+5k/h</strong>
                            </div>
                        </div>
                    </div>
                </div>

                <canvas ref={canvasRef} style={{ display: 'none' }} />

                {showCatchEventModal && latestCatchEvent && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-xl max-w-5xl w-full max-h-[00vh] overflow-y-auto">
                            <div className="p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-xl font-bold text-slate-800">Xe Vào Phát Hiện!</h3>
                                    <button
                                        onClick={() => setShowCatchEventModal(false)}
                                        className="text-slate-400 hover:text-slate-600 p-1"
                                    >
                                        <X size={20} />
                                    </button>
                                </div>

                                <div className="grid md:grid-cols-2 gap-6">
                                    <div className="space-y-4">
                                        <div>
                                            <h4 className="font-semibold text-slate-700 mb-2 text-sm">Frame trước:</h4>
                                            <div className="bg-slate-100 rounded-lg h-40 flex items-center justify-center border-2 border-slate-300 overflow-hidden">
                                                {latestCatchEvent.frameBefore ? (
                                                    <img src={latestCatchEvent.frameBefore} alt="Frame trước" className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="text-center text-slate-500">
                                                        <div className="text-2xl mb-1">📷</div>
                                                        <div className="text-xs">Không có</div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div>
                                            <h4 className="font-semibold text-slate-700 mb-2 text-sm">Frame sau:</h4>
                                            <div className="bg-slate-100 rounded-lg h-40 flex items-center justify-center border-2 border-slate-300 overflow-hidden">
                                                {latestCatchEvent.frameAfter ? (
                                                    <img src={latestCatchEvent.frameAfter} alt="Frame sau" className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="text-center text-slate-500">
                                                        <div className="text-2xl mb-1">📷</div>
                                                        <div className="text-xs">Không có</div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {latestCatchEvent.plate && (
                                            <div className="bg-indigo-50 border-2 border-indigo-300 rounded-lg p-4">
                                                <h4 className="font-bold text-indigo-000 mb-2 text-sm">Biển số xe:</h4>
                                                <div className="text-xl font-bold text-indigo-000 text-center py-2 bg-white rounded border-2 border-indigo-400">
                                                    {latestCatchEvent.plate}
                                                </div>
                                                {latestCatchEvent.plateImage && (
                                                    <div className="mt-3">
                                                        <img
                                                            src={`data:image/jpeg;base64,${latestCatchEvent.plateImage}`}
                                                            alt="Processed plate"
                                                            className="w-full rounded border border-indigo-200"
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <div className="space-y-4">
                                        <div className="bg-green-50 border-2 border-green-300 rounded-lg p-4">
                                            <div className="space-y-3">
                                                <div>
                                                    <span className="font-semibold text-green-000 text-sm">Thời gian:</span>
                                                    <div className="text-green-000 font-medium text-lg">{latestCatchEvent.timestamp}</div>
                                                </div>
                                                <div>
                                                    <span className="font-semibold text-green-000 text-sm">Số xe:</span>
                                                    <div className="text-green-000 font-bold text-lg">{latestCatchEvent.vehicleCount} chiếc</div>
                                                </div>
                                                <div>
                                                    <span className="font-semibold text-green-000 text-sm">Camera:</span>
                                                    <div className="text-green-000 font-medium">Cam {parseInt(selectedCamera) + 1}</div>
                                                </div>
                                                <div>
                                                    <span className="font-semibold text-green-000 text-sm">Xử lý:</span>
                                                    <div className="text-green-000 font-medium">{latestCatchEvent.inferenceTime.toFixed(1)}ms</div>
                                                </div>
                                            </div>
                                        </div>

                                        {!latestCatchEvent.plate && config.autoDetectPlate && (
                                            <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-3 text-sm text-yellow-000">
                                                Không phát hiện biển số
                                            </div>
                                        )}

                                        {latestCatchEvent.detections.length > 0 && (
                                            <div>
                                                <h4 className="font-semibold text-slate-800 mb-3">Chi tiết các xe:</h4>
                                                <div className="space-y-2">
                                                    {latestCatchEvent.detections.map((det, idx) => (
                                                        <div key={idx} className="bg-slate-50 rounded-lg p-3 border border-slate-300">
                                                            <div className="flex items-center justify-between mb-2">
                                                                <span className="font-semibold text-slate-800 capitalize">
                                                                    {formatVehicleTypeLabel(det.class_name)}
                                                                </span>
                                                                <span className="text-sm text-green-700 font-bold bg-green-100 px-3 py-1 rounded-full">
                                                                    {(det.confidence * 100).toFixed(1)}%
                                                                </span>
                                                            </div>
                                                            <div className="text-sm text-slate-600">
                                                                <span>Diện tích: {det.area?.toLocaleString()}px²</span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        <button
                                            onClick={() => setShowCatchEventModal(false)}
                                            className="w-full px-4 py-3 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-colors font-semibold"
                                        >
                                            Đóng
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div className="row g-4 mx-0 align-items-start">
                    <div className="col-lg-9" style={{ minWidth: 0 }}>
                        <div className="grid lg:grid-cols-2 gap-6 mb-6">
                            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                                <div className="p-4 border-b border-slate-100">
                                    <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                                        <Camera size={20} />
                                        Video gốc (Camera 1 - Biển số)
                                    </h3>
                                    <div className="text-xs text-slate-500 mt-1">
                                        {isLocalStreaming && localVideoRef.current ?
                                            `${localVideoRef.current.videoWidth || '?'}x${localVideoRef.current.videoHeight || '?'}px` :
                                            'Không hoạt động'
                                        }
                                        {config.syncMode && <span className="ml-2 text-purple-600">Đồng bộ</span>}
                                    </div>
                                </div>
                                <div className="relative bg-slate-800 aspect-video">
                                    <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                                    {isLocalStreaming && (
                                        <div className="absolute top-3 left-3 bg-green-600 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
                                            <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                                            LOCAL LIVE
                                        </div>
                                    )}
                                    <div className="absolute top-3 right-3 bg-slate-800/90 text-white text-xs font-medium px-2 py-1 rounded-full">
                                        Camera 1
                                    </div>
                                    {!isLocalStreaming && (
                                        <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                                            <div className="text-center">
                                                <Camera size={40} className="mx-auto mb-3 opacity-50" />
                                                <p className="text-lg font-medium">Camera chưa được bật</p>
                                                <p className="text-sm">Chọn camera và nhấn Bật Camera</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                                <div className="p-4 border-b border-slate-100">
                                    <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                                        <Zap size={20} />
                                        Video YOLO (AI Processing Camera 2)
                                    </h3>
                                    <div className="text-xs text-slate-500 mt-1">
                                        {receivedFrame ? 'Nhận dữ liệu từ server' : 'Chờ dữ liệu'}
                                        {config.syncMode && <span className="ml-2 text-purple-600">Đồng bộ</span>}
                                    </div>
                                </div>
                                <div className="relative bg-slate-800 aspect-video">
                                    {receivedFrame ? (
                                        <img src={receivedFrame} alt="YOLO Processed Stream" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                                            <div className="text-center">
                                                <Zap size={40} className="mx-auto mb-3 opacity-50" />
                                                <p className="text-lg font-medium">
                                                    {isConnected ?
                                                        (isServerStreaming ? 'Chờ khung hình từ server' :
                                                            config.syncMode ? 'Bật camera để tự động stream' : 'Stream chưa được bắt đầu') :
                                                        'Chưa kết nối server'}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                    {isServerStreaming && receivedFrame && (
                                        <div className="absolute top-3 left-3 bg-red-600 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
                                            <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                                            YOLO LIVE
                                        </div>
                                    )}
                                    <div className="absolute top-3 right-3 bg-slate-800/90 text-white text-xs font-medium px-2 py-1 rounded-full">
                                        Camera 2
                                    </div>
                                    {detectionCount > 0 && (
                                        <div className="absolute bottom-3 right-3 bg-slate-800/90 text-white text-xs font-medium px-2 py-1 rounded-full">
                                            {detectionCount} đối tượng
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 mb-6">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                                <div>
                                    <h3 className="text-lg font-semibold text-slate-800">Ảnh chụp khi nhận diện</h3>
                                    <p className="text-sm text-slate-500 mt-1">
                                        {latestCatchEvent
                                            ? `Lần chụp gần nhất: ${latestCatchEvent.fullTimestamp || latestCatchEvent.timestamp}`
                                            : 'Ảnh sẽ xuất hiện tại đây khi hệ thống trigger sự kiện xe.'}
                                    </p>
                                </div>
                                {latestCatchEvent?.plate && (
                                    <span className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 font-mono font-bold text-blue-800">
                                        {latestCatchEvent.plate}
                                    </span>
                                )}
                            </div>

                            <div className="grid md:grid-cols-2 gap-4">
                                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                                    <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                                        <Camera size={16} /> Ảnh camera biển số
                                    </div>
                                    <div className="flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-slate-900">
                                        {latestCatchEvent?.imageFront ? (
                                            <img
                                                src={latestCatchEvent.imageFront}
                                                alt="Ảnh chụp camera biển số"
                                                className="h-full w-full object-contain"
                                            />
                                        ) : (
                                            <div className="px-4 text-center text-sm text-slate-400">
                                                <Camera size={28} className="mx-auto mb-2 opacity-70" />
                                                Chờ chụp ảnh biển số
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                                    <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                                        <Zap size={16} /> Ảnh camera khuôn mặt
                                    </div>
                                    <div className="flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-slate-900">
                                        {latestCatchEvent?.imageBack ? (
                                            <img
                                                src={latestCatchEvent.imageBack}
                                                alt="Ảnh chụp camera khuôn mặt"
                                                className="h-full w-full object-contain"
                                            />
                                        ) : (
                                            <div className="px-4 text-center text-sm text-slate-400">
                                                <Webcam size={28} className="mx-auto mb-2 opacity-70" />
                                                Chờ chụp ảnh khuôn mặt
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {catchEventHistory.length > 0 && (
                            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
                                <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                                    <Car size={20} className="text-orange-600" />
                                    Lịch sử sự kiện xe ra/vào ({catchEventHistory.length})
                                </h3>
                                <div className="space-y-3 max-h-64 overflow-y-auto">
                                    {catchEventHistory.map((event, eventIdx) => (
                                        <div key={event.id} className="flex items-start justify-between gap-3 p-3 bg-orange-50 rounded-lg border border-orange-200">
                                            <div className="flex-1" style={{ minWidth: 0 }}>
                                                <div className="font-medium text-slate-800">
                                                    Xe {catchEventHistory.length - eventIdx} - {formatVehicleTypes(event.detections)}
                                                    {event.plate && <span className="ml-2 text-blue-700 font-bold"> | Biển số: {event.plate}</span>}
                                                </div>
                                                <div className="text-sm text-slate-500 mt-1">
                                                    {event.fullTimestamp} | {event.inferenceTime.toFixed(2)}ms | Camera {parseInt(selectedCamera) + 1}
                                                </div>
                                                <div className="text-sm text-slate-700 mt-2 flex flex-wrap gap-3">
                                                    <span><strong>Lượt:</strong> {formatTurnLabel(event.mode)}</span>
                                                    <span>
                                                        <strong>Trạng thái:</strong>{' '}
                                                        <span className={event.isSuccess === true ? 'text-green-700 font-semibold' : event.isSuccess === false ? 'text-red-600 font-semibold' : 'text-slate-600'}>
                                                            {event.status || 'Đang xử lý'}
                                                        </span>
                                                    </span>
                                                    <span><strong>Khách hàng:</strong> {event.customerType || 'Đang tra cứu'}</span>
                                                </div>
                                                {event.user && (
                                                    <div className="text-sm text-slate-700 mt-1 flex flex-wrap gap-3">
                                                        <span><strong>Họ tên:</strong> {event.user.name || '---'}</span>
                                                        <span><strong>Mã người dùng:</strong> {event.user.userCode || '---'}</span>
                                                        <span><strong>SĐT:</strong> {event.user.phoneNumber || '---'}</span>
                                                        <span><strong>Email:</strong> {event.user.email || '---'}</span>
                                                        <span><strong>Vai trò:</strong> {event.user.role || '---'}</span>
                                                        <span><strong>Gói:</strong> {event.user.activePackage?.packageName || 'Không có'}</span>
                                                    </div>
                                                )}
                                                <div className="text-sm text-slate-700 mt-1 flex flex-wrap gap-3">
                                                    <span><strong>Vào:</strong> {event.timeIn ? new Date(event.timeIn).toLocaleString('vi-VN') : '---'}</span>
                                                    <span><strong>Ra:</strong> {event.timeOut ? new Date(event.timeOut).toLocaleString('vi-VN') : '---'}</span>
                                                    {['VÀO', 'RA'].includes(formatTurnLabel(event.mode)) && (
                                                        <span>
                                                            <strong>Phương thức:</strong>{' '}
                                                            {formatTurnLabel(event.mode) === 'RA' ? 'Ra bằng cổng tự động' : 'Vào bằng cổng tự động'}
                                                        </span>
                                                    )}
                                                    <span><strong>Phí:</strong> {formatEventFeeLabel(event)}</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2" style={{ flexShrink: 0 }}>
                                                <button
                                                    onClick={() => setSelectedHistoryEvent(event)}
                                                    className="flex items-center gap-1 px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                                                >
                                                    <Eye size={14} />
                                                    Xem
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setCatchEventHistory(prev => prev.filter(item => item.id !== event.id));
                                                        if (selectedHistoryEvent?.id === event.id) {
                                                            setSelectedHistoryEvent(null);
                                                        }
                                                    }}
                                                    className="flex items-center gap-1 px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                                                >
                                                    <Trash2 size={14} />
                                                    Xóa
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex gap-2 mt-4">
                                    <button
                                        onClick={() => setShowClearAllConfirm(true)}
                                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                                    >
                                        Xóa tất cả
                                    </button>
                                    <button
                                        onClick={() => {
                                            const csvContent = "data:text/csv;charset=utf-8," +
                                                "Timestamp,Vehicle Count,Vehicle Types,Plate Number,Inference Time (ms),Camera,Room ID\n" +
                                                catchEventHistory.map(e =>
                                                    `"${e.fullTimestamp}",${e.vehicleCount},"${formatVehicleTypes(e.detections)}","${e.plate || 'N/A'}",${e.inferenceTime.toFixed(2)},Camera ${parseInt(selectedCamera) + 1},"${e.roomId}"`
                                                ).join("\n");

                                            const encodedUri = encodeURI(csvContent);
                                            const link = document.createElement("a");
                                            link.setAttribute("href", encodedUri);
                                            link.setAttribute("download", `smartgate_events_${new Date().toISOString().slice(0, 10)}.csv`);
                                            document.body.appendChild(link);
                                            link.click();
                                            document.body.removeChild(link);
                                        }}
                                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                                    >
                                        Xuất CSV
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="col-lg-3" style={{ minWidth: 0 }}>
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4" style={{ position: 'sticky', top: '1rem' }}>
                            {/* Điều khiển camera */}
                            <div className="d-flex flex-column gap-2 pb-3 border-bottom">
                                <div className="relative">
                                    <button
                                        onClick={() => setShowCameraSelector(!showCameraSelector)}
                                        className="w-100 flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
                                    >
                                        <Video size={14} />
                                        Camera {parseInt(selectedCamera) + 1}
                                    </button>
                                    {showCameraSelector && (
                                        <div className="absolute top-full left-0 mt-2 w-100 bg-white border border-slate-200 rounded-lg shadow-lg z-10">
                                            {availableCameras.map((camera) => (
                                                <button
                                                    key={camera.index}
                                                    onClick={() => {
                                                        handleCameraChange(camera.index);
                                                        setShowCameraSelector(false);
                                                    }}
                                                    className={`w-full text-left px-4 py-2 hover:bg-slate-50 ${selectedCamera === camera.index ? 'bg-blue-50 text-blue-700 font-medium' : 'text-slate-700'} first:rounded-t-lg last:rounded-b-lg`}
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <Webcam size={16} />
                                                        <span>{camera.label}</span>
                                                        {selectedCamera === camera.index && <CheckCircle size={16} className="ml-auto" />}
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <button
                                    onClick={startLocalCamera}
                                    disabled={isLocalStreaming}
                                    className="w-100 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
                                >
                                    <Camera size={14} />
                                    {isLocalStreaming ? 'Camera đang bật' : 'Bật Camera'}
                                </button>

                                <button
                                    onClick={stopLocalStream}
                                    disabled={!isLocalStreaming}
                                    className="w-100 flex items-center justify-center gap-2 px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
                                >
                                    <Square size={14} />
                                    Dừng Camera
                                </button>
                            </div>

                            {/* Trạng thái hệ thống */}
                            <div className="py-3 border-bottom">
                                <div className="flex flex-wrap gap-2">
                                    <div style={{ display: 'none' }} className={`flex items-center gap-2 px-3 py-1 rounded-lg ${isConnected ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                                        {isConnected ? <Wifi size={14} /> : <WifiOff size={14} />}
                                        <span className="font-medium text-xs">{isConnected ? 'Kết nối' : 'Mất kết nối'}</span>
                                    </div>

                                    <div style={{ display: 'none' }} className={`flex items-center gap-2 px-3 py-1 rounded-lg ${config.syncMode ? 'bg-purple-50 text-purple-700 border border-purple-200' : 'bg-gray-50 text-gray-600 border border-gray-200'}`}>
                                        <Monitor size={14} />
                                        <span className="font-medium text-xs">{config.syncMode ? 'Đồng bộ ON' : 'Đồng bộ OFF'}</span>
                                    </div>

                                    <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                                        <Webcam size={14} />
                                        <span className="font-medium text-xs">Camera {parseInt(selectedCamera) + 1}</span>
                                    </div>

                                    <div style={{ display: 'none' }} className={`flex items-center gap-2 px-3 py-1 rounded-lg ${config.autoDetectPlate ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-gray-50 text-gray-600 border border-gray-200'}`}>
                                        <span className="font-medium text-xs">{config.autoDetectPlate ? 'Auto Plate ON' : 'Auto Plate OFF'}</span>
                                    </div>

                                    {isDetectingPlate && (
                                        <div style={{ display: 'none' }} className="flex items-center gap-2 px-3 py-1 bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg">
                                            <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                                            <span className="font-medium text-xs">Đang detect biển số...</span>
                                        </div>
                                    )}

                                    {(isServerStreaming || isLocalStreaming) && (
                                        <div className="flex items-center gap-2 px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded-lg">
                                            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                                            <span className="font-medium text-xs">LIVE</span>
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600 mt-3">
                                    <div className="flex items-center gap-1">
                                        <Car size={14} />
                                        <span>Xe đã qua trong phiên này:</span>
                                        <span className="font-medium text-orange-600">{catchEventHistory.length}</span>
                                    </div>
                                    {lastPlateResult?.plate && !['unknown', 'unknow'].includes(String(lastPlateResult.plate).toLowerCase()) && (
                                        <span className="font-bold text-blue-700">{lastPlateResult.plate}</span>
                                    )}
                                </div>
                            </div>

                            {/* Thông tin trạm */}
                            <div className="pt-3">
                                <div className="grid grid-cols-2 gap-2 text-center">
                                    <div className="bg-slate-50 rounded-lg p-3">
                                        <div className="text-xs text-slate-500">Mã máy trạm</div>
                                        <div className="font-bold text-slate-800 mt-1">{stationaryId || '---'}</div>
                                    </div>
                                    <div className="bg-slate-50 rounded-lg p-3">
                                        <div className="text-xs text-slate-500">Tên bãi đỗ</div>
                                        <div className="font-bold text-slate-800 mt-1">
                                            {stationaryData?.name || stationaryData?.parkingLotName || stationaryData?.description || '---'}
                                        </div>
                                    </div>
                                    <div className="bg-slate-50 rounded-lg p-3">
                                        <div className="text-xs text-slate-500">Chỗ còn trống</div>
                                        <div className="font-bold text-blue-600 mt-1">
                                            {stationaryData?.availableSlots ?? stationaryData?.availableSpots ?? stationaryData?.capacity ?? '---'}
                                        </div>
                                    </div>
                                    <div className="bg-slate-50 rounded-lg p-3">
                                        <div className="text-xs text-slate-500">Trạng thái</div>
                                        <div className={`font-bold mt-1 ${(stationaryData?.availableSlots ?? stationaryData?.availableSpots ?? stationaryData?.capacity ?? 0) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                            {(stationaryData?.availableSlots ?? stationaryData?.availableSpots ?? stationaryData?.capacity) == null
                                                ? '---'
                                                : ((stationaryData?.availableSlots ?? stationaryData?.availableSpots ?? stationaryData?.capacity ?? 0) > 0 ? 'Còn chỗ' : 'Đầy chỗ')}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {selectedHistoryEvent && (
                    <div
                        style={{
                            position: 'fixed',
                            inset: 0,
                            backgroundColor: 'rgba(15, 23, 42, 0.55)',
                            zIndex: 1050,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '1rem'
                        }}
                        onClick={() => setSelectedHistoryEvent(null)}
                    >
                        <div
                            className="bg-white rounded-xl w-full p-6 shadow-2xl"
                            style={{ maxWidth: '880px', maxHeight: '90vh', overflowY: 'auto' }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-xl font-bold text-slate-800 mb-0">
                                    Chi tiết sự kiện xe {selectedHistoryEvent.plate ? `- ${selectedHistoryEvent.plate}` : ''}
                                </h3>
                                <button
                                    onClick={() => setSelectedHistoryEvent(null)}
                                    className="text-slate-400 hover:text-slate-600 p-1"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="grid md:grid-cols-2 gap-4 mb-4">
                                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                                    <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                                        <Camera size={16} /> Ảnh camera biển số
                                    </div>
                                    <div className="flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-slate-900">
                                        {selectedHistoryEvent.imageFront ? (
                                            <img
                                                src={selectedHistoryEvent.imageFront}
                                                alt="Ảnh camera biển số"
                                                className="h-full w-full object-contain"
                                            />
                                        ) : (
                                            <span className="text-sm text-slate-400">Không có ảnh</span>
                                        )}
                                    </div>
                                </div>

                                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                                    <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                                        <Webcam size={16} /> Ảnh camera khuôn mặt
                                    </div>
                                    <div className="flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-slate-900">
                                        {selectedHistoryEvent.imageBack ? (
                                            <img
                                                src={selectedHistoryEvent.imageBack}
                                                alt="Ảnh camera khuôn mặt"
                                                className="h-full w-full object-contain"
                                            />
                                        ) : (
                                            <span className="text-sm text-slate-400">Không có ảnh</span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 text-sm text-slate-700 space-y-2 mb-4">
                                <div className="flex flex-wrap gap-4">
                                    <span><strong>Loại xe:</strong> {formatVehicleTypes(selectedHistoryEvent.detections)}</span>
                                    <span><strong>Biển số:</strong> {selectedHistoryEvent.plate || '---'}</span>
                                    <span><strong>Lượt:</strong> {formatTurnLabel(selectedHistoryEvent.mode)}</span>
                                    <span>
                                        <strong>Trạng thái:</strong>{' '}
                                        <span className={selectedHistoryEvent.isSuccess === true ? 'text-green-700 font-semibold' : selectedHistoryEvent.isSuccess === false ? 'text-red-600 font-semibold' : 'text-slate-600'}>
                                            {selectedHistoryEvent.status || 'Đang xử lý'}
                                        </span>
                                    </span>
                                    <span><strong>Khách hàng:</strong> {selectedHistoryEvent.customerType || 'Đang tra cứu'}</span>
                                    <span><strong>Thời gian ghi nhận:</strong> {selectedHistoryEvent.fullTimestamp}</span>
                                </div>
                                {selectedHistoryEvent.user && (
                                    <div className="flex flex-wrap gap-4">
                                        <span><strong>Họ tên:</strong> {selectedHistoryEvent.user.name || '---'}</span>
                                        <span><strong>Mã người dùng:</strong> {selectedHistoryEvent.user.userCode || '---'}</span>
                                        <span><strong>SĐT:</strong> {selectedHistoryEvent.user.phoneNumber || '---'}</span>
                                        <span><strong>Email:</strong> {selectedHistoryEvent.user.email || '---'}</span>
                                        <span><strong>Vai trò:</strong> {selectedHistoryEvent.user.role || '---'}</span>
                                        <span><strong>Gói:</strong> {selectedHistoryEvent.user.activePackage?.packageName || 'Không có'}</span>
                                    </div>
                                )}
                                <div className="flex flex-wrap gap-4">
                                    <span><strong>Vào:</strong> {selectedHistoryEvent.timeIn ? new Date(selectedHistoryEvent.timeIn).toLocaleString('vi-VN') : '---'}</span>
                                    <span><strong>Ra:</strong> {selectedHistoryEvent.timeOut ? new Date(selectedHistoryEvent.timeOut).toLocaleString('vi-VN') : '---'}</span>
                                    {['VÀO', 'RA'].includes(formatTurnLabel(selectedHistoryEvent.mode)) && (
                                        <span>
                                            <strong>Phương thức:</strong>{' '}
                                            {formatTurnLabel(selectedHistoryEvent.mode) === 'RA' ? 'Ra bằng cổng tự động' : 'Vào bằng cổng tự động'}
                                        </span>
                                    )}
                                    <span><strong>Phí:</strong> {formatEventFeeLabel(selectedHistoryEvent)}</span>
                                </div>
                            </div>

                            <div className="flex justify-end">
                                <button
                                    onClick={() => setSelectedHistoryEvent(null)}
                                    className="px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-colors font-medium"
                                >
                                    Đóng
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {showClearAllConfirm && (
                    <div
                        style={{
                            position: 'fixed',
                            inset: 0,
                            backgroundColor: 'rgba(15, 23, 42, 0.55)',
                            zIndex: 1050,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '1rem'
                        }}
                        onClick={() => setShowClearAllConfirm(false)}
                    >
                        <div
                            className="bg-white rounded-xl w-full p-6 shadow-2xl"
                            style={{ maxWidth: '420px' }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <h3 className="text-lg font-bold text-slate-800 mb-2">Xác nhận xóa tất cả</h3>
                            <p className="text-sm text-slate-600 mb-4">
                                Bạn có chắc chắn muốn xóa toàn bộ <strong>{catchEventHistory.length}</strong> mục trong lịch sử sự kiện xe ra/vào không?
                            </p>
                            <div className="flex justify-end gap-2">
                                <button
                                    onClick={() => setShowClearAllConfirm(false)}
                                    className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors font-medium"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={() => {
                                        setCatchEventHistory([]);
                                        setSelectedHistoryEvent(null);
                                        setShowClearAllConfirm(false);
                                    }}
                                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                                >
                                    Xóa tất cả
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {pendingConfirmExit && (
                    <div
                        style={{
                            position: 'fixed',
                            inset: 0,
                            backgroundColor: 'rgba(15, 23, 42, 0.65)',
                            zIndex: 1060,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '1rem'
                        }}
                    >
                        <div
                            className="bg-white rounded-xl w-full p-6 shadow-2xl border-2 border-yellow-400"
                            style={{ maxWidth: '720px' }}
                        >
                            <div className="flex items-center justify-between mb-3 pb-2 border-b border-yellow-200">
                                <h3 className="text-xl font-bold text-yellow-700 mb-0">
                                    ⚠️ Cảnh báo khuôn mặt người điều khiển - {pendingConfirmExit.plate}
                                </h3>
                            </div>

                            <div className="p-3 mb-4 rounded-lg bg-yellow-50 border border-yellow-300 text-sm text-yellow-900">
                                <div className="font-semibold mb-1">{pendingConfirmExit.message}</div>
                                <div>
                                    <strong>Khách hàng:</strong> {pendingConfirmExit.customerType}
                                    {pendingConfirmExit.user?.name ? ` (${pendingConfirmExit.user.name})` : ''}
                                    {pendingConfirmExit.fee != null ? ` | Phí: ${Number(pendingConfirmExit.fee).toLocaleString('vi-VN')} VNĐ` : ''}
                                </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-4 mb-4">
                                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                                    <div className="text-xs font-semibold text-slate-600 mb-1">Ảnh biển số</div>
                                    <div className="aspect-video bg-slate-900 rounded overflow-hidden flex items-center justify-center">
                                        {pendingConfirmExit.imageFront ? (
                                            <img src={pendingConfirmExit.imageFront} alt="Biển số" className="h-full w-full object-contain" />
                                        ) : <span className="text-xs text-slate-400">Không có ảnh</span>}
                                    </div>
                                </div>
                                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                                    <div className="text-xs font-semibold text-slate-600 mb-1">Ảnh camera khuôn mặt</div>
                                    <div className="aspect-video bg-slate-900 rounded overflow-hidden flex items-center justify-center">
                                        {pendingConfirmExit.imageBack ? (
                                            <img src={pendingConfirmExit.imageBack} alt="Khuôn mặt" className="h-full w-full object-contain" />
                                        ) : <span className="text-xs text-slate-400">Không có ảnh</span>}
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    disabled={isConfirmingExit}
                                    onClick={async () => {
                                        setIsConfirmingExit(true);
                                        try {
                                            const res = await confirmAutoExit({ confirmToken: pendingConfirmExit.confirmToken, approve: false });
                                            const msg = res?.EM || 'Đã chặn lượt xe ra.';
                                            setCatchEventHistory(prev => prev.map(item =>
                                                item.id === pendingConfirmExit.eventId
                                                    ? { ...item, status: `Bị chặn: ${msg}`, isSuccess: false }
                                                    : item
                                            ));
                                            setLatestCatchEvent(prev => prev?.id === pendingConfirmExit.eventId
                                                ? { ...prev, status: `Bị chặn: ${msg}`, isSuccess: false }
                                                : prev);
                                            toast.error(`❌ ${pendingConfirmExit.plate} - ${msg}`, { toastId: 'gate-event' });
                                            if (config.enableSound) playGateAlert('error');
                                        } finally {
                                            setIsConfirmingExit(false);
                                            pendingConfirmRef.current = false;
                                            setPendingConfirmExit(null);
                                        }
                                    }}
                                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold"
                                >
                                    ❌ Chặn không cho ra
                                </button>
                                <button
                                    type="button"
                                    disabled={isConfirmingExit}
                                    onClick={async () => {
                                        setIsConfirmingExit(true);
                                        try {
                                            const res = await confirmAutoExit({ confirmToken: pendingConfirmExit.confirmToken, approve: true });
                                            const dt = res?.DT || {};
                                            const ok = [1, 2].includes(+res?.EC);
                                            const newestStationData = await refreshStationaryData();
                                            setCatchEventHistory(prev => prev.map(item =>
                                                item.id === pendingConfirmExit.eventId
                                                    ? {
                                                        ...item,
                                                        status: ok ? 'Thành công (Bảo vệ xác nhận)' : `Bị chặn: ${res?.EM || 'Thất bại'}`,
                                                        isSuccess: ok,
                                                        timeOut: dt.timeOut || new Date().toISOString(),
                                                        fee: dt.amount ?? dt.totalFee ?? dt.parkingFee ?? item.fee,
                                                        station: newestStationData,
                                                    }
                                                    : item
                                            ));
                                            setLatestCatchEvent(prev => prev?.id === pendingConfirmExit.eventId
                                                ? {
                                                    ...prev,
                                                    status: ok ? 'Thành công (Bảo vệ xác nhận)' : `Bị chặn: ${res?.EM || 'Thất bại'}`,
                                                    isSuccess: ok,
                                                    timeOut: dt.timeOut || new Date().toISOString(),
                                                    fee: dt.amount ?? dt.totalFee ?? dt.parkingFee ?? prev.fee,
                                                    station: newestStationData,
                                                }
                                                : prev);
                                            if (ok) {
                                                lastProcessedPlateRef.current = { plate: pendingConfirmExit.plate, time: Date.now() };
                                                toast.success(`✅ ${pendingConfirmExit.plate} - Đã xác nhận cho xe ra!`, { toastId: 'gate-event' });
                                                if (config.enableSound) playGateAlert('success');
                                            } else {
                                                toast.error(`❌ ${pendingConfirmExit.plate} - ${res?.EM || 'Thất bại'}`, { toastId: 'gate-event' });
                                                if (config.enableSound) playGateAlert('error');
                                            }
                                        } finally {
                                            setIsConfirmingExit(false);
                                            pendingConfirmRef.current = false;
                                            setPendingConfirmExit(null);
                                        }
                                    }}
                                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold"
                                >
                                    {isConfirmingExit ? 'Đang xử lý...' : '✅ Xác nhận cho xe ra'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                <div className="text-center text-sm text-slate-500 mt-0 py-4 border-t border-slate-200">
                    <p>SmartGate YOLO + Plate Detection System | Made with React + Socket.IO + Python</p>
                    <p className="mt-1 text-xs">
                        Camera: {parseInt(selectedCamera) + 1} | Sync: {config.syncMode ? 'ON' : 'OFF'} | Auto Plate: {config.autoDetectPlate ? 'ON' : 'OFF'} | Events: {catchEventHistory.length}
                    </p>
                </div>
            </div>
        </div>
    );
}
