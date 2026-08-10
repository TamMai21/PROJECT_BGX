import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Car } from 'lucide-react';
import { toast } from 'react-toastify';

// Import custom hook
import useVideoSocket3 from '../../hooks/useVideoSocket3';

// Import components
import StatusBar3 from './StatusBar3';
import CameraControls3 from './CameraControls3';
import CameraGrid3 from './CameraGrid3';
import SettingsPanel3 from './SettingsPanel3';
import EventModal3 from './EventModal3';
import EventHistory3 from './EventHistory3';

const logVideoDevices = (devices, stage) => {
    const cameras = devices
        .filter(device => device.kind === 'videoinput')
        .map((device, index) => ({
            index,
            label: device.label || '(chưa cấp quyền - chưa có tên)',
            deviceId: device.deviceId || '(rỗng)',
            groupId: device.groupId || '(rỗng)'
        }));

    console.group(`📷 Camera devices [${stage}] - total: ${cameras.length}`);
    console.table(cameras);
    cameras.forEach(camera => console.log(
        `Camera ${camera.index}:`,
        `label="${camera.label}"`,
        `deviceId="${camera.deviceId}"`,
        `groupId="${camera.groupId}"`
    ));
    console.groupEnd();
    return cameras;
};

// Notification utilities
const requestNotificationPermission = async () => {
    if (!("Notification" in window)) return false;
    if (Notification.permission === "granted") return true;
    if (Notification.permission !== "denied") {
        const permission = await Notification.requestPermission();
        return permission === "granted";
    }
    return false;
};

const showNotification = (title, options = {}) => {
    if (Notification.permission === "granted") {
        const notification = new Notification(title, {
            icon: "/favicon.ico",
            badge: "/badge-icon.png",
            requireInteraction: true,
            ...options
        });
        setTimeout(() => notification.close(), 10000);
        return notification;
    }
    return null;
};

export default function SmartGateSystem3({
    serverUrl = 'http://localhost:8000',
    plateDetectionUrl = serverUrl
}) {
    // Refs for video elements and canvas
    const localVideoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);

    // State management
    const [roomId] = useState(() => `room_${Date.now()}`);
    const [isLocalStreaming, setIsLocalStreaming] = useState(false);
    const [isServerStreaming, setIsServerStreaming] = useState(false);
    const [error, setError] = useState(null);
    const [totalDetections, setTotalDetections] = useState(0);
    const [lastInferenceTime, setLastInferenceTime] = useState(0);
    const [showSettings, setShowSettings] = useState(false);
    const [availableCameras, setAvailableCameras] = useState([]);
    const [selectedCamera, setSelectedCamera] = useState('0');
    const [showCameraSelector, setShowCameraSelector] = useState(false);
    const [notificationsEnabled, setNotificationsEnabled] = useState(false);
    const [notificationPermission, setNotificationPermission] = useState(Notification?.permission || 'default');
    const [notificationHistory, setNotificationHistory] = useState([]);
    const [catchEventHistory, setCatchEventHistory] = useState([]);
    const [showCatchEventModal, setShowCatchEventModal] = useState(false);
    const [latestCatchEvent, setLatestCatchEvent] = useState(null);
    const [isDetectingPlate, setIsDetectingPlate] = useState(false);
    const [lastPlateResult, setLastPlateResult] = useState(null);

    // Configuration
    const [config, setConfig] = useState({
        maxFps: 25,
        confidence: 0.25,
        enableSound: true,
        notificationTimeout: 10000,
        enableCatchEventAlert: true,
        syncMode: true,
        autoDetectPlate: true
    });

    // Initialize YOLO camera socket
    const {
        socket, isConnected, receivedFrame, setReceivedFrame,
        detections, arrival, status, lastError, inferenceMs, detectionCount
    } = useVideoSocket3(serverUrl, roomId, config.maxFps);

    // Camera functions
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
                }, "image/jpeg", 0.95);
            });
        } catch (err) {
            console.error("Lỗi khi chụp ảnh:", err);
            setIsDetectingPlate(false);
            return null;
        }
    }, [isLocalStreaming, plateDetectionUrl]);

    // Capture image from local camera (front camera)
    const captureFrontImage = useCallback(() => {
        if (!localVideoRef.current || !canvasRef.current || !isLocalStreaming) {
            console.warn('Camera chưa sẵn sàng để chụp ảnh front');
            return null;
        }

        try {
            const canvas = canvasRef.current;
            const video = localVideoRef.current;
            const context = canvas.getContext("2d");

            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            context.drawImage(video, 0, 0, canvas.width, canvas.height);

            // Convert to base64
            const frontImage = canvas.toDataURL('image/jpeg', 0.95);
            return frontImage;
        } catch (err) {
            console.error("Lỗi khi chụp ảnh front:", err);
            return null;
        }
    }, [isLocalStreaming]);

    // Capture image from YOLO frame (back camera)
    const captureBackImage = useCallback(() => {
        if (!receivedFrame) {
            console.warn('YOLO frame chưa sẵn sàng để chụp ảnh back');
            return null;
        }

        try {
            // receivedFrame đã là base64, trả về luôn
            return receivedFrame;
        } catch (err) {
            console.error("Lỗi khi lấy ảnh back:", err);
            return null;
        }
    }, [receivedFrame]);

    // Initialize cameras
    useEffect(() => {
        const getCameras = async () => {
            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                logVideoDevices(devices, 'initial enumeration');
                const videoDevices = devices.filter(device => device.kind === 'videoinput');
                setAvailableCameras(videoDevices.map((device, index) => ({
                    deviceId: device.deviceId,
                    label: device.label || `Camera ${index + 1}`,
                    index: index.toString()
                })));
            } catch (error) {
                console.error('Error getting cameras:', error);
                setAvailableCameras([
                    { deviceId: '0', label: 'Camera 1', index: '0' },
                    { deviceId: '1', label: 'Camera 2', index: '1' }
                ]);
            }
        };
        getCameras();

        const handleDeviceChange = async () => {
            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                logVideoDevices(devices, 'devicechange');
            } catch (error) {
                console.error('Error enumerating cameras after devicechange:', error);
            }
        };
        navigator.mediaDevices?.addEventListener?.('devicechange', handleDeviceChange);
        return () => navigator.mediaDevices?.removeEventListener?.('devicechange', handleDeviceChange);
    }, []);

    // Initialize notifications
    useEffect(() => {
        if ("Notification" in window) {
            setNotificationPermission(Notification.permission);
            if (Notification.permission === "granted") setNotificationsEnabled(true);
        }
    }, []);

    const runCatchEvent = useCallback(async (eventData) => {
        console.log('🎯 runCatchEvent triggered:', eventData);

        let plateInfo = null;
        if (config.autoDetectPlate && isLocalStreaming) {
            console.log('📷 Đang chụp ảnh và detect biển số...');
            plateInfo = await captureAndDetectPlate();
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
            toast.success(`🚗 VAO THANH CONG: ${vehicleTypes}${plateText}`);

            // =============================================
            // 🚗 LOGIC RA VÀO / TRỪ TIỀN
            // =============================================
            console.log('💰 Bắt đầu xử lý logic ra/vào và trừ tiền...');

            // Chụp ảnh từ 2 frame
            const frontImage = captureFrontImage(); // Ảnh từ local camera
            const backImage = captureBackImage();   // Ảnh từ YOLO frame

            // Tạo data object chứa tất cả thông tin
            const vehicleEntryData = {
                // Thông tin từ alertMessage
                timestamp: eventInfo.fullTimestamp,
                vehicleCount: eventInfo.vehicleCount,
                vehicleTypes: vehicleTypes,
                plate: plateInfo?.plate || 'NO_PLATE',
                inferenceTime: eventInfo.inferenceTime,
                camera: parseInt(selectedCamera) + 1,
                roomId: eventInfo.roomId,

                // 2 hình ảnh
                frontImage: frontImage,  // Base64 image từ local camera
                backImage: backImage,     // Base64 image từ YOLO frame

                // Thông tin bổ sung
                detections: eventData.detections,
                confidence: eventData.detections?.[0]?.confidence || null,

                processedAt: new Date().toISOString()
            };

            console.log('📦 Full Data Object:', vehicleEntryData);
            // TODO: Gửi data này đến backend để xử lý
            // await fetch('/api/vehicle-entry', {
            //     method: 'POST',
            //     headers: { 'Content-Type': 'application/json' },
            //     body: JSON.stringify(vehicleEntryData)
            // });

            // =============================================
            // END LOGIC RA VÀO / TRỪ TIỀN
            // =============================================
        }

        setShowCatchEventModal(true);

        if (config.enableSound) {
            playVehicleArrivalSound();
        }
    }, [config.enableCatchEventAlert, config.enableSound, config.autoDetectPlate,
        isLocalStreaming, roomId, selectedCamera, captureAndDetectPlate,
        captureFrontImage, captureBackImage]);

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

    const playNotificationSound = () => {
        if (!config.enableSound) return;
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            oscillator.frequency.value = 800;
            oscillator.type = 'sine';
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
            oscillator.start();
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (e) {
            console.warn("Could not play notification sound:", e);
        }
    };

    // Handle vehicle arrival
    useEffect(() => {
        if (!arrival) return;

        runCatchEvent(arrival);

        if (notificationsEnabled) {
            const vehicleTypes = arrival.detections?.map(d => d.class_name).join(", ") || "xe";
            const message = `Phát hiện ${arrival.count} ${vehicleTypes} đang đến gần cổng!`;

            const notification = showNotification("SmartGate - Xe đang tới!", {
                body: message,
                tag: "vehicle-arrival",
            });

            playNotificationSound();

            const historyItem = {
                id: Date.now(),
                timestamp: new Date().toLocaleTimeString('vi-VN'),
                message,
                count: arrival.count,
                detections: arrival.detections?.slice(0, 3) || []
            };
            setNotificationHistory(prev => [historyItem, ...prev.slice(0, 9)]);

            if (notification) {
                notification.onclick = () => {
                    window.focus();
                    notification.close();
                };
            }
        }
    }, [arrival, notificationsEnabled, config.enableSound, runCatchEvent]);

    // Join room when connected
    useEffect(() => {
        if (socket && isConnected) {
            socket.emit('join', roomId);
            const onStatus = (data) => {
                if (data?.msg?.includes('Joined room')) {
                    console.log('✅ Confirm room join:', roomId);
                }
            };
            socket.on('status', onStatus);
            return () => socket.off('status', onStatus);
        }
    }, [socket, isConnected, roomId]);

    const startLocalCamera = useCallback(async (cameraIndexOverride) => {
        try {
            if (!navigator.mediaDevices?.getUserMedia) {
                throw new Error('Trình duyệt không hỗ trợ truy cập camera');
            }

            const cameraIndex = typeof cameraIndexOverride === 'string'
                ? cameraIndexOverride
                : selectedCamera;
            const selectedDevice = availableCameras.find(cam => cam.index === cameraIndex);
            const deviceId = selectedDevice?.deviceId?.trim();

            // deviceId có thể rỗng trước khi người dùng cấp quyền camera. Không
            // dùng index giao diện như "0" làm deviceId exact của trình duyệt.
            const attempts = [];
            if (deviceId) {
                attempts.push({
                    video: {
                        deviceId: { exact: deviceId },
                        width: { ideal: 1280 },
                        height: { ideal: 720 },
                        frameRate: { ideal: config.maxFps }
                    },
                    audio: false,
                });
                attempts.push({ video: { deviceId: { ideal: deviceId } }, audio: false });
            }
            attempts.push({ video: true, audio: false });

            let stream = null;
            let lastCameraError = null;
            for (const constraints of attempts) {
                try {
                    stream = await navigator.mediaDevices.getUserMedia(constraints);
                    break;
                } catch (cameraError) {
                    lastCameraError = cameraError;
                    console.warn('Camera constraint failed, trying fallback:', {
                        name: cameraError.name,
                        constraint: cameraError.constraint,
                        message: cameraError.message,
                    });
                    if (cameraError.name === 'NotAllowedError' || cameraError.name === 'SecurityError') {
                        throw cameraError;
                    }
                }
            }
            if (!stream) throw lastCameraError || new Error('Không tìm thấy camera khả dụng');

            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
            if (localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
                streamRef.current = stream;
                localVideoRef.current.onloadedmetadata = () => {
                    console.log('📹 Camera ready:', {
                        width: localVideoRef.current.videoWidth,
                        height: localVideoRef.current.videoHeight,
                        camera: cameraIndex,
                        settings: stream.getVideoTracks()[0]?.getSettings?.()
                    });
                };
            }
            setSelectedCamera(cameraIndex);
            setIsLocalStreaming(true);
            setError(null);

            const devices = await navigator.mediaDevices.enumerateDevices();
            logVideoDevices(devices, 'after camera permission');
            const videoDevices = devices.filter(device => device.kind === 'videoinput');
            const refreshedCameras = videoDevices.map((device, index) => ({
                deviceId: device.deviceId,
                label: device.label || `Camera ${index + 1}`,
                index: index.toString()
            }));
            setAvailableCameras(refreshedCameras);

            // Device order and IDs can change after permission is granted. If
            // the browser initially opened an inactive OBS virtual camera,
            // switch to DroidCam using its real deviceId.
            const activeTrack = stream.getVideoTracks()[0];
            const activeLabel = activeTrack?.label || '';
            const droidCam = refreshedCameras.find(camera => /droidcam/i.test(camera.label));
            if (/obs|virtual camera/i.test(activeLabel) && droidCam?.deviceId) {
                console.info(`Switching inactive virtual camera "${activeLabel}" to "${droidCam.label}"`);
                const droidStream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        deviceId: { exact: droidCam.deviceId },
                        width: { ideal: 1280 },
                        height: { ideal: 720 },
                        frameRate: { ideal: config.maxFps }
                    },
                    audio: false,
                });
                stream.getTracks().forEach(track => track.stop());
                stream = droidStream;
                streamRef.current = droidStream;
                if (localVideoRef.current) {
                    localVideoRef.current.srcObject = droidStream;
                }
                setSelectedCamera(droidCam.index);
                console.log('DroidCam ready:', {
                    camera: droidCam.index,
                    label: droidCam.label,
                    settings: droidStream.getVideoTracks()[0]?.getSettings?.()
                });
            }

            if (config.syncMode && socket && isConnected) {
                setTimeout(() => {
                    startServerStream();
                }, 1000);
            }
        } catch (e) {
            setError('Không thể truy cập camera: ' + e.message);
            console.error('Camera error:', e);
        }
    }, [config.maxFps, selectedCamera, availableCameras, config.syncMode, socket, isConnected]);

    const stopLocalStream = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop())
            streamRef.current = null
        }
        if (localVideoRef.current) localVideoRef.current.srcObject = null
        setIsLocalStreaming(false)

        if (config.syncMode) {
            stopServerStream()
        }
    }, [config.syncMode])

    const startServerStream = useCallback(() => {
        if (!socket || !isConnected) {
            setError('Chưa kết nối đến server. Vui lòng kiểm tra kết nối.')
            return
        }
        console.log('🚀 Starting YOLO stream for room:', roomId);
        socket.emit('join', roomId)
        setTimeout(() => {
            socket.emit('start_stream', {
                room_id: roomId,
                source: selectedCamera
            })
            console.log('📡 Stream command sent:', { room_id: roomId, source: selectedCamera });
        }, 500)
        setIsServerStreaming(true)
        setError(null)
    }, [socket, isConnected, roomId, selectedCamera])

    const stopServerStream = useCallback(() => {
        if (!socket) return
        console.log('🛑 Stopping YOLO stream for room:', roomId);
        socket.emit('stop_stream', { room_id: roomId })
        setIsServerStreaming(false)
        setReceivedFrame(null)
    }, [socket, roomId])

    const handleCameraChange = useCallback(async (newCameraIndex) => {
        console.log('📷 Changing camera from', selectedCamera, 'to', newCameraIndex);
        setSelectedCamera(newCameraIndex)

        if (isLocalStreaming) {
            stopLocalStream()
            setTimeout(() => {
                startLocalCamera(newCameraIndex)
            }, 500)
        }

        if (isServerStreaming && config.syncMode) {
            stopServerStream()
            setTimeout(() => {
                startServerStream()
            }, 1000)
        }
    }, [isLocalStreaming, isServerStreaming, config.syncMode, stopLocalStream, startLocalCamera, stopServerStream, startServerStream])

    // Track detections
    useEffect(() => {
        if (detections && detections.length > 0) {
            setTotalDetections(prev => prev + detections.length)
        }
    }, [detections])

    // Track inference time
    useEffect(() => {
        if (arrival && arrival.inference_ms) {
            setLastInferenceTime(arrival.inference_ms)
        }
    }, [arrival])

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopServerStream()
            stopLocalStream()
        }
    }, [stopServerStream, stopLocalStream])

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
            lastError: lastError?.msg
        }
        console.log('🔍 Debug Info:', info)
        if (socket) {
            socket.emit('app_ping', { test: true, timestamp: Date.now() })
            socket.emit('join', roomId)
            socket.emit('get_stream_status', { room_id: roomId })
        }
        return info
    }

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
            <div className="max-w-7xl mx-auto">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-slate-800 mb-2 flex items-center justify-center gap-3">
                        <Car className="text-blue-600" size={40} />
                        SmartGate3 – YOLO + Plate Detection
                    </h1>
                    <p className="text-slate-600">Hệ thống phát hiện xe và nhận dạng biển số tự động (Version 3)</p>
                    <div className="text-sm text-slate-500 mt-2">
                        YOLO Server: <code className="bg-slate-200 px-2 py-1 rounded">{serverUrl}</code>
                        {' | '}
                        Plate Server: <code className="bg-slate-200 px-2 py-1 rounded">{plateDetectionUrl}</code>
                    </div>
                </div>

                <canvas ref={canvasRef} style={{ display: 'none' }} />

                {/* Status Bar */}
                <StatusBar3
                    isConnected={isConnected}
                    config={config}
                    selectedCamera={selectedCamera}
                    isDetectingPlate={isDetectingPlate}
                    isServerStreaming={isServerStreaming}
                    isLocalStreaming={isLocalStreaming}
                    totalDetections={totalDetections}
                    catchEventHistory={catchEventHistory}
                    lastPlateResult={lastPlateResult}
                />

                {/* Camera Controls */}
                <CameraControls3
                    availableCameras={availableCameras}
                    selectedCamera={selectedCamera}
                    showCameraSelector={showCameraSelector}
                    setShowCameraSelector={setShowCameraSelector}
                    handleCameraChange={handleCameraChange}
                    startLocalCamera={startLocalCamera}
                    isLocalStreaming={isLocalStreaming}
                    config={config}
                    isServerStreaming={isServerStreaming}
                    startServerStream={startServerStream}
                    stopServerStream={stopServerStream}
                    isConnected={isConnected}
                    captureAndDetectPlate={captureAndDetectPlate}
                    isDetectingPlate={isDetectingPlate}
                    testCatchEvent={testCatchEvent}
                    stopLocalStream={stopLocalStream}
                    debugInfo={debugInfo}
                    showSettings={showSettings}
                    setShowSettings={setShowSettings}
                />

                {/* Event Modal */}
                <EventModal3
                    showCatchEventModal={showCatchEventModal}
                    setShowCatchEventModal={setShowCatchEventModal}
                    latestCatchEvent={latestCatchEvent}
                    selectedCamera={selectedCamera}
                    config={config}
                />

                {/* Settings Panel */}
                <SettingsPanel3
                    config={config}
                    setConfig={setConfig}
                    showSettings={showSettings}
                    setShowSettings={setShowSettings}
                />

                {/* Camera Grid */}
                <CameraGrid3
                    localVideoRef={localVideoRef}
                    isLocalStreaming={isLocalStreaming}
                    selectedCamera={selectedCamera}
                    config={config}
                    receivedFrame={receivedFrame}
                    isServerStreaming={isServerStreaming}
                    isConnected={isConnected}
                    detectionCount={detectionCount}
                />

                {/* Event History */}
                <EventHistory3
                    catchEventHistory={catchEventHistory}
                    setCatchEventHistory={setCatchEventHistory}
                    selectedCamera={selectedCamera}
                />

                <div className="text-center text-sm text-slate-500 mt-8 py-4 border-t border-slate-200">
                    <p>SmartGate3 YOLO + Plate Detection System | Made with React + Socket.IO + Python</p>
                    <p className="mt-1 text-xs">
                        Camera: {parseInt(selectedCamera) + 1} | Sync: {config.syncMode ? 'ON' : 'OFF'} | Auto Plate: {config.autoDetectPlate ? 'ON' : 'OFF'} | Events: {catchEventHistory.length}
                        {lastError && <span className="ml-2 text-red-600">| Error: {lastError.msg}</span>}
                    </p>
                </div>
            </div>
        </div>
    );
}