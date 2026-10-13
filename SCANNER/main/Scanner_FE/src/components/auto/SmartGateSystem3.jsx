import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Camera, Play, Square, Wifi, WifiOff, Zap, Settings, AlertCircle, CheckCircle, Clock, Car, X, Bell, BellOff, Video, Monitor, Webcam } from 'lucide-react'
import { useSelector } from 'react-redux';
import { base64ToBlob } from '../../util/convertImgFile';
import { recognizePlateAutomatic } from '../../services/api';
import { haandleGetParkingLotInfo } from '../../services/employeeServices';
import { toast } from 'react-toastify';
import { announceVehicleStatus } from '../../util/vehicleAudio';

// Production runs YOLO on the VPS, while camera frames come from this browser.
const YOLO_CAMERA_SOURCE = 'browser';

const mapVideoDevices = (devices) => devices
    .filter(device => device.kind === 'videoinput')
    .map((device, index) => ({
        deviceId: device.deviceId,
        label: device.label || `Camera ${index + 1}`,
        index: index.toString()
    }));

const logAvailableCameras = (cameras, stage) => {
    console.group(`Available cameras - ${stage}`);
    console.table(cameras.map(camera => ({
        index: camera.index,
        label: camera.label,
        deviceId: camera.deviceId
    })));
    console.groupEnd();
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
            const s = io(serverUrl, {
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
    const [totalDetections, setTotalDetections] = useState(0);
    const [lastInferenceTime, setLastInferenceTime] = useState(0);
    const [showSettings, setShowSettings] = useState(false);

    const [imageBack, setImageBack] = useState(null);
    const [stationaryData, setStationaryData] = useState({});

    const [availableCameras, setAvailableCameras] = useState([]);
    const [selectedCamera, setSelectedCamera] = useState('0');
    const [showCameraSelector, setShowCameraSelector] = useState(false);
    const selectedCameraInfo = availableCameras.find(camera => camera.index === selectedCamera);
    const selectedCameraLabel = selectedCameraInfo?.label || `Camera ${parseInt(selectedCamera, 10) + 1}`;

    const [notificationsEnabled, setNotificationsEnabled] = useState(false);
    const [notificationPermission, setNotificationPermission] = useState(
        typeof Notification !== 'undefined' ? Notification?.permission : 'default'
    );

    const [catchEventHistory, setCatchEventHistory] = useState([]);
    const [showCatchEventModal, setShowCatchEventModal] = useState(false);
    const [latestCatchEvent, setLatestCatchEvent] = useState(null);

    const [isDetectingPlate, setIsDetectingPlate] = useState(false);
    const [isProcessingEvent, setIsProcessingEvent] = useState(false);
    const [lastPlateResult, setLastPlateResult] = useState(null);

    const [config, setConfig] = useState({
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

            const sourceWidth = video.videoWidth;
            const sourceHeight = video.videoHeight;
            const scale = Math.min(1, 640 / sourceWidth);
            canvas.width = Math.round(sourceWidth * scale);
            canvas.height = Math.round(sourceHeight * scale);
            context.drawImage(video, 0, 0, canvas.width, canvas.height);

            return canvas.toDataURL("image/jpeg", 0.8);
        } catch (err) {
            console.error("Lỗi khi chụp frame:", err);
            return null;
        }
    }, [isLocalStreaming]);

    const captureAndDetectPlate = useCallback(async () => {
        if (!localVideoRef.current || !canvasRef.current || !isLocalStreaming) {
            console.warn('Camera chưa sẵn sàng để chụp ảnh');
            return null;
        }

        setIsDetectingPlate(true);

        try {
            const canvas = canvasRef.current;
            const video = localVideoRef.current;
            const context = canvas.getContext("2d");

            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;

            context.drawImage(video, 0, 0, canvas.width, canvas.height);

            return new Promise((resolve) => {
                canvas.toBlob(async (blob) => {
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
                        resolve(data);
                    } catch (err) {
                        console.error("Lỗi khi detect biển số:", err);
                        setIsDetectingPlate(false);
                        resolve(null);
                    }
                }, "image/jpeg", 0.8);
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
                if (!navigator.mediaDevices?.enumerateDevices) {
                    throw new Error('Trình duyệt không hỗ trợ truy cập camera.');
                }

                const devices = await navigator.mediaDevices.enumerateDevices();
                const cameras = mapVideoDevices(devices);
                setAvailableCameras(cameras);
                logAvailableCameras(cameras, 'initial enumeration');
                setSelectedCamera(current =>
                    cameras.some(camera => camera.index === current)
                        ? current
                        : (cameras[0]?.index || '0')
                );
            } catch (error) {
                console.error('Error getting cameras:', error);
                setAvailableCameras([]);
                setError(error.message || 'Không thể đọc danh sách camera.');
            }
        };

        getCameras();

        navigator.mediaDevices?.addEventListener?.('devicechange', getCameras);
        return () => {
            navigator.mediaDevices?.removeEventListener?.('devicechange', getCameras);
        };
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

    useEffect(() => {
        if (typeof Notification !== 'undefined') {
            setNotificationPermission(Notification.permission);
            if (Notification.permission === "granted") setNotificationsEnabled(true);
        }
    }, []);

    // useEffect(() => {
    //     console.log('run update backImage');

    //     if (latestCatchEvent?.plateImage) {
    //         setImageBack(`data:image/jpeg;base64,${latestCatchEvent.plateImage}`);
    //     }
    // }, [receivedFrame]);


    // SỬA
    const runCatchEvent = useCallback(async (eventData) => {
        console.log('runCatchEvent triggered:', eventData);
        setIsProcessingEvent(true);
        try {

        // Chụp imageFront: Ảnh từ Camera Local (biển số xe)
        const imageFront = captureFrameAsBase64();
        console.log('imageFront (Camera Local - Biển số):', imageFront ? `✅ Có (${imageFront.substring(0, 30)}...)` : '❌ Không có');

        // Chụp imageBack: Ảnh từ YOLO Stream (khuôn mặt lái xe - đang fetch liên tục)
        // Sử dụng ref để lấy giá trị mới nhất của receivedFrame
        const imageBackData = receivedFrameRef.current || null;
        console.log('imageBackData (YOLO Stream - Face Recognition):', imageBackData ? `✅ Có (${imageBackData.substring(0, 30)}...)` : '❌ Không có');

        // Detect biển số (nếu bật)
        let plateInfo = null;
        if (config.autoDetectPlate && isLocalStreaming) {
            console.log('Đang chụp ảnh và detect biển số...');
            try {
                plateInfo = await captureAndDetectPlate();
            } catch (plateError) {
                console.error('Detect biển số lỗi, vẫn tiếp tục ghi nhận sự kiện xe:', plateError);
                plateInfo = null;
            }
        }

        const eventInfo = {
            id: Date.now(),
            timestamp: new Date().toLocaleTimeString('vi-VN'),
            fullTimestamp: new Date().toLocaleString('vi-VN'),
            vehicleCount: eventData.count || 0,
            detections: eventData.detections || [],
            inferenceTime: eventData.inference_ms || 0,
            roomId: eventData.room_id || roomId,
            plate: plateInfo?.plate || null,
            plateImage: plateInfo?.image || null,
            imageFront: imageFront,      // Ảnh từ camera local
            imageBack: imageBackData,    // Ảnh từ YOLO processing
            stationId: stationaryId,
            station: stationaryData,
            rawData: eventData
        };

        setLatestCatchEvent(eventInfo);
        setCatchEventHistory(prev => [eventInfo, ...prev.slice(0, 9)]);

        const vehicleTypes = eventData.detections?.map(d => d.class_name).join(", ") || "xe không xác định";
        const plateText = plateInfo?.plate ? `\nBiển số: ${plateInfo.plate}` : '\nBiển số: Không phát hiện';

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
                plateNumber: plateInfo?.plate || 'Không phát hiện',
                inferenceTime: eventInfo.inferenceTime,
                camera: parseInt(selectedCamera) + 1,
                roomId: eventInfo.roomId,
                detections: eventData.detections || [],
                capturedAt: new Date().toISOString()
            };

            console.log('============ SỰ KIỆN XE VÀO ============');
            console.log('Thông tin:', {
                timestamp: captureData.timestamp,
                vehicleCount: captureData.vehicleCount,
                vehicleTypes: captureData.vehicleTypes,
                plateNumber: captureData.plateNumber,
                inferenceTime: `${captureData.inferenceTime.toFixed(2)}ms`,
                camera: captureData.camera,
                roomId: captureData.roomId
            });

            // Gửi data lên backend
            let formData = new FormData();
            console.log('imageFront valid:', !!imageFront && imageFront.startsWith('data:image'));
            console.log('imageBackData valid:', !!imageBackData && imageBackData.startsWith('data:image'));

            // Chỉ convert sang Blob nếu có dữ liệu hợp lệ
            const blobFront = (imageFront && imageFront.startsWith('data:image')) ? base64ToBlob(imageFront) : null;
            const blobBack = (imageBackData && imageBackData.startsWith('data:image')) ? base64ToBlob(imageBackData) : null;

            console.log('blobFront:', blobFront instanceof Blob ? `Blob(${blobFront.size} bytes)` : 'null');
            console.log('blobBack:', blobBack instanceof Blob ? `Blob(${blobBack.size} bytes)` : 'null');

            if (blobFront) formData.append("imageFront", blobFront, "front.jpg");
            if (blobBack) formData.append("imageBack", blobBack, "back.jpg");
            // Thêm các logic khác nếu cần

            console.log('========================================');
            console.log('Data đầy đủ:', captureData);
            console.log('Ảnh: ', formData.get("imageFront") ? 'Có imageFront' : 'Không có imageFront', ', ', formData.get("imageBack") ? 'Có imageBack' : 'Không có imageBack');
            formData.append("data", JSON.stringify(captureData));
            console.log('========================================');

            if (captureData.plateNumber === 'Không phát hiện' || captureData.plateNumber === 'unknown') {
                toast.error(`Không phát hiện biển số`)
                if (config.enableSound) announceVehicleStatus('Xử lý xe thất bại. Không phát hiện biển số.');
                return;
            }

            // gửi reqest check ra vào
            const normalizedPlate = String(captureData.plateNumber)
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, '');
            if (!/^\d{2}[A-Z0-9]{1,2}\d{4,6}$/.test(normalizedPlate)) {
                toast.error(`Biển số không hợp lệ: ${captureData.plateNumber}. Vui lòng quét lại.`);
                if (config.enableSound) announceVehicleStatus('Xử lý xe thất bại. Biển số không hợp lệ.');
                return;
            }
            captureData.plateNumber = normalizedPlate;
            formData.set("data", JSON.stringify(captureData));

            let response = await recognizePlateAutomatic(formData);
            console.log('res: ', response);

            if (!response) {
                toast.error('Loi khong xac dinh')
                if (config.enableSound) announceVehicleStatus('Xử lý xe thất bại.');
                return;
            }

            const responseData = response?.DT || {};
            const rawUserInfo = responseData?.userInfo || responseData?.dataUser?.userInfo;
            const eventUser = rawUserInfo?.userData ||
                (rawUserInfo && typeof rawUserInfo === 'object' ? rawUserInfo : null);
            const activePackage = eventUser?.activePackage;
            const packageActive = activePackage &&
                ['ACTIVE', 'APPROVED', 'CANCELLED', 'CANCELED'].includes(String(activePackage.status || '').toUpperCase()) &&
                activePackage.expiresAt && new Date(activePackage.expiresAt) >= new Date();
            const newestStationData = await refreshStationaryData();
            const eventResult = {
                mode: responseData?.mode || null,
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

            if (+response.EC === 1) {
                toast.success(`${captureData.plateNumber} - ${response.EM} `)
                if (config.enableSound) announceVehicleStatus(responseData?.mode === 'OUT' ? 'Xe ra thành công.' : 'Xe vào thành công.');
                await new Promise(resolve => setTimeout(resolve, 1000)); // chờ 1s trước khi tiếp tục
                toast.info('Mời xe tiếp theo')
                return;
            }
            else if (+response.EC === 2) {
                toast.success(`${captureData.plateNumber} - ${response.EM} `)
                if (config.enableSound) announceVehicleStatus('Xe ra thành công. Vui lòng thu phí thủ công.');
                toast.warning('Khách vãng lai. Hãy kiểm tra và thu phí thủ công - 4000VND.')
                await new Promise(resolve => setTimeout(resolve, 7000)); // chờ 7s trước khi tiếp tục
                toast.info('Mời xe tiếp theo')
                return;
            }
            else if (+response.EC === 3) {
                toast.success(`${captureData.plateNumber} - ${response.EM} `)
                if (config.enableSound) announceVehicleStatus('Xe vào thành công. Khách vãng lai.');
                toast.warning('Khách vãng lai.')
                await new Promise(resolve => setTimeout(resolve, 7000)); // chờ 7s trước khi tiếp tục
                toast.info('Mời xe tiếp theo')
                return;
            }
            else {
                toast.error(` ${captureData.plateNumber} - ${response.EM} `)
                if (config.enableSound) announceVehicleStatus('Xử lý xe thất bại.');
                return;
            }

            // showToast(`VÀO THÀNH CÔNG: ${vehicleTypes} ${plateText}`, 'success');
        }

        setShowCatchEventModal(true);

        if (config.enableSound) {
            playVehicleArrivalSound();
        }
        } finally {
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

    const startLocalCamera = useCallback(async (requestedCameraIndex = null) => {
        let permissionStream = null;
        let stream = null;

        try {
            if (!navigator.mediaDevices?.getUserMedia || !navigator.mediaDevices?.enumerateDevices) {
                throw new Error('Trình duyệt không hỗ trợ camera. Hãy dùng Chrome hoặc Edge qua HTTPS.');
            }

            setError(null);
            const requestedIndex = typeof requestedCameraIndex === 'string'
                ? requestedCameraIndex
                : selectedCamera;

            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
                streamRef.current = null;
            }

            let refreshedCameras = mapVideoDevices(await navigator.mediaDevices.enumerateDevices());
            const labelsAreHidden = refreshedCameras.length === 0
                || refreshedCameras.every(camera => !camera.deviceId || /^Camera \d+$/.test(camera.label));

            if (labelsAreHidden) {
                permissionStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                refreshedCameras = mapVideoDevices(await navigator.mediaDevices.enumerateDevices());
            }

            if (refreshedCameras.length === 0) {
                throw new Error('Không tìm thấy camera nào trên thiết bị.');
            }

            setAvailableCameras(refreshedCameras);
            logAvailableCameras(refreshedCameras, 'after permission');

            const permissionDeviceId = permissionStream?.getVideoTracks()[0]?.getSettings()?.deviceId;
            const selectedDevice = refreshedCameras.find(camera => camera.index === requestedIndex)
                || refreshedCameras.find(camera => camera.deviceId === permissionDeviceId)
                || refreshedCameras[0];

            if (permissionStream && selectedDevice.deviceId === permissionDeviceId) {
                stream = permissionStream;
                permissionStream = null;
            } else {
                permissionStream?.getTracks().forEach(track => track.stop());
                permissionStream = null;

                try {
                    stream = await navigator.mediaDevices.getUserMedia({
                        video: {
                            deviceId: { exact: selectedDevice.deviceId },
                            width: { ideal: 1280 },
                            height: { ideal: 720 },
                            frameRate: { ideal: config.maxFps }
                        },
                        audio: false
                    });
                } catch (cameraError) {
                    if (cameraError?.name === 'NotAllowedError' || cameraError?.name === 'SecurityError') {
                        throw cameraError;
                    }

                    console.warn('Camera đã chọn không mở được, chuyển sang camera mặc định.', cameraError);
                    stream = await navigator.mediaDevices.getUserMedia({
                        video: {
                            width: { ideal: 1280 },
                            height: { ideal: 720 },
                            frameRate: { ideal: config.maxFps }
                        },
                        audio: false
                    });
                }
            }

            const activeDeviceId = stream.getVideoTracks()[0]?.getSettings()?.deviceId;
            const activeCamera = refreshedCameras.find(camera => camera.deviceId === activeDeviceId) || selectedDevice;
            setSelectedCamera(activeCamera.index);

            if (localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
                streamRef.current = stream;
                await localVideoRef.current.play().catch(() => {});
            }

            setIsLocalStreaming(true);

            if (config.syncMode && socket && isConnected) {
                setTimeout(() => {
                    startServerStream();
                }, 1000);
            }
        } catch (cameraError) {
            permissionStream?.getTracks().forEach(track => track.stop());
            stream?.getTracks().forEach(track => track.stop());
            if (localVideoRef.current) localVideoRef.current.srcObject = null;
            streamRef.current = null;
            setIsLocalStreaming(false);

            const message = cameraError?.name === 'NotAllowedError' || cameraError?.name === 'SecurityError'
                ? 'Bạn chưa cấp quyền camera. Hãy cho phép camera trong thanh địa chỉ rồi thử lại.'
                : `Không thể truy cập camera: ${cameraError.message}`;
            setError(message);
            console.error('Camera error:', cameraError);
        }
    }, [config.maxFps, config.syncMode, socket, isConnected, selectedCamera]);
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
        setError(null);

        if (isLocalStreaming) {
            await startLocalCamera(newCameraIndex);
        }
    }, [isLocalStreaming, startLocalCamera]);
    useEffect(() => {
        if (detections && detections.length > 0) {
            setTotalDetections(prev => prev + detections.length);
        }
    }, [detections]);

    useEffect(() => {
        if (arrival && arrival.inference_ms) {
            setLastInferenceTime(arrival.inference_ms);
        }
    }, [arrival]);

    // Tự động gửi frame từ camera trình duyệt sang YOLO AI Server để nhận diện & vẽ khung live
    useEffect(() => {
        let frameInterval = null;
        if (isServerStreaming && isLocalStreaming && socket && isConnected && localVideoRef.current) {
            const canvas = document.createElement('canvas');
            canvas.width = 640;
            canvas.height = 360;
            const ctx = canvas.getContext('2d');

            frameInterval = setInterval(() => {
                if (localVideoRef.current && localVideoRef.current.readyState === 4) {
                    ctx.drawImage(localVideoRef.current, 0, 0, canvas.width, canvas.height);
                    const b64Image = canvas.toDataURL('image/jpeg', 0.6);
                    socket.emit('client_frame', {
                        image: b64Image,
                        room_id: roomId
                    });
                }
            }, 1000 / Math.min(config.maxFps || 15, 15));
        }
        return () => {
            if (frameInterval) clearInterval(frameInterval);
        };
    }, [isServerStreaming, isLocalStreaming, socket, isConnected, roomId, config.maxFps]);

    useEffect(() => {
        return () => {
            stopServerStream();
            stopLocalStream();
        };
    }, [stopServerStream, stopLocalStream]);

    const debugInfo = () => {
        const info = {
            socket: !!socket,
            socketId: socket?.id,
            connected: isConnected,
            roomId: roomId,
            serverStreaming: isServerStreaming,
            localStreaming: isLocalStreaming,
            selectedCamera: selectedCamera,
            availableCameras: availableCameras.length,
            syncMode: config.syncMode,
            autoDetectPlate: config.autoDetectPlate,
            hasFrame: !!receivedFrame,
            frameLength: receivedFrame?.length || 0,
            detections: detections.length,
            notifications: notificationsEnabled,
            permission: notificationPermission,
            serverUrl: serverUrl,
            plateDetectionUrl: plateDetectionUrl,
            catchEvents: catchEventHistory.length,
            lastPlate: lastPlateResult?.plate,
            frameBufferSize: frameBufferRef.current.length
        };
        console.log('Debug Info:', info);
        if (socket) {
            socket.emit('app_ping', { test: true, timestamp: Date.now() });
            socket.emit('join', roomId);
            socket.emit('get_stream_status', { room_id: roomId });
        }
        return info;
    };

    const testCatchEvent = async () => {
        const mockEventData = {
            room_id: roomId,
            count: 2,
            detections: [
                {
                    class_name: "car",
                    confidence: 0.89,
                    bbox: [100, 150, 300, 400],
                    area: 50000
                },
                {
                    class_name: "truck",
                    confidence: 0.76,
                    bbox: [400, 200, 600, 500],
                    area: 60000
                }
            ],
            inference_ms: 45.6
        };
        await runCatchEvent(mockEventData);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
            {isProcessingEvent && (
                <div className="fixed inset-0 z-[100] bg-slate-900/35 backdrop-blur-[1px] flex items-center justify-center">
                    <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 px-8 py-6 flex flex-col items-center gap-4">
                        <div className="w-12 h-12 rounded-full border-4 border-blue-100 border-t-blue-600 animate-spin" />
                        <div className="text-center">
                            <div className="font-bold text-slate-800">Đã phát hiện xe</div>
                            <div className="text-sm text-slate-500 mt-1">Đang nhận diện và xử lý lượt xe...</div>
                        </div>
                    </div>
                </div>
            )}
            <div className="max-w-7xl mx-auto">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-slate-800 mb-2 flex items-center justify-center gap-3">
                        <Car className="text-blue-600" size={40} />
                        SmartGate – YOLO + Plate Detection
                    </h1>
                    <p className="text-slate-600">Hệ thống phát hiện xe và nhận dạng biển số tự động</p>
                    <div className="text-sm text-slate-500 mt-2">
                        YOLO Server: <code className="bg-slate-200 px-2 py-1 rounded">{serverUrl}</code>
                        {' | '}
                        Plate Server: <code className="bg-slate-200 px-2 py-1 rounded">{plateDetectionUrl}</code>
                    </div>
                </div>

                <canvas ref={canvasRef} style={{ display: 'none' }} />

                <div className="bg-white rounded-xl shadow-sm p-4 mb-6 border border-slate-200">
                    <div className="flex flex-wrap gap-4 items-center justify-between">
                        <div className="flex gap-4 items-center flex-wrap">
                            <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${isConnected ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                                {isConnected ? <Wifi size={16} /> : <WifiOff size={16} />}
                                <span className="font-medium text-sm">{isConnected ? 'Kết nối' : 'Mất kết nối'}</span>
                            </div>

                            <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${config.syncMode ? 'bg-purple-50 text-purple-700 border border-purple-200' : 'bg-gray-50 text-gray-600 border border-gray-200'}`}>
                                <Monitor size={16} />
                                <span className="font-medium text-sm">{config.syncMode ? 'Đồng bộ ON' : 'Đồng bộ OFF'}</span>
                            </div>

                            <div className={`flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 text-blue-700 border border-blue-200`}>
                                <Webcam size={16} />
                                <span className="font-medium text-sm max-w-52 truncate" title={selectedCameraLabel}>{selectedCameraLabel}</span>
                            </div>

                            <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${config.autoDetectPlate ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-gray-50 text-gray-600 border border-gray-200'}`}>
                                <span className="font-medium text-sm">{config.autoDetectPlate ? 'Auto Plate ON' : 'Auto Plate OFF'}</span>
                            </div>

                            {isDetectingPlate && (
                                <div className="flex items-center gap-2 px-3 py-2 bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg">
                                    <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                                    <span className="font-medium text-sm">Đang detect biển số...</span>
                                </div>
                            )}

                            {(isServerStreaming || isLocalStreaming) && (
                                <div className="flex items-center gap-2 px-3 py-2 bg-red-50 text-red-700 border border-red-200 rounded-lg">
                                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                                    <span className="font-medium text-sm">LIVE</span>
                                </div>
                            )}
                        </div>

                        <div className="flex gap-6 text-sm text-slate-600">
                            <div className="flex items-center gap-1">
                                <Car size={14} />
                                <span className="font-medium">{totalDetections}</span>
                                <span>phát hiện</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <span className="font-medium text-orange-600">{catchEventHistory.length}</span>
                                <span>xe vào</span>
                            </div>
                            {lastPlateResult?.plate && (
                                <div className="flex items-center gap-1">
                                    <span className="font-medium text-indigo-600">{lastPlateResult.plate}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="flex items-start justify-between gap-3 p-4 mb-6 rounded-xl border border-red-200 bg-red-50 text-red-700">
                        <div className="flex items-start gap-2">
                            <AlertCircle size={20} className="mt-0.5 shrink-0" />
                            <span className="text-sm font-medium">{error}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setError(null)}
                            className="p-1 rounded hover:bg-red-100"
                            aria-label="Đóng thông báo"
                        >
                            <X size={18} />
                        </button>
                    </div>
                )}

                <div className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-slate-200">
                    <div className="flex flex-wrap gap-3 items-center justify-between">
                        <div className="flex flex-wrap gap-3">
                            <div className="relative">
                                <button
                                    onClick={() => setShowCameraSelector(!showCameraSelector)}
                                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
                                >
                                    <Video size={18} />
                                    <span className="max-w-56 truncate" title={selectedCameraLabel}>{selectedCameraLabel}</span>
                                </button>
                                {showCameraSelector && (
                                    <div className="absolute top-full left-0 mt-2 bg-white border border-slate-200 rounded-lg shadow-lg z-10 min-w-48">
                                        {availableCameras.map((camera) => (
                                            <button
                                                key={camera.index}
                                                onClick={() => {
                                                    handleCameraChange(camera.index);
                                                    setShowCameraSelector(false);
                                                }}
                                                className={`w-full text-left px-4 py-2 hover:bg-slate-50 ${selectedCamera === camera.index ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-slate-700'} first:rounded-t-lg last:rounded-b-lg`}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <Webcam size={16} />
                                                    <span>{camera.label}</span>
                                                    {selectedCamera === camera.index && <CheckCircle size={16} className="ml-auto" />}
                                                </div>
                                            </button>
                                        ))}
                                        {availableCameras.length === 0 && (
                                            <div className="px-4 py-3 text-sm text-slate-500">
                                                Không tìm thấy camera
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <button
                                onClick={() => startLocalCamera()}
                                disabled={isLocalStreaming}
                                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
                            >
                                <Camera size={18} />
                                {isLocalStreaming ? 'Camera đang bật' : 'Bật Camera'}
                            </button>

                            {!config.syncMode && (
                                <button
                                    onClick={isServerStreaming ? stopServerStream : startServerStream}
                                    disabled={!isConnected}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed ${isServerStreaming ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-green-600 text-white hover:bg-green-700'}`}
                                >
                                    {isServerStreaming ? <Square size={18} /> : <Play size={18} />}
                                    {isServerStreaming ? 'Dừng YOLO' : 'Bắt đầu YOLO'}
                                </button>
                            )}

                            <button
                                onClick={captureAndDetectPlate}
                                disabled={!isLocalStreaming || isDetectingPlate}
                                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
                            >
                                <Camera size={18} />
                                {isDetectingPlate ? 'Đang detect...' : 'Detect Biển số'}
                            </button>

                            <button
                                onClick={testCatchEvent}
                                className="flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors font-medium"
                            >
                                Test Catch Event
                            </button>

                            <button
                                onClick={stopLocalStream}
                                disabled={!isLocalStreaming}
                                className="flex items-center gap-2 px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
                            >
                                <Square size={18} />
                                Dừng Camera
                            </button>

                            <button
                                onClick={debugInfo}
                                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
                            >
                                Debug
                            </button>
                        </div>

                        <button
                            onClick={() => setShowSettings(!showSettings)}
                            className="flex items-center gap-2 px-3 py-2 text-slate-600 hover:text-slate-800 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                        >
                            <Settings size={18} />
                            Cài đặt
                        </button>
                    </div>
                </div>

                {showCatchEventModal && latestCatchEvent && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-xl max-w-5xl w-full max-h-[90vh] overflow-y-auto">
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
                                            <div className="bg-slate-100 rounded-lg h-48 flex items-center justify-center border-2 border-slate-300 overflow-hidden">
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
                                            <div className="bg-slate-100 rounded-lg h-48 flex items-center justify-center border-2 border-slate-300 overflow-hidden">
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
                                                <h4 className="font-bold text-indigo-800 mb-2 text-sm">Biển số xe:</h4>
                                                <div className="text-xl font-bold text-indigo-900 text-center py-2 bg-white rounded border-2 border-indigo-400">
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
                                                    <span className="font-semibold text-green-800 text-sm">Thời gian:</span>
                                                    <div className="text-green-900 font-medium text-lg">{latestCatchEvent.timestamp}</div>
                                                </div>
                                                <div>
                                                    <span className="font-semibold text-green-800 text-sm">Số xe:</span>
                                                    <div className="text-green-900 font-bold text-lg">{latestCatchEvent.vehicleCount} chiếc</div>
                                                </div>
                                                <div>
                                                    <span className="font-semibold text-green-800 text-sm">Camera:</span>
                                                    <div className="text-green-900 font-medium">Cam {parseInt(selectedCamera) + 1}</div>
                                                </div>
                                                <div>
                                                    <span className="font-semibold text-green-800 text-sm">Xử lý:</span>
                                                    <div className="text-green-900 font-medium">{latestCatchEvent.inferenceTime.toFixed(1)}ms</div>
                                                </div>
                                            </div>
                                        </div>

                                        {!latestCatchEvent.plate && config.autoDetectPlate && (
                                            <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-3 text-sm text-yellow-800">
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
                                                                    {det.class_name}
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

                {showSettings && (
                    <div className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-slate-200">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-slate-800">Cài đặt hệ thống</h3>
                            <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-slate-600 p-1">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="grid md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">
                                    Max FPS: <span className="text-blue-600 font-semibold">{config.maxFps}</span>
                                </label>
                                <input
                                    type="range" min="10" max="60" value={config.maxFps}
                                    onChange={(e) => setConfig(prev => ({ ...prev, maxFps: parseInt(e.target.value) }))}
                                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                                />
                                <div className="flex justify-between text-xs text-slate-500 mt-1"><span>10</span><span>60</span></div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">
                                    Confidence: <span className="text-green-600 font-semibold">{config.confidence}</span>
                                </label>
                                <input
                                    type="range" min="0.1" max="0.9" step="0.05" value={config.confidence}
                                    onChange={(e) => setConfig(prev => ({ ...prev, confidence: parseFloat(e.target.value) }))}
                                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                                />
                                <div className="flex justify-between text-xs text-slate-500 mt-1"><span>0.1</span><span>0.9</span></div>
                            </div>

                            <div className="md:col-span-2">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="flex items-center justify-between">
                                        <label className="text-sm font-medium text-slate-700">Âm thanh thông báo</label>
                                        <button
                                            onClick={() => setConfig(prev => ({ ...prev, enableSound: !prev.enableSound }))}
                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${config.enableSound ? 'bg-blue-600' : 'bg-slate-200'}`}
                                        >
                                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${config.enableSound ? 'translate-x-6' : 'translate-x-1'}`} />
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <label className="text-sm font-medium text-slate-700">Cảnh báo xe vào</label>
                                        <button
                                            onClick={() => setConfig(prev => ({ ...prev, enableCatchEventAlert: !prev.enableCatchEventAlert }))}
                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${config.enableCatchEventAlert ? 'bg-orange-600' : 'bg-slate-200'}`}
                                        >
                                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${config.enableCatchEventAlert ? 'translate-x-6' : 'translate-x-1'}`} />
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <label className="text-sm font-medium text-slate-700">Đồng bộ camera</label>
                                        <button
                                            onClick={() => setConfig(prev => ({ ...prev, syncMode: !prev.syncMode }))}
                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${config.syncMode ? 'bg-purple-600' : 'bg-slate-200'}`}
                                        >
                                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${config.syncMode ? 'translate-x-6' : 'translate-x-1'}`} />
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <label className="text-sm font-medium text-slate-700">Tự động detect biển số</label>
                                        <button
                                            onClick={() => setConfig(prev => ({ ...prev, autoDetectPlate: !prev.autoDetectPlate }))}
                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${config.autoDetectPlate ? 'bg-indigo-600' : 'bg-slate-200'}`}
                                        >
                                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${config.autoDetectPlate ? 'translate-x-6' : 'translate-x-1'}`} />
                                        </button>
                                    </div>
                                </div>

                                <div className="mt-4 text-sm text-slate-600 bg-slate-50 p-3 rounded-lg">
                                    <strong>Tự động detect biển số:</strong> Khi bật, hệ thống sẽ tự động chụp ảnh và nhận dạng biển số mỗi khi phát hiện xe vào.
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div className="grid lg:grid-cols-2 gap-6 mb-6">
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="p-4 border-b border-slate-100">
                            <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                                <Camera size={20} />
                                Video gốc ({selectedCameraLabel})
                            </h3>
                            <div className="text-xs text-slate-500 mt-1">
                                {isLocalStreaming && localVideoRef.current ?
                                    `${localVideoRef.current.videoWidth || '?'}x${localVideoRef.current.videoHeight || '?'}px` :
                                    'Không hoạt động'
                                }
                                {config.syncMode && <span className="ml-2 text-purple-600">Đồng bộ</span>}
                            </div>
                        </div>
                        <div className="relative bg-slate-900 aspect-video">
                            <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                            {isLocalStreaming && (
                                <div className="absolute top-3 left-3 bg-green-600 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
                                    <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                                    LOCAL LIVE
                                </div>
                            )}
                            <div className="absolute top-3 right-3 bg-slate-800/90 text-white text-xs font-medium px-2 py-1 rounded-full">
                                <span className="max-w-64 truncate" title={selectedCameraLabel}>{selectedCameraLabel}</span>
                            </div>
                            {!isLocalStreaming && (
                                <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                                    <div className="text-center">
                                        <Camera size={48} className="mx-auto mb-3 opacity-50" />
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
                                Video YOLO (AI Processing {selectedCameraLabel})
                            </h3>
                            <div className="text-xs text-slate-500 mt-1">
                                {receivedFrame ? 'Nhận dữ liệu từ server' : 'Chờ dữ liệu'}
                                {config.syncMode && <span className="ml-2 text-purple-600">Đồng bộ</span>}
                            </div>
                        </div>
                        <div className="relative bg-slate-900 aspect-video">
                            {receivedFrame ? (
                                <img src={receivedFrame} alt="YOLO Processed Stream" className="w-full h-full object-cover" />
                            ) : (
                                <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                                    <div className="text-center">
                                        <Zap size={48} className="mx-auto mb-3 opacity-50" />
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
                                <span className="max-w-64 truncate" title={selectedCameraLabel}>{selectedCameraLabel}</span>
                            </div>
                            {detectionCount > 0 && (
                                <div className="absolute bottom-3 right-3 bg-slate-800/90 text-white text-xs font-medium px-2 py-1 rounded-full">
                                    {detectionCount} đối tượng
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-center">
                        <div className="bg-slate-50 rounded-lg p-3">
                            <div className="text-xs text-slate-500">Mã máy trạm</div>
                            <div className="font-bold text-slate-800 mt-1">{stationaryId || '---'}</div>
                        </div>
                        <div className="bg-slate-50 rounded-lg p-3">
                            <div className="text-xs text-slate-500">Tên bãi đỗ</div>
                            <div className="font-bold text-slate-800 mt-1">
                                {stationaryData?.parkingLotName || stationaryData?.description || '---'}
                            </div>
                        </div>
                        <div className="bg-slate-50 rounded-lg p-3">
                            <div className="text-xs text-slate-500">Chỗ còn trống</div>
                            <div className="font-bold text-blue-600 mt-1">{stationaryData?.capacity ?? '---'}</div>
                        </div>
                        <div className="bg-slate-50 rounded-lg p-3">
                            <div className="text-xs text-slate-500">Trạng thái</div>
                            <div className={`font-bold mt-1 ${stationaryData?.capacity > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {stationaryData?.capacity == null
                                    ? '---'
                                    : (stationaryData.capacity > 0 ? 'Còn chỗ' : 'Đầy chỗ')}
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
                            {catchEventHistory.map((event) => (
                                <div key={event.id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border border-orange-200">
                                    <div className="flex-1">
                                        <div className="font-medium text-slate-800">
                                            {event.vehicleCount} xe - {event.detections.map(d => d.class_name).join(", ")}
                                            {event.plate && <span className="ml-2 text-indigo-700 font-bold">| Biển số: {event.plate}</span>}
                                        </div>
                                        <div className="text-sm text-slate-500 mt-1">
                                            {event.fullTimestamp} | {event.inferenceTime.toFixed(2)}ms | Camera {parseInt(selectedCamera) + 1}
                                        </div>
                                        <div className="text-sm text-slate-700 mt-2 flex flex-wrap gap-x-4 gap-y-1">
                                            <span><strong>Lượt:</strong> {event.mode || 'Đang xử lý'}</span>
                                            <span><strong>Khách hàng:</strong> {event.customerType || 'Đang tra cứu'}</span>
                                        </div>
                                        <div className="text-sm text-slate-700 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                                            {event.user && <>
                                                <span><strong>Họ tên:</strong> {event.user.name || '---'}</span>
                                                <span><strong>Mã người dùng:</strong> {event.user.userCode || '---'}</span>
                                                <span><strong>SĐT:</strong> {event.user.phoneNumber || '---'}</span>
                                                <span><strong>Email:</strong> {event.user.email || '---'}</span>
                                                <span><strong>Vai trò:</strong> {event.user.role || '---'}</span>
                                                <span><strong>Gói:</strong> {event.user.activePackage?.packageName || 'Không có'}</span>
                                            </>}
                                        </div>
                                        <div className="text-sm text-slate-700 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                                            <span><strong>Vào:</strong> {event.timeIn ? new Date(event.timeIn).toLocaleString('vi-VN') : '---'}</span>
                                            <span><strong>Ra:</strong> {event.timeOut ? new Date(event.timeOut).toLocaleString('vi-VN') : '---'}</span>
                                            <span><strong>Phương thức:</strong> {event.paymentMethod || '---'}</span>
                                            <span><strong>Phí:</strong> {event.fee == null ? '---' : `${Number(event.fee).toLocaleString('vi-VN')} VNĐ`}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="flex gap-2 mt-4">
                            <button
                                onClick={() => setCatchEventHistory([])}
                                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                            >
                                Xóa lịch sử
                            </button>
                            <button
                                onClick={() => {
                                    const csvContent = "data:text/csv;charset=utf-8," +
                                        "Timestamp,Vehicle Count,Vehicle Types,Plate Number,Inference Time (ms),Camera,Room ID\n" +
                                        catchEventHistory.map(e =>
                                            `"${e.fullTimestamp}",${e.vehicleCount},"${e.detections.map(d => d.class_name).join(', ')}","${e.plate || 'N/A'}",${e.inferenceTime.toFixed(2)},Camera ${parseInt(selectedCamera) + 1},"${e.roomId}"`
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

                <div className="text-center text-sm text-slate-500 mt-8 py-4 border-t border-slate-200">
                    <p>SmartGate YOLO + Plate Detection System | Made with React + Socket.IO + Python</p>
                    <p className="mt-1 text-xs">
                        Camera: {parseInt(selectedCamera) + 1} | Sync: {config.syncMode ? 'ON' : 'OFF'} | Auto Plate: {config.autoDetectPlate ? 'ON' : 'OFF'} | Events: {catchEventHistory.length}
                    </p>
                </div>
            </div>
        </div>
    );
}
