import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Car, AlertCircle, X } from 'lucide-react';

// Import custom hook
import useVideoSocket from '../../hooks/useVideoSocket';

// Import components
import StatusBar from './StatusBar';
import CameraControls from './CameraControls';
import CameraGrid from './CameraGrid';
import SettingsPanel from './SettingsPanel';
import EventHistoryModal from './EventHistoryModal';
import EventHistory from './EventHistory';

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

async function listAllCameras() {
    try {
        // Yêu cầu quyền truy cập để trình duyệt được phép lấy danh sách thiết bị
        await navigator.mediaDevices.getUserMedia({ video: true });

        // Lấy toàn bộ thiết bị đầu vào/đầu ra (micro, loa, camera...)
        const devices = await navigator.mediaDevices.enumerateDevices();

        // Lọc chỉ lấy những thiết bị loại video input (camera)
        const cameras = devices.filter(device => device.kind === "videoinput");

        console.log("Danh sách camera hiện có:");
        cameras.forEach((cam, index) => {
            console.log(`${index + 1}. ${cam.label || "Không rõ tên"} (ID: ${cam.deviceId})`);
        });

        return cameras;
    } catch (err) {
        console.error("Không thể truy cập camera:", err);
        return [];
    }
}






const showNotification = (title, options = {}) => {
    if (Notification.permission === "granted") {
        const notification = new Notification(title, {
            icon: "/favicon.ico",
            badge: "/badge-icon.png",
            requireInteraction: true,
            ...options,
        });
        setTimeout(() => notification.close(), 10000);
        return notification;
    }
    return null;
};

export default function SmartGateSystem({
    serverUrl = "http://localhost:8000",
    plateDetectionUrl = "http://localhost:5000",
}) {

    // Gọi hàm
    useEffect(() => {
        listAllCameras();
    }, [])

    // Refs for video elements and canvas
    const localVideoRef1 = useRef(null); // Cam 1: Droidcam
    const localVideoRef3 = useRef(null); // Cam 3: Webcam rời
    const canvasRef = useRef(null);
    const streamRef1 = useRef(null);
    const streamRef3 = useRef(null);

    // State management
    const [roomId] = useState(() => `room_${Date.now()}`);
    const [isLocalStreaming1, setIsLocalStreaming1] = useState(false);
    const [isLocalStreaming3, setIsLocalStreaming3] = useState(false);
    const [isServerStreaming, setIsServerStreaming] = useState(false);
    const [error, setError] = useState(null);
    const [totalDetections, setTotalDetections] = useState(0);
    const [lastInferenceTime, setLastInferenceTime] = useState(0);
    const [showSettings, setShowSettings] = useState(false);
    const [availableCameras, setAvailableCameras] = useState([]);
    const [selectedCamera, setSelectedCamera] = useState("0");
    const [showCameraSelector, setShowCameraSelector] = useState(false);
    const [notificationsEnabled, setNotificationsEnabled] = useState(false);
    const [notificationPermission, setNotificationPermission] = useState(
        Notification?.permission || "default"
    );
    const [notificationHistory, setNotificationHistory] = useState([]);
    const [catchEventHistory, setCatchEventHistory] = useState([]);
    const [showCatchEventModal, setShowCatchEventModal] = useState(false);
    const [latestCatchEvent, setLatestCatchEvent] = useState(null);
    const [isDetectingPlate, setIsDetectingPlate] = useState(false);
    const [lastPlateResult, setLastPlateResult] = useState(null);
    const [vehicleEntryData, setVehicleEntryData] = useState(null);
    const [isProcessingEntry, setIsProcessingEntry] = useState(false);
    const [isProcessingExit, setIsProcessingExit] = useState(false);

    // Error notification state
    const [errorNotification, setErrorNotification] = useState({
        show: false,
        type: 'error', // 'error' | 'warning'
        message: ''
    });

    // Server room ID for YOLO
    const serverRoomId = roomId;

    // Configuration
    const [config, setConfig] = useState({
        maxFps: 25,
        confidence: 0.25,
        enableSound: true,
        notificationTimeout: 10000,
        enableCatchEventAlert: true,
        syncMode: true,
        autoDetectPlate: true,
    });

    // Initialize YOLO camera socket
    const yoloCamera = useVideoSocket(serverUrl, roomId, config.maxFps, "yolo");

    // Camera functions
    const captureAndDetectPlate = useCallback(async () => {
        if (selectedCamera === "1") {
            console.warn("Không thể chụp ảnh từ Cam 2 (YOLO) vì là luồng từ server.");
            return null;
        }

        const activeVideoRef = selectedCamera === "0" ? localVideoRef1 : localVideoRef3;
        const isActiveStreaming = selectedCamera === "0" ? isLocalStreaming1 : isLocalStreaming3;

        if (!activeVideoRef.current || !isActiveStreaming) {
            console.warn("Camera chưa sẵn sàng để chụp ảnh");
            return null;
        }

        setIsDetectingPlate(true);

        try {
            const canvas = canvasRef.current;
            const video = activeVideoRef.current;
            const context = canvas.getContext("2d");

            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;

            context.drawImage(video, 0, 0, canvas.width, canvas.height);

            return new Promise((resolve) => {
                canvas.toBlob(
                    async (blob) => {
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
                            console.log("Plate detection result:", data);
                            setLastPlateResult(data);
                            setIsDetectingPlate(false);
                            resolve(data);
                        } catch (err) {
                            console.error("Lỗi khi detect biển số:", err);
                            setIsDetectingPlate(false);
                            resolve(null);
                        }
                    },
                    "image/jpeg",
                    0.95
                );
            });
        } catch (err) {
            console.error("Lỗi khi chụp ảnh:", err);
            setIsDetectingPlate(false);
            return null;
        }
    }, [isLocalStreaming1, isLocalStreaming3, selectedCamera, plateDetectionUrl]);

    const captureFaceImage = useCallback(async () => {
        if (selectedCamera === "1") {
            console.warn("Không thể chụp ảnh từ Cam 2 (YOLO) vì là luồng từ server.");
            return null;
        }

        const activeVideoRef = selectedCamera === "0" ? localVideoRef1 : localVideoRef3;
        const isActiveStreaming = selectedCamera === "0" ? isLocalStreaming1 : isLocalStreaming3;

        if (!activeVideoRef.current || !isActiveStreaming) {
            console.warn("Camera chưa sẵn sàng để chụp khuôn mặt");
            return null;
        }

        try {
            const canvas = canvasRef.current;
            const video = activeVideoRef.current;
            const context = canvas.getContext("2d");

            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;

            context.drawImage(video, 0, 0, canvas.width, canvas.height);

            return new Promise((resolve) => {
                canvas.toBlob(
                    async (blob) => {
                        if (!blob) {
                            console.error("Không thể tạo ảnh khuôn mặt");
                            resolve(null);
                            return;
                        }
                        resolve(blob);
                    },
                    "image/jpeg",
                    0.95
                );
            });
        } catch (err) {
            console.error("Lỗi khi chụp ảnh khuôn mặt:", err);
            return null;
        }
    }, [isLocalStreaming1, isLocalStreaming3, selectedCamera]);

    // Vehicle processing functions
    const saveVehicleEntry = useCallback(
        async (plateInfo, faceImageBlob) => {
            setIsProcessingEntry(true);

            try {
                const formData = new FormData();
                formData.append("plate", plateInfo?.plate || "UNKNOWN");
                formData.append("plateImage", plateInfo?.image || "");
                formData.append("timestamp", new Date().toISOString());
                formData.append("camera", selectedCamera);

                if (faceImageBlob) {
                    formData.append("faceImage", faceImageBlob, "face.jpg");
                }

                const response = await fetch(`${serverUrl}/api/vehicle-entry`, {
                    method: "POST",
                    body: formData,
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const result = await response.json();
                console.log("✅ Đã lưu thông tin xe VÀO vào Redis:", result);

                setVehicleEntryData({
                    redisKey: result.redisKey,
                    plate: plateInfo?.plate,
                    entryTime: new Date().toISOString(),
                    faceImage: faceImageBlob,
                });

                return result;
            } catch (error) {
                console.error("❌ Lỗi khi lưu thông tin xe VÀO:", error);
                return null;
            } finally {
                setIsProcessingEntry(false);
            }
        },
        [serverUrl, selectedCamera]
    );

    const handleVehicleExit = useCallback(
        async (plateInfo, exitFaceBlob) => {
            setIsProcessingExit(true);

            try {
                const formData = new FormData();
                formData.append("plate", plateInfo?.plate || "UNKNOWN");

                if (exitFaceBlob) {
                    formData.append("exitFaceImage", exitFaceBlob, "exit_face.jpg");
                }

                if (vehicleEntryData?.redisKey) {
                    formData.append("entryRedisKey", vehicleEntryData.redisKey);
                }

                const response = await fetch(`${serverUrl}/api/vehicle-exit`, {
                    method: "POST",
                    body: formData,
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const result = await response.json();
                console.log("✅ Xử lý xe RA thành công:", result);

                const exitMessage = `
XE RA THÀNH CÔNG!

🚗 Biển số: ${plateInfo?.plate || "N/A"}
⏰ Thời gian vào: ${vehicleEntryData?.entryTime
                        ? new Date(vehicleEntryData.entryTime).toLocaleString("vi-VN")
                        : "N/A"
                    }
⏰ Thời gian ra: ${new Date().toLocaleString("vi-VN")}
⏱️ Thời gian gửi: ${result.parkingDuration || "N/A"}
💰 Số tiền: ${result.parkingFee?.toLocaleString("vi-VN")}đ
👤 Khuôn mặt khớp: ${result.faceMatched ? "Có ✓" : "Không ✗"}
${result.faceMatchScore ? `📊 Độ khớp: ${(result.faceMatchScore * 100).toFixed(1)}%` : ""}
💳 Số dư còn lại: ${result.remainingBalance?.toLocaleString("vi-VN")}đ
        `.trim();

                alert(exitMessage);
                setVehicleEntryData(null);
                return result;
            } catch (error) {
                console.error("❌ Lỗi khi xử lý xe RA:", error);
                alert(`Lỗi khi xử lý xe RA: ${error.message}`);
                return null;
            } finally {
                setIsProcessingExit(false);
            }
        },
        [serverUrl, vehicleEntryData]
    );

    // Event handling
    const runCatchEvent = useCallback(
        async (eventData) => {
            console.log("runCatchEvent triggered:", eventData);

            let plateInfo = null;
            if (config.autoDetectPlate && (isLocalStreaming1 || isLocalStreaming3)) {
                console.log("Đang chụp ảnh và detect biển số...");
                plateInfo = await captureAndDetectPlate();
            }

            let faceImageBlob = null;
            if (isLocalStreaming1 || isLocalStreaming3) {
                console.log("🔴 Đang chụp ảnh khuôn mặt (XE VÀO)...");
                faceImageBlob = await captureFaceImage();

                if (faceImageBlob && plateInfo) {
                    console.log("🔴 Lưu thông tin xe VÀO vào Redis...");
                    await saveVehicleEntry(plateInfo, faceImageBlob);
                } else {
                    console.warn("⚠️ Thiếu thông tin để lưu xe VÀO:", {
                        hasPlate: !!plateInfo,
                        hasFace: !!faceImageBlob,
                    });
                }
            }

            const eventInfo = {
                id: Date.now(),
                timestamp: new Date().toLocaleTimeString("vi-VN"),
                fullTimestamp: new Date().toLocaleString("vi-VN"),
                vehicleCount: eventData.count || 0,
                detections: eventData.detections || [],
                inferenceTime: eventData.inference_ms || 0,
                roomId: eventData.room_id || roomId,
                plate: plateInfo?.plate || null,
                plateImage: plateInfo?.image || null,
                faceImage: faceImageBlob,
                rawData: eventData,
            };

            setLatestCatchEvent(eventInfo);
            setCatchEventHistory((prev) => [eventInfo, ...prev.slice(0, 9)]);

            const vehicleTypes =
                eventData.detections?.map((d) => d.class_name).join(", ") ||
                "xe không xác định";
            const plateText = plateInfo?.plate
                ? `\nBiển số: ${plateInfo.plate}`
                : "\nBiển số: Không phát hiện";
            const faceText = faceImageBlob
                ? "\n✓ Đã chụp khuôn mặt"
                : "\n✗ Chưa chụp khuôn mặt";

            const alertMessage =
                `PHÁT HIỆN XE VÀO!\n\n` +
                `Thời gian: ${eventInfo.fullTimestamp}\n` +
                `Số lượng: ${eventInfo.vehicleCount} chiếc\n` +
                `Loại xe: ${vehicleTypes}` +
                plateText +
                faceText +
                `\n` +
                `Thời gian xử lý: ${eventInfo.inferenceTime.toFixed(2)}ms\n` +
                `Camera: ${parseInt(selectedCamera) + 1}\n` +
                `Room: ${eventInfo.roomId}`;

            if (config.enableCatchEventAlert) {
                alert(alertMessage);
            }

            setShowCatchEventModal(true);

            if (config.enableSound) {
                playVehicleArrivalSound();
            }
        },
        [
            config.enableCatchEventAlert,
            config.enableSound,
            config.autoDetectPlate,
            isLocalStreaming1,
            isLocalStreaming3,
            roomId,
            selectedCamera,
            captureAndDetectPlate,
            captureFaceImage,
            saveVehicleEntry,
        ]
    );

    // Camera control functions
    // Thêm function này vào component để lấy device ID theo tên camera
    const findCameraByName = async (cameraName) => {
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const cameras = devices.filter(device => device.kind === "videoinput");

            // Tìm chính xác theo tên
            const found = cameras.find(cam =>
                cam.label && cam.label.includes(cameraName)
            );

            return found?.deviceId;
        } catch (err) {
            console.error(`Error finding camera ${cameraName}:`, err);
            return null;
        }
    };

    // Sửa startLocalCamera1 - DroidCam Video
    const startLocalCamera1 = useCallback(async () => {
        try {
            // Tìm DroidCam Video dynamically
            const droidcamId = await findCameraByName("DroidCam Video");

            if (!droidcamId) {
                setError("Không tìm thấy DroidCam Video. Vui lòng kiểm tra kết nối.");
                return;
            }

            const constraints = {
                video: {
                    deviceId: { exact: droidcamId },
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    frameRate: { ideal: config.maxFps },
                },
                audio: false,
            };

            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            if (localVideoRef1.current) {
                localVideoRef1.current.srcObject = stream;
                streamRef1.current = stream;
            }
            setIsLocalStreaming1(true);
            setError(null);
        } catch (e) {
            console.error("Cam 1 error:", e);
            setError("Không thể truy cập DroidCam Video: " + e.message);
        }
    }, [config.maxFps]);

    // Sửa startLocalCamera3 - Rapoo Camera
    const startLocalCamera3 = useCallback(async () => {
        try {
            // Tìm Rapoo Camera dynamically
            const rapooId = await findCameraByName("Rapoo");

            if (!rapooId) {
                setError("Không tìm thấy Rapoo Camera. Vui lòng kiểm tra kết nối.");
                return;
            }

            // Thử constraints khác nhau nếu cái đầu không hoạt động
            const constraintsList = [
                // Thử 1: Full constraints
                {
                    video: {
                        deviceId: { exact: rapooId },
                        width: { ideal: 1280 },
                        height: { ideal: 720 },
                        frameRate: { ideal: config.maxFps },
                    },
                    audio: false,
                },
                // Thử 2: Constraints quen thuộc
                {
                    video: {
                        deviceId: { exact: rapooId },
                        width: { ideal: 640 },
                        height: { ideal: 480 },
                    },
                    audio: false,
                },
                // Thử 3: Minimal constraints
                {
                    video: {
                        deviceId: { exact: rapooId },
                    },
                    audio: false,
                }
            ];

            let stream = null;
            let lastError = null;

            for (let constraints of constraintsList) {
                try {
                    stream = await navigator.mediaDevices.getUserMedia(constraints);
                    break; // Thành công, thoát vòng lặp
                } catch (err) {
                    lastError = err;
                    console.warn(`Constraints failed:`, constraints, err);
                }
            }

            if (!stream) {
                throw lastError || new Error("Không thể lấy stream từ Rapoo Camera");
            }

            if (localVideoRef3.current) {
                localVideoRef3.current.srcObject = stream;
                streamRef3.current = stream;
            }
            setIsLocalStreaming3(true);
            setError(null);
        } catch (e) {
            console.error("Cam 3 error:", e);
            if (e.name === "NotReadableError") {
                setError("Rapoo Camera đang được sử dụng bởi ứng dụng khác. Vui lòng đóng và thử lại.");
            } else if (e.name === "OverconstrainedError") {
                setError("Rapoo Camera không hỗ trợ độ phân giải/tốc độ khung hình yêu cầu. Thử constraints khác.");
            } else {
                setError("Không thể truy cập Rapoo Camera: " + e.message);
            }
        }
    }, [config.maxFps]);

    const stopLocalStream1 = useCallback(() => {
        if (streamRef1.current) {
            streamRef1.current.getTracks().forEach((track) => track.stop());
            streamRef1.current = null;
        }
        if (localVideoRef1.current) localVideoRef1.current.srcObject = null;
        setIsLocalStreaming1(false);
    }, []);

    const stopLocalStream3 = useCallback(() => {
        if (streamRef3.current) {
            streamRef3.current.getTracks().forEach((track) => track.stop());
            streamRef3.current = null;
        }
        if (localVideoRef3.current) localVideoRef3.current.srcObject = null;
        setIsLocalStreaming3(false);
    }, []);

    const startServerStream = useCallback(() => {
        if (!yoloCamera.socket || !yoloCamera.isConnected) {
            setError("Chưa kết nối đến server. Vui lòng kiểm tra kết nối.");
            console.error("Socket không sẵn sàng hoặc chưa kết nối:", {
                socket: yoloCamera.socket,
                isConnected: yoloCamera.isConnected,
            });
            return;
        }

        // Clear any previous errors
        setError(null);

        console.log("Đang gửi yêu cầu join room:", roomId);
        yoloCamera.socket.emit("join", roomId);

        // Wait for join confirmation then start stream
        setTimeout(() => {
            console.log("Đang gửi yêu cầu start_stream với source: builtin");
            yoloCamera.socket.emit("start_stream", {
                room_id: roomId,
                source: "builtin",
            });
        }, 500); // Increased delay to ensure join is processed

        setIsServerStreaming(true);

        // Set timeout to check if stream starts successfully
        setTimeout(() => {
            if (!yoloCamera.receivedFrame && isServerStreaming) {
                console.warn("Không nhận được frame sau 5 giây, có thể có lỗi stream");
                // Don't auto-stop, let user handle it
            }
        }, 5000);
    }, [yoloCamera.socket, yoloCamera.isConnected, roomId, yoloCamera.receivedFrame, isServerStreaming]);

    const stopServerStream = useCallback(() => {
        if (!yoloCamera.socket) return;
        yoloCamera.socket.emit("stop_stream", { room_id: roomId });
        setIsServerStreaming(false);
        yoloCamera.setReceivedFrame(null);
        console.log("Đã dừng stream cho room:", roomId);
    }, [yoloCamera.socket, roomId, yoloCamera.setReceivedFrame]);

    const handleCameraChange = useCallback(
        async (newCameraIndex) => {
            setSelectedCamera(newCameraIndex);

            if (newCameraIndex === "0" && isLocalStreaming1) {
                stopLocalStream1();
                await new Promise((resolve) => setTimeout(resolve, 500));
                startLocalCamera1();
            } else if (newCameraIndex === "2" && isLocalStreaming3) {
                stopLocalStream3();
                await new Promise((resolve) => setTimeout(resolve, 500));
                startLocalCamera3();
            }

            if (isServerStreaming && config.syncMode) {
                stopServerStream();
                await new Promise((resolve) => setTimeout(resolve, 1000));
                startServerStream();
            }
        },
        [
            isLocalStreaming1,
            isLocalStreaming3,
            isServerStreaming,
            config.syncMode,
            stopLocalStream1,
            stopLocalStream3,
            startLocalCamera1,
            startLocalCamera3,
            stopServerStream,
            startServerStream,
        ]
    );

    // Utility functions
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
                oscillator.type = "square";
                gainNode.gain.setValueAtTime(0.5, audioContext.currentTime + time);
                gainNode.gain.exponentialRampToValueAtTime(
                    0.01,
                    audioContext.currentTime + time + 0.1
                );
                oscillator.start(audioContext.currentTime + time);
                oscillator.stop(audioContext.currentTime + time + 0.1);
            });
        } catch (e) {
            console.warn("Could not play vehicle arrival sound:", e);
        }
    };

    const debugInfo = () => {
        const info = {
            socket: !!yoloCamera.socket,
            socketId: yoloCamera.socket?.id,
            connected: yoloCamera.isConnected,
            roomId: roomId,
            serverStreaming: isServerStreaming,
            localStreaming1: isLocalStreaming1,
            localStreaming3: isLocalStreaming3,
            selectedCamera: selectedCamera,
            availableCameras: availableCameras.length,
            syncMode: config.syncMode,
            autoDetectPlate: config.autoDetectPlate,
            hasFrame: !!yoloCamera.receivedFrame,
            frameLength: yoloCamera.receivedFrame?.length || 0,
            detections: yoloCamera.detections.length,
            notifications: notificationsEnabled,
            permission: notificationPermission,
            serverUrl: serverUrl,
            plateDetectionUrl: plateDetectionUrl,
            catchEvents: catchEventHistory.length,
            lastPlate: lastPlateResult?.plate,
        };
        console.log("Debug Info:", info);
        if (yoloCamera.socket) {
            yoloCamera.socket.emit("app_ping", { test: true, timestamp: Date.now() });
            yoloCamera.socket.emit("join", roomId);
            yoloCamera.socket.emit("get_stream_status", { room_id: roomId });
        }
        return info;
    };

    const testCatchEvent = async () => {
        const mockEventData = {
            room_id: roomId,
            count: 2,
            detections: [
                { class_name: "car", confidence: 0.89, bbox: [100, 150, 300, 400], area: 50000 },
                { class_name: "truck", confidence: 0.76, bbox: [400, 200, 600, 500], area: 60000 },
            ],
            inference_ms: 45.6,
        };
        await runCatchEvent(mockEventData);
    };

    const testVehicleExit = async () => {
        if (!vehicleEntryData) {
            alert("Chưa có dữ liệu xe VÀO. Vui lòng chạy Test Xe VÀO trước!");
            return;
        }

        const plateInfo = await captureAndDetectPlate();
        const exitFaceBlob = await captureFaceImage();

        if (exitFaceBlob) {
            await handleVehicleExit(plateInfo, exitFaceBlob);
        } else {
            alert("Không thể chụp ảnh khuôn mặt khi xe RA");
        }
    };

    // Event history handlers
    const handleClearHistory = () => setCatchEventHistory([]);

    const handleExportExcel = () => {
        const csvContent =
            "data:text/csv;charset=utf-8," +
            "Timestamp,Vehicle Count,Vehicle Types,Plate Number,Inference Time (ms),Camera,Room ID\n" +
            catchEventHistory
                .map(
                    (e) =>
                        `"${e.fullTimestamp}",${e.vehicleCount},"${e.detections
                            .map((d) => d.class_name)
                            .join(", ")}","${e.plate || "N/A"}",${e.inferenceTime.toFixed(2)},Camera ${parseInt(
                                selectedCamera
                            ) + 1},${e.roomId || "N/A"}`
                )
                .join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "catch_event_history.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Effects
    useEffect(() => {
        const enumerateCameras = async () => {
            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                const videoDevices = devices
                    .filter((device) => device.kind === "videoinput")
                    .map((device, index) => ({
                        index: index.toString(),
                        deviceId: device.deviceId,
                        label: device.label || `Camera ${index + 1}`,
                    }));
                setAvailableCameras(videoDevices);
            } catch (e) {
                console.error("Error enumerating cameras:", e);
            }
        };
        enumerateCameras();
    }, []);

    useEffect(() => {
        if (yoloCamera.detections && yoloCamera.detections.length > 0) {
            setTotalDetections((prev) => prev + yoloCamera.detections.length);
        }
    }, [yoloCamera.detections]);

    useEffect(() => {
        if (yoloCamera.arrival && yoloCamera.arrival.inference_ms) {
            setLastInferenceTime(yoloCamera.arrival.inference_ms);
        }
    }, [yoloCamera.arrival]);

    useEffect(() => {
        if (!yoloCamera.arrival) return;

        runCatchEvent(yoloCamera.arrival);

        if (notificationsEnabled) {
            const vehicleTypes =
                yoloCamera.arrival.detections?.map((d) => d.class_name).join(", ") || "xe";
            const message = `Phát hiện ${yoloCamera.arrival.count} ${vehicleTypes} đang đến gần cổng!`;

            const notification = showNotification("SmartGate - Xe đang tới!", {
                body: message,
                tag: "vehicle-arrival",
            });

            const historyItem = {
                id: Date.now(),
                timestamp: new Date().toLocaleTimeString("vi-VN"),
                message,
                count: yoloCamera.arrival.count,
                detections: yoloCamera.arrival.detections?.slice(0, 3) || [],
            };
            setNotificationHistory((prev) => [historyItem, ...prev.slice(0, 9)]);

            if (notification) {
                setTimeout(() => notification.close(), config.notificationTimeout);
            }
        }
    }, [yoloCamera.arrival, notificationsEnabled, config.notificationTimeout, runCatchEvent]);

    useEffect(() => {
        return () => {
            stopServerStream();
            stopLocalStream1();
            stopLocalStream3();
        };
    }, [stopServerStream, stopLocalStream1, stopLocalStream3]);

    // Handle retry logic for YOLO connection issues
    const retryConnection = useCallback(async (retryCount = 0) => {
        const maxRetries = 3;
        const baseDelay = 2000;

        if (retryCount >= maxRetries) {
            console.error("🔄 Maximum retry attempts reached for YOLO connection");
            setErrorNotification({
                show: true,
                type: "error",
                message: `Không thể kết nối đến YOLO server sau ${maxRetries} lần thử. Vui lòng kiểm tra server.`
            });
            return;
        }

        console.log(`🔄 Retry attempt ${retryCount + 1}/${maxRetries} for YOLO connection`);

        // Stop current stream
        stopServerStream();

        // Wait with exponential backoff
        const delay = baseDelay * Math.pow(2, retryCount);
        await new Promise(resolve => setTimeout(resolve, delay));

        // Try to restart
        startServerStream().catch(() => {
            console.warn(`❌ Retry ${retryCount + 1} failed, scheduling next attempt`);
            setTimeout(() => retryConnection(retryCount + 1), 1000);
        });
    }, [stopServerStream, startServerStream]);

    // Monitor YOLO errors and handle "No active stream" error
    useEffect(() => {
        if (yoloCamera.lastError?.msg?.includes("No active stream") && isServerStreaming) {
            console.log("🎥 Phát hiện lỗi 'No active stream', đang khởi động retry logic...");
            retryConnection();
        }
    }, [yoloCamera.lastError, isServerStreaming, retryConnection]);

    // Render
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-slate-800 mb-2 flex items-center justify-center gap-3">
                        <Car className="text-blue-600" size={40} />
                        SmartGate – YOLO + Plate Detection
                    </h1>
                    <p className="text-slate-600">
                        Hệ thống phát hiện xe và nhận dạng biển số tự động
                    </p>
                    <div className="text-sm text-slate-500 mt-2">
                        YOLO Server:{" "}
                        <code className="bg-slate-200 px-2 py-1 rounded">{serverUrl}</code>
                        {" | "}
                        Plate Server:{" "}
                        <code className="bg-slate-200 px-2 py-1 rounded">{plateDetectionUrl}</code>
                    </div>
                </div>

                {/* Hidden Canvas */}
                <canvas ref={canvasRef} style={{ display: "none" }} />

                {/* Error Notification */}
                {(error || yoloCamera.lastError) && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                        <div className="flex items-start gap-3">
                            <div className="w-5 h-5 text-red-600 mt-0.5">
                                ⚠️
                            </div>
                            <div className="flex-1">
                                <h4 className="text-red-800 font-medium mb-1">Có lỗi xảy ra:</h4>
                                <p className="text-red-700 text-sm">
                                    {error || yoloCamera.lastError?.msg || "Lỗi không xác định"}
                                </p>
                                {yoloCamera.lastError?.msg?.includes("No active stream") && (
                                    <p className="text-red-600 text-xs mt-2">
                                        💡 Thử dừng stream hiện tại và bắt đầu lại, hoặc kiểm tra server YOLO có đang chạy không.
                                    </p>
                                )}
                            </div>
                            <button
                                onClick={() => {
                                    setError(null);
                                    // Clear yolo error by resetting
                                    if (yoloCamera.lastError) {
                                        console.log("Clearing YOLO error...");
                                    }
                                }}
                                className="text-red-600 hover:text-red-800 text-sm font-medium"
                            >
                                ✕
                            </button>
                        </div>
                    </div>
                )}

                {/* Status Bar */}
                <StatusBar
                    yoloConnected={yoloCamera.isConnected}
                    isLocalStreaming1={isLocalStreaming1}
                    isLocalStreaming3={isLocalStreaming3}
                    isServerStreaming={isServerStreaming}
                    selectedCamera={selectedCamera}
                    config={config}
                    isDetectingPlate={isDetectingPlate}
                    isProcessingEntry={isProcessingEntry}
                    isProcessingExit={isProcessingExit}
                    vehicleEntryData={vehicleEntryData}
                    totalDetections={totalDetections}
                    catchEventHistory={catchEventHistory}
                    lastPlateResult={lastPlateResult}
                />

                {/* Camera Controls */}
                <CameraControls
                    availableCameras={availableCameras}
                    selectedCamera={selectedCamera}
                    showCameraSelector={showCameraSelector}
                    setShowCameraSelector={setShowCameraSelector}
                    handleCameraChange={handleCameraChange}
                    isLocalStreaming1={isLocalStreaming1}
                    isLocalStreaming3={isLocalStreaming3}
                    isServerStreaming={isServerStreaming}
                    yoloConnected={yoloCamera.isConnected}
                    config={config}
                    isDetectingPlate={isDetectingPlate}
                    vehicleEntryData={vehicleEntryData}
                    onStartLocalCamera1={startLocalCamera1}
                    onStartLocalCamera3={startLocalCamera3}
                    onStartServerStream={startServerStream}
                    onStopServerStream={stopServerStream}
                    onCaptureAndDetectPlate={captureAndDetectPlate}
                    onTestCatchEvent={testCatchEvent}
                    onTestVehicleExit={testVehicleExit}
                    onStopLocalStream1={stopLocalStream1}
                    onStopLocalStream3={stopLocalStream3}
                    onDebugInfo={debugInfo}
                    showSettings={showSettings}
                    setShowSettings={setShowSettings}
                />

                {/* Error Notification */}
                {errorNotification.show && (
                    <div className={`fixed top-4 right-4 z-50 max-w-md p-4 rounded-lg shadow-lg border-l-4 ${errorNotification.type === 'error'
                        ? 'bg-red-50 border-red-500 text-red-800'
                        : 'bg-yellow-50 border-yellow-500 text-yellow-800'
                        }`}>
                        <div className="flex items-start justify-between">
                            <div className="flex-1">
                                <div className="flex items-center mb-2">
                                    <AlertCircle className="w-5 h-5 mr-2" />
                                    <h4 className="font-semibold">
                                        {errorNotification.type === 'error' ? 'Lỗi Kết Nối' : 'Cảnh Báo'}
                                    </h4>
                                </div>
                                <p className="text-sm mb-2">{errorNotification.message}</p>

                                {/* YOLO specific error guidance */}
                                {errorNotification.message.includes("No active stream") && (
                                    <div className="text-xs bg-white bg-opacity-50 p-2 rounded mt-2">
                                        <p className="font-medium">Hướng dẫn khắc phục:</p>
                                        <ul className="list-disc list-inside mt-1 space-y-1">
                                            <li>Kiểm tra YOLO server đang chạy</li>
                                            <li>Đảm bảo camera được kết nối</li>
                                            <li>Thử tắt và bật lại stream</li>
                                            <li>Kiểm tra room ID: {serverRoomId}</li>
                                        </ul>
                                    </div>
                                )}
                            </div>
                            <button
                                onClick={() => setErrorNotification(prev => ({ ...prev, show: false }))}
                                className="ml-2 text-gray-400 hover:text-gray-600"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}

                {/* Event History Modal */}
                {showCatchEventModal && (
                    <EventHistoryModal
                        latestCatchEvent={latestCatchEvent}
                        selectedCamera={selectedCamera}
                        config={config}
                        onClose={() => setShowCatchEventModal(false)}
                    />
                )}

                {/* Settings Panel */}
                {showSettings && (
                    <SettingsPanel
                        config={config}
                        setConfig={setConfig}
                        onClose={() => setShowSettings(false)}
                    />
                )}

                {/* Camera Grid */}
                <CameraGrid
                    localVideoRef1={localVideoRef1}
                    localVideoRef3={localVideoRef3}
                    isLocalStreaming1={isLocalStreaming1}
                    isLocalStreaming3={isLocalStreaming3}
                    isServerStreaming={isServerStreaming}
                    yoloReceivedFrame={yoloCamera.receivedFrame}
                    yoloConnected={yoloCamera.isConnected}
                    config={config}
                />

                {/* Event History */}
                <EventHistory
                    catchEventHistory={catchEventHistory}
                    selectedCamera={selectedCamera}
                    onClearHistory={handleClearHistory}
                    onExportExcel={handleExportExcel}
                />
            </div>
        </div>
    );
}
