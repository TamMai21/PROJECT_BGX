import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Camera,
  Play,
  Square,
  Wifi,
  WifiOff,
  Zap,
  Settings,
  AlertCircle,
  CheckCircle,
  Clock,
  Car,
  X,
  Bell,
  BellOff,
  Video,
  Monitor,
  Webcam,
} from "lucide-react";

function useVideoSocket(serverUrl, roomId, maxFps = 25, cameraId) {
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
    const loadSocketIO = () => {
      return new Promise((resolve, reject) => {
        if (window.io) {
          resolve(window.io);
          return;
        }
        const script = document.createElement("script");
        script.src = "https://cdnjs.cloudflare.com/ajax/libs/socket.io/4.7.2/socket.io.js";
        script.onload = () => resolve(window.io);
        script.onerror = reject;
        document.head.appendChild(script);
      });
    };

    loadSocketIO()
      .then((io) => {
        const s = io(serverUrl, {
          transports: ["websocket"],
          timeout: 10000,
          reconnection: true,
          reconnectionAttempts: 5,
          reconnectionDelay: 2000,
          query: { cameraId },
        });
        setSocket(s);

        s.on("connect", () => {
          setIsConnected(true);
          console.log("Connected to server, joining room:", roomId);
          s.emit("join", roomId);
        });

        s.on("disconnect", () => {
          setIsConnected(false);
          setReceivedFrame(null);
          console.log("Disconnected from server");
        });

        s.on("connect_error", (err) => {
          setIsConnected(false);
          setLastError({ msg: String(err?.message || err) });
          console.error("Connection error:", err);
        });

        const onStatus = (payload) => {
          if (payload?.room_id && payload.room_id !== roomId) return;
          setStatus(payload);
          console.log("Server status:", payload);
        };

        const onError = (payload) => {
          if (payload?.room_id && payload.room_id !== roomId) return;
          setLastError(payload);
          console.error("Server error:", payload);
        };

        const onFrame = (payload) => {
          const now = performance.now();
          const minInterval = 1000 / Math.max(1, maxFps);
          if (now - fpsGateRef.current < minInterval) return;
          fpsGateRef.current = now;

          console.log("Received frame payload:", payload);
          if (payload?.image) {
            setReceivedFrame(`data:image/jpeg;base64,${payload.image}`);
          }
        };

        const onDetections = (payload) => {
          if (payload?.room_id && payload.room_id !== roomId) return;
          setDetections(payload?.detections || []);
          setDetectionCount(payload?.detection_count ?? 0);
          setInferenceMs(payload?.inference_ms ?? null);
          console.log("Detections received:", payload);
        };

        const onArrival = (payload) => {
          if (payload?.room_id && payload.room_id !== roomId) return;
          setArrival(payload);
          setTimeout(() => setArrival(null), 5000);
          if (payload?.inference_ms != null) setInferenceMs(payload.inference_ms);
          console.log("Vehicle arrival detected:", payload);
        };

        s.on("status", onStatus);
        s.on("error", onError);
        s.on("frame", onFrame);
        s.on("detections", onDetections);
        s.on("vehicle_arrival", onArrival);
        s.on("pong", (d) => console.log("pong:", d));

        return () => {
          s.off("status", onStatus);
          s.off("error", onError);
          s.off("frame", onFrame);
          s.off("detections", onDetections);
          s.off("vehicle_arrival", onArrival);
          s.disconnect();
        };
      })
      .catch((error) => {
        console.error("Failed to load Socket.IO:", error);
        setLastError({ msg: "Failed to load Socket.IO library" });
      });
  }, [serverUrl, roomId, maxFps, cameraId]);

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
  const localVideoRef1 = useRef(null); // Cam 1: Droidcam
  const localVideoRef3 = useRef(null); // Cam 3: Webcam rời
  const canvasRef = useRef(null);
  const streamRef1 = useRef(null);
  const streamRef3 = useRef(null);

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

  const [config, setConfig] = useState({
    maxFps: 25,
    confidence: 0.25,
    enableSound: true,
    notificationTimeout: 10000,
    enableCatchEventAlert: true,
    syncMode: true,
    autoDetectPlate: true,
  });

  const yoloCamera = useVideoSocket(serverUrl, roomId, config.maxFps, "yolo");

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

  const toggleNotifications = async () => {
    if (!("Notification" in window)) {
      alert("Browser này không hỗ trợ thông báo desktop");
      return;
    }
    if (notificationPermission === "denied") {
      alert("Thông báo đã bị từ chối. Vui lòng bật lại trong cài đặt browser.");
      return;
    }
    if (!notificationsEnabled) {
      const granted = await requestNotificationPermission();
      if (granted) {
        setNotificationsEnabled(true);
        setNotificationPermission("granted");
        showNotification("SmartGate Thông báo đã bật!", {
          body: "Bạn sẽ nhận được thông báo khi phát hiện xe",
        });
      } else {
        setNotificationPermission(Notification.permission);
      }
    } else {
      setNotificationsEnabled(false);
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
      oscillator.type = "sine";
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.01,
        audioContext.currentTime + 0.5
      );
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (e) {
      console.warn("Could not play notification sound:", e);
    }
  };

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

      playNotificationSound();

      const historyItem = {
        id: Date.now(),
        timestamp: new Date().toLocaleTimeString("vi-VN"),
        message,
        count: yoloCamera.arrival.count,
        detections: yoloCamera.arrival.detections?.slice(0, 3) || [],
      };
      setNotificationHistory((prev) => [historyItem, ...prev.slice(0, 9)]);

      if (notification) {
        notification.onclick = () => {
          window.focus();
          notification.close();
        };
      }
    }
  }, [yoloCamera.arrival, notificationsEnabled, config.enableSound, runCatchEvent]);

  useEffect(() => {
    if (yoloCamera.socket && yoloCamera.isConnected) {
      yoloCamera.socket.emit("join", roomId);
      const onStatus = (data) => {
        if (data?.msg?.includes("Joined room")) {
          console.log("Confirm room join:", roomId);
        }
      };
      yoloCamera.socket.on("status", onStatus);
      return () => yoloCamera.socket.off("status", onStatus);
    }
  }, [yoloCamera.socket, yoloCamera.isConnected, roomId]);

  const startLocalCamera1 = useCallback(async () => {
    try {
      const droidcamDeviceId = "3e02ae6ab7633c5e2ee0e104fc7859c47d376e48bbf0185b2cdfb1406ce82e1f";
      const constraints = {
        video: {
          deviceId: { exact: droidcamDeviceId },
          width: { ideal: 1280, max: 1920 },
          height: { ideal: 720, max: 1080 },
          frameRate: { ideal: config.maxFps, max: 60 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (localVideoRef1.current) {
        localVideoRef1.current.srcObject = stream;
        streamRef1.current = stream;
        localVideoRef1.current.onloadedmetadata = () => {
          console.log("Cam 1 (Droidcam) ready:", {
            width: localVideoRef1.current.videoWidth,
            height: localVideoRef1.current.videoHeight,
          });
        };
      }
      setIsLocalStreaming1(true);
      setError(null);
    } catch (e) {
      setError("Không thể truy cập Cam 1 (Droidcam): " + e.message);
      console.error("Cam 1 error:", e);
    }
  }, [config.maxFps]);

  const startLocalCamera3 = useCallback(async () => {
    try {
      const rapooDeviceId = "587fea698c656fd1944483ad68ef1e43e658e7f9f4438785ed3cfda6428d8312";
      const constraints = {
        video: {
          deviceId: { exact: rapooDeviceId },
          width: { min: 640, ideal: 1280, max: 1920 },
          height: { min: 480, ideal: 720, max: 1080 },
          frameRate: { min: 10, ideal: config.maxFps, max: 30 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (localVideoRef3.current) {
        localVideoRef3.current.srcObject = stream;
        streamRef3.current = stream;
        localVideoRef3.current.onloadedmetadata = () => {
          console.log("Cam 3 (Webcam rời) ready:", {
            width: localVideoRef3.current.videoWidth,
            height: localVideoRef3.current.videoHeight,
          });
        };
      }
      setIsLocalStreaming3(true);
      setError(null);
    } catch (e) {
      if (e.name === "NotReadableError") {
        setError("Không thể truy cập Cam 3 (Webcam rời): Thiết bị đang được sử dụng bởi ứng dụng khác. Vui lòng đóng ứng dụng đó và thử lại.");
      } else {
        setError(`Không thể truy cập Cam 3 (Webcam rời): ${e.name} - ${e.message}`);
      }
      console.error("Cam 3 error:", e);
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
    console.log("Đang gửi yêu cầu join room:", roomId);
    yoloCamera.socket.emit("join", roomId);
    setTimeout(() => {
      console.log("Đang gửi yêu cầu start_stream với source: builtin");
      yoloCamera.socket.emit("start_stream", {
        room_id: roomId,
        source: "builtin",
      });
    }, 200);
    setIsServerStreaming(true);
    setError(null);
  }, [yoloCamera.socket, yoloCamera.isConnected, roomId]);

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
        console.log("Available cameras:", videoDevices);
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
    return () => {
      stopServerStream();
      stopLocalStream1();
      stopLocalStream3();
    };
  }, [stopServerStream, stopLocalStream1, stopLocalStream3]);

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-7xl mx-auto">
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

        <canvas ref={canvasRef} style={{ display: "none" }} />

        <div className="bg-white rounded-xl shadow-sm p-4 mb-6 border border-slate-200">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div className="flex gap-4 items-center flex-wrap">
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-lg ${yoloCamera.isConnected
                  ? "bg-green-50 text-green-700 border border-green-200"
                  : "bg-red-50 text-red-700 border border-red-200"
                  }`}
              >
                {yoloCamera.isConnected ? <Wifi size={16} /> : <WifiOff size={16} />}
                <span className="font-medium text-sm">
                  {yoloCamera.isConnected ? "Kết nối YOLO" : "Mất kết nối YOLO"}
                </span>
              </div>
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-lg ${isLocalStreaming1
                  ? "bg-green-50 text-green-700 border border-green-200"
                  : "bg-red-50 text-red-700 border border-red-200"
                  }`}
              >
                {isLocalStreaming1 ? <Wifi size={16} /> : <WifiOff size={16} />}
                <span className="font-medium text-sm">
                  {isLocalStreaming1 ? "Cam 1 (Droidcam) ON" : "Cam 1 OFF"}
                </span>
              </div>
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-lg ${isLocalStreaming3
                  ? "bg-green-50 text-green-700 border border-green-200"
                  : "bg-red-50 text-red-700 border border-red-200"
                  }`}
              >
                {isLocalStreaming3 ? <Wifi size={16} /> : <WifiOff size={16} />}
                <span className="font-medium text-sm">
                  {isLocalStreaming3 ? "Cam 3 (Webcam) ON" : "Cam 3 OFF"}
                </span>
              </div>
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-lg ${config.syncMode
                  ? "bg-purple-50 text-purple-700 border border-purple-200"
                  : "bg-gray-50 text-gray-600 border border-gray-200"
                  }`}
              >
                <Monitor size={16} />
                <span className="font-medium text-sm">
                  {config.syncMode ? "Đồng bộ ON" : "Đồng bộ OFF"}
                </span>
              </div>
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 text-blue-700 border border-blue-200`}
              >
                <Webcam size={16} />
                <span className="font-medium text-sm">
                  Camera {parseInt(selectedCamera) + 1}
                </span>
              </div>
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-lg ${config.autoDetectPlate
                  ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                  : "bg-gray-50 text-gray-600 border border-gray-200"
                  }`}
              >
                <span className="font-medium text-sm">
                  {config.autoDetectPlate ? "Auto Plate ON" : "Auto Plate OFF"}
                </span>
              </div>
              {isDetectingPlate && (
                <div className="flex items-center gap-2 px-3 py-2 bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                  <span className="font-medium text-sm">
                    Đang detect biển số...
                  </span>
                </div>
              )}
              {(isServerStreaming || isLocalStreaming1 || isLocalStreaming3) && (
                <div className="flex items-center gap-2 px-3 py-2 bg-red-50 text-red-700 border border-red-200 rounded-lg">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="font-medium text-sm">LIVE</span>
                </div>
              )}
              {isProcessingEntry && (
                <div className="flex items-center gap-2 px-3 py-2 bg-green-50 text-green-700 border border-green-200 rounded-lg">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="font-medium text-sm">Đang lưu xe VÀO...</span>
                </div>
              )}
              {isProcessingExit && (
                <div className="flex items-center gap-2 px-3 py-2 bg-orange-50 text-orange-700 border border-orange-200 rounded-lg">
                  <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
                  <span className="font-medium text-sm">Đang xử lý xe RA...</span>
                </div>
              )}
              {vehicleEntryData && (
                <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg">
                  <span className="font-medium text-sm">
                    Đã lưu: {vehicleEntryData.plate || "N/A"}
                  </span>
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
                <span className="font-medium text-orange-600">
                  {catchEventHistory.length}
                </span>
                <span>xe vào</span>
              </div>
              {lastPlateResult?.plate && (
                <div className="flex items-center gap-1">
                  <span className="font-medium text-indigo-600">
                    {lastPlateResult.plate}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-slate-200">
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <div className="flex flex-wrap gap-3">
              <div className="relative">
                <button
                  onClick={() => setShowCameraSelector(!showCameraSelector)}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
                >
                  <Video size={18} />
                  Camera {parseInt(selectedCamera) + 1}
                </button>
                {showCameraSelector && (
                  <div
                    className="absolute bottom-full left-0 mb-2 bg-white border border-slate-200 rounded-lg shadow-lg min-w-48"
                    style={{ zIndex: 1000 }}
                  >
                    {availableCameras.map((camera) => (
                      <button
                        key={camera.index}
                        onClick={() => {
                          handleCameraChange(camera.index);
                          setShowCameraSelector(false);
                        }}
                        className={`w-full text-left px-4 py-2 hover:bg-slate-50 ${selectedCamera === camera.index
                          ? "bg-indigo-50 text-indigo-700 font-medium"
                          : "text-slate-700"
                          } first:rounded-t-lg last:rounded-b-lg`}
                      >
                        <div className="flex items-center gap-2">
                          <Webcam size={16} />
                          <span>{camera.label}</span>
                          {selectedCamera === camera.index && (
                            <CheckCircle size={16} className="ml-auto" />
                          )}
                        </div>
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        handleCameraChange("1");
                        setShowCameraSelector(false);
                      }}
                      className={`w-full text-left px-4 py-2 hover:bg-slate-50 ${selectedCamera === "1"
                        ? "bg-indigo-50 text-indigo-700 font-medium"
                        : "text-slate-700"
                        } rounded-b-lg`}
                    >
                      <div className="flex items-center gap-2">
                        <Zap size={16} />
                        <span>Cam 2 (YOLO)</span>
                        {selectedCamera === "1" && (
                          <CheckCircle size={16} className="ml-auto" />
                        )}
                      </div>
                    </button>
                  </div>
                )}
              </div>
              <button
                onClick={startLocalCamera1}
                disabled={isLocalStreaming1}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
              >
                <Camera size={18} />
                {isLocalStreaming1 ? "Cam 1 đang bật" : "Bật Cam 1 (Droidcam)"}
              </button>
              <button
                onClick={startLocalCamera3}
                disabled={isLocalStreaming3}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
              >
                <Camera size={18} />
                {isLocalStreaming3 ? "Cam 3 đang bật" : "Bật Cam 3 (Webcam)"}
              </button>
              {!config.syncMode && (
                <button
                  onClick={isServerStreaming ? stopServerStream : startServerStream}
                  disabled={!yoloCamera.isConnected}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed ${isServerStreaming
                    ? "bg-red-600 text-white hover:bg-red-700"
                    : "bg-green-600 text-white hover:bg-green-700"
                    }`}
                >
                  {isServerStreaming ? <Square size={18} /> : <Play size={18} />}
                  {isServerStreaming ? "Dừng YOLO" : "Bắt đầu YOLO"}
                </button>
              )}
              <button
                onClick={captureAndDetectPlate}
                disabled={selectedCamera === "1" || !(isLocalStreaming1 || isLocalStreaming3) || isDetectingPlate}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
              >
                <Camera size={18} />
                {isDetectingPlate ? "Đang detect..." : "Detect Biển số"}
              </button>
              <button
                onClick={testCatchEvent}
                className="flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors font-medium"
              >
                Test Xe VÀO
              </button>
              <button
                onClick={testVehicleExit}
                disabled={!vehicleEntryData}
                className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
              >
                Test Xe RA
              </button>
              <button
                onClick={stopLocalStream1}
                disabled={!isLocalStreaming1}
                className="flex items-center gap-2 px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
              >
                <Square size={18} />
                Dừng Cam 1
              </button>
              <button
                onClick={stopLocalStream3}
                disabled={!isLocalStreaming3}
                className="flex items-center gap-2 px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
              >
                <Square size={18} />
                Dừng Cam 3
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
            <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-slate-800">
                    Xe Vào Phát Hiện!
                  </h3>
                  <button
                    onClick={() => setShowCatchEventModal(false)}
                    className="text-slate-400 hover:text-slate-600 p-1"
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="bg-slate-100 rounded-lg h-64 flex items-center justify-center border-2 border-slate-300">
                      <div className="text-center text-slate-500">
                        <div className="text-4xl mb-2">📷</div>
                        <div className="text-sm">Ảnh xe bắt được</div>
                      </div>
                    </div>
                    {latestCatchEvent.plate && (
                      <div className="bg-indigo-50 border-2 border-indigo-300 rounded-lg p-4">
                        <h4 className="font-bold text-indigo-800 mb-2 text-sm">
                          Biển số xe:
                        </h4>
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
                          <span className="font-semibold text-green-800 text-sm">
                            Thời gian:
                          </span>
                          <div className="text-green-900 font-medium text-lg">
                            {latestCatchEvent.timestamp}
                          </div>
                        </div>
                        <div>
                          <span className="font-semibold text-green-800 text-sm">
                            Số xe:
                          </span>
                          <div className="text-green-900 font-bold text-lg">
                            {latestCatchEvent.vehicleCount} chiếc
                          </div>
                        </div>
                        <div>
                          <span className="font-semibold text-green-800 text-sm">
                            Camera:
                          </span>
                          <div className="text-green-900 font-medium">
                            Cam {parseInt(selectedCamera) + 1}
                          </div>
                        </div>
                        <div>
                          <span className="font-semibold text-green-800 text-sm">
                            Xử lý:
                          </span>
                          <div className="text-green-900 font-medium">
                            {latestCatchEvent.inferenceTime.toFixed(1)}ms
                          </div>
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
                        <h4 className="font-semibold text-slate-800 mb-3">
                          Chi tiết các xe:
                        </h4>
                        <div className="space-y-2">
                          {latestCatchEvent.detections.map((det, idx) => (
                            <div
                              key={idx}
                              className="bg-slate-50 rounded-lg p-3 border border-slate-300"
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-semibold text-slate-800 capitalize">
                                  {det.class_name}
                                </span>
                                <span className="text-sm text-green-700 font-bold bg-green-100 px-3 py-1 rounded-full">
                                  {(det.confidence * 100).toFixed(1)}%
                                </span>
                              </div>
                              <div className="text-sm text-slate-600">
                                <span>
                                  Diện tích: {det.area?.toLocaleString()}px²
                                </span>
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
              <h3 className="text-lg font-semibold text-slate-800">
                Cài đặt hệ thống
              </h3>
              <button
                onClick={() => setShowSettings(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X size={20} />
              </button>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Max FPS:{" "}
                  <span className="text-blue-600 font-semibold">
                    {config.maxFps}
                  </span>
                </label>
                <input
                  type="range"
                  min="10"
                  max="60"
                  value={config.maxFps}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      maxFps: parseInt(e.target.value),
                    }))
                  }
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>10</span>
                  <span>60</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Confidence:{" "}
                  <span className="text-green-600 font-semibold">
                    {config.confidence}
                  </span>
                </label>
                <input
                  type="range"
                  min="0.1"
                  max="0.9"
                  step="0.05"
                  value={config.confidence}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      confidence: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>0.1</span>
                  <span>0.9</span>
                </div>
              </div>
              <div className="md:col-span-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-slate-700">
                      Âm thanh thông báo
                    </label>
                    <button
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          enableSound: !prev.enableSound,
                        }))
                      }
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${config.enableSound ? "bg-blue-600" : "bg-slate-200"
                        }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${config.enableSound ? "translate-x-6" : "translate-x-1"
                          }`}
                      />
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-slate-700">
                      Cảnh báo xe vào
                    </label>
                    <button
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          enableCatchEventAlert: !prev.enableCatchEventAlert,
                        }))
                      }
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${config.enableCatchEventAlert
                        ? "bg-orange-600"
                        : "bg-slate-200"
                        }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${config.enableCatchEventAlert
                          ? "translate-x-6"
                          : "translate-x-1"
                          }`}
                      />
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-slate-700">
                      Đồng bộ camera
                    </label>
                    <button
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          syncMode: !prev.syncMode,
                        }))
                      }
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${config.syncMode ? "bg-purple-600" : "bg-slate-200"
                        }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${config.syncMode ? "translate-x-6" : "translate-x-1"
                          }`}
                      />
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-slate-700">
                      Tự động detect biển số
                    </label>
                    <button
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          autoDetectPlate: !prev.autoDetectPlate,
                        }))
                      }
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${config.autoDetectPlate ? "bg-indigo-600" : "bg-slate-200"
                        }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${config.autoDetectPlate ? "translate-x-6" : "translate-x-1"
                          }`}
                      />
                    </button>
                  </div>
                </div>
                <div className="mt-4 text-sm text-slate-600 bg-slate-50 p-3 rounded-lg">
                  <strong>Tự động detect biển số:</strong> Khi bật, hệ thống sẽ
                  tự động chụp ảnh và nhận dạng biển số mỗi khi phát hiện xe
                  vào.
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Camera size={20} />
                Cam 1 (Droidcam)
              </h3>
              <div className="text-xs text-slate-500 mt-1">
                {isLocalStreaming1 && localVideoRef1.current
                  ? `${localVideoRef1.current.videoWidth || "?"}x${localVideoRef1.current.videoHeight || "?"}px`
                  : "Không hoạt động"}
              </div>
            </div>
            <div className="relative bg-slate-900 aspect-video">
              <video
                ref={localVideoRef1}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {isLocalStreaming1 && (
                <div className="absolute top-3 left-3 bg-green-600 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                  CAM 1 LIVE
                </div>
              )}
              {!isLocalStreaming1 && (
                <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                  <div className="text-center">
                    <Camera size={48} className="mx-auto mb-3 opacity-50" />
                    <p className="text-lg font-medium">Cam 1 chưa được bật</p>
                    <p className="text-sm">Nhấn Bật Cam 1 (Droidcam)</p>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Zap size={20} />
                Cam 2 (YOLO)
              </h3>
              <div className="text-xs text-slate-500 mt-1">
                {yoloCamera.receivedFrame ? "Nhận dữ liệu từ server " : "Chờ dữ liệu "}
                {config.syncMode && (
                  <span className="ml-2 text-purple-600">Đồng bộ</span>
                )}
              </div>
            </div>
            <div className="relative bg-slate-900 aspect-video">
              {yoloCamera.receivedFrame ? (
                <img
                  src={yoloCamera.receivedFrame}
                  alt="YOLO Processed Stream"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                  <div className="text-center">
                    <Zap size={48} className="mx-auto mb-3 opacity-50" />
                    <p className="text-lg font-medium">
                      {yoloCamera.isConnected
                        ? isServerStreaming
                          ? "Chờ khung hình từ server"
                          : config.syncMode
                            ? "Bật camera để tự động stream"
                            : "Stream chưa được bắt đầu"
                        : "Chưa kết nối server"}
                    </p>
                  </div>
                </div>
              )}
              {isServerStreaming && yoloCamera.receivedFrame && (
                <div className="absolute top-3 left-3 bg-red-600 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                  YOLO LIVE
                </div>
              )}
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Camera size={20} />
                Cam 3 (Webcam rời)
              </h3>
              <div className="text-xs text-slate-500 mt-1">
                {isLocalStreaming3 && localVideoRef3.current
                  ? `${localVideoRef3.current.videoWidth || "?"}x${localVideoRef3.current.videoHeight || "?"}px`
                  : "Không hoạt động"}
              </div>
            </div>
            <div className="relative bg-slate-900 aspect-video">
              <video
                ref={localVideoRef3}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {isLocalStreaming3 && (
                <div className="absolute top-3 left-3 bg-blue-600 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                  CAM 3 LIVE
                </div>
              )}
              {!isLocalStreaming3 && (
                <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                  <div className="text-center">
                    <Camera size={48} className="mx-auto mb-3 opacity-50" />
                    <p className="text-lg font-medium">Cam 3 chưa được bật</p>
                    <p className="text-sm">Nhấn Bật Cam 3 (Webcam)</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {catchEventHistory.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Car size={20} className="text-orange-600" />
              Lịch sử sự kiện xe vào ({catchEventHistory.length})
            </h3>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {catchEventHistory.map((event) => (
                <div
                  key={event.id}
                  className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border border-orange-200"
                >
                  <div className="flex-1">
                    <div className="font-medium text-slate-800">
                      {event.vehicleCount} xe -{" "}
                      {event.detections.map((d) => d.class_name).join(", ")}
                      {event.plate && (
                        <span className="ml-2 text-indigo-700 font-bold">
                          | Biển số: {event.plate}
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-slate-500 mt-1">
                      {event.fullTimestamp} | {event.inferenceTime.toFixed(2)}ms
                      | Camera {parseInt(selectedCamera) + 1}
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
                }}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                Xuất Excel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}