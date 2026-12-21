import React, { useEffect, useRef, useState, useMemo } from "react";
import defaultImage from "../image/default_image.jpg";
import { Card, ListGroup } from "react-bootstrap";
import {
  handleCheckInfoWhenOut,
  handleSaveInfoWhenIn,
  recognizePlate,
  confirmScanExit,
} from "../services/api";

import { useSelector } from "react-redux";
import "./Scan.css";
import "./ModernScan.css";
import { base64ToBlob } from '../util/convertImgFile';
import { toast } from "react-toastify";
import { haandleGetParkingLotInfo, handleSaveInOutHistory } from "../services/employeeServices";
import { announceVehicleStatus } from "../util/vehicleAudio";
import { getRfidWebSocketUrl } from "../util/rfidWebSocket";

const defaultFacePlaceholder = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250" fill="none">
  <rect width="400" height="250" fill="#0f172a" rx="10"/>
  <path d="M25 50 V 25 H 50" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
  <path d="M375 50 V 25 H 350" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
  <path d="M25 200 V 225 H 50" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
  <path d="M375 200 V 225 H 350" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
  <circle cx="200" cy="100" r="38" stroke="#475569" stroke-width="3" stroke-dasharray="6 6"/>
  <path d="M150 170 C 150 140, 250 140, 250 170" stroke="#475569" stroke-width="3" stroke-dasharray="6 6"/>
  <text x="200" y="210" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="14" font-weight="600" text-anchor="middle">CHỜ CHỤP KHUÔN MẶT</text>
</svg>
`)}`;

const defaultPlatePlaceholder = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250" fill="none">
  <rect width="400" height="250" fill="#0f172a" rx="10"/>
  <path d="M25 50 V 25 H 50" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
  <path d="M375 50 V 25 H 350" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
  <path d="M25 200 V 225 H 50" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
  <path d="M375 200 V 225 H 350" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
  <rect x="110" y="75" width="180" height="70" rx="8" stroke="#475569" stroke-width="3" stroke-dasharray="6 6"/>
  <text x="200" y="117" fill="#475569" font-family="system-ui, sans-serif" font-size="18" font-weight="bold" text-anchor="middle">59-X1 888.88</text>
  <text x="200" y="210" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="14" font-weight="600" text-anchor="middle">CHỜ CHỤP BIỂN SỐ</text>
</svg>
`)}`;

const Scan = () => {
  const frontCameraRefs = [useRef(null)];
  const backCameraRefs = [useRef(null)];
  const frontStreamRef = useRef(null);
  const backStreamRef = useRef(null);
  const frontImages = useRef([]);
  const backImages = useRef([]);
  const user = useSelector(state => state.user);
  const stationaryId = user?.stationaryId;

  const [devices, setDevices] = useState([]);
  const [selectedDeviceId1, setSelectedDeviceId1] = useState('');
  const [selectedDeviceId2, setSelectedDeviceId2] = useState('');

  const [capturedImages, setCapturedImages] = useState([]);
  const [userDetached, setUserDetached] = useState();
  const [stationaryData, setStationaryData] = useState({});
  const [capacityChange, setCapacityChange] = useState(false);
  const [liveTimeStr, setLiveTimeStr] = useState(new Date().toLocaleTimeString('vi-VN'));
  const [isCarMode, setIsCarMode] = useState(false); // Nút switch Cổng Ô tô (bỏ qua quét mặt)
  const [isCameraActive, setIsCameraActive] = useState(false); // Trạng thái bật/tắt camera
  const [faceWarningConfirm, setFaceWarningConfirm] = useState(null);
  const [isConfirmingFaceExit, setIsConfirmingFaceExit] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveTimeStr(new Date().toLocaleTimeString('vi-VN'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchParkingLotData = async () => {
      try {
        const targetStation = stationaryId || 'T';
        let res = await haandleGetParkingLotInfo(targetStation);
        console.log('Fetched parking lot data: ', res);
        const data = res?.DT || res?.data || (res && !res.error ? res : null);
        if (data && typeof data === 'object') {
          setStationaryData(data);
        }
      } catch (error) {
        console.error('Error fetching parking lot data:', error);
      }
    };
    fetchParkingLotData();
    const interval = setInterval(fetchParkingLotData, 3000);
    return () => clearInterval(interval);
  }, [capacityChange, stationaryId]);




  useEffect(() => {
    async function getDevices() {
      try {
        // Đảm bảo Python giải phóng camera trước khi Scan.jsx truy cập
        try {
          const rawYoloUrl = process.env.REACT_APP_YOLO_SERVER_URL;
          const yoloUrl = (!rawYoloUrl || rawYoloUrl.startsWith('/') || rawYoloUrl.includes('/cellvany/')) ? '' : rawYoloUrl;
          await fetch(`${yoloUrl}/api/camera/release`, { method: 'POST' });
          await new Promise(r => setTimeout(r, 200));
        } catch (e) { }

        // Xin quyền truy cập camera trước
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false
        });

        // Dừng stream ngay sau khi có quyền
        stream.getTracks().forEach(track => track.stop());

        // Đợi một chút để browser cập nhật danh sách devices
        await new Promise(resolve => setTimeout(resolve, 100));

        const allDevices = await navigator.mediaDevices.enumerateDevices();
        // console.log('allDevices: ', allDevices);

        const videoDevices = allDevices.filter(
          (device) => device.kind === "videoinput" && device.deviceId && device.deviceId !== ""
        );

        // console.log('videoDevices found:', videoDevices.length, videoDevices);
        setDevices(videoDevices);

        if (videoDevices.length > 0) {
          // An toàn hơn: kiểm tra từng device trước khi gán
          setSelectedDeviceId1(videoDevices[0]?.deviceId || "");

          // Nếu có >= 2 camera thì dùng camera thứ 2, không thì dùng camera đầu
          if (videoDevices.length > 1) {
            setSelectedDeviceId2(videoDevices[1]?.deviceId || "");
          } else {
            setSelectedDeviceId2(videoDevices[0]?.deviceId || "");
          }
        }
      } catch (err) {
        console.error("Lỗi khi liệt kê thiết bị:", err);
      }
    }
    getDevices();

    return () => {
      stopCameraStream(frontStreamRef, frontCameraRefs);
      stopCameraStream(backStreamRef, backCameraRefs);
    };
  }, []);
  const stopCameraStream = (streamRef, videoRefs) => {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    videoRefs.forEach(ref => {
      if (ref.current?.srcObject === stream) {
        ref.current.srcObject = null;
      }
    });
  };

  const setupStream = async (deviceId, videoRefs, streamRef, isCancelled) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: deviceId } },
        audio: false
      });

      if (isCancelled()) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      streamRef.current = stream;
      videoRefs.forEach(ref => {
        if (ref.current) ref.current.srcObject = stream;
      });
    } catch (err) {
      if (!isCancelled()) {
        console.error("Lỗi khi truy cập camera:", err);
      }
    }
  };

  useEffect(() => {
    let cancelled = false;
    stopCameraStream(frontStreamRef, frontCameraRefs);

    if (isCameraActive && selectedDeviceId1 && !isCarMode) {
      setupStream(selectedDeviceId1, frontCameraRefs, frontStreamRef, () => cancelled);
    }

    return () => {
      cancelled = true;
      stopCameraStream(frontStreamRef, frontCameraRefs);
    };
  }, [selectedDeviceId1, isCarMode, isCameraActive]);

  useEffect(() => {
    let cancelled = false;
    stopCameraStream(backStreamRef, backCameraRefs);

    if (isCameraActive && selectedDeviceId2) {
      setupStream(selectedDeviceId2, backCameraRefs, backStreamRef, () => cancelled);
    }

    return () => {
      cancelled = true;
      stopCameraStream(backStreamRef, backCameraRefs);
    };
  }, [selectedDeviceId2, isCameraActive]);

  const startCameras = async () => {
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = allDevices.filter(
        (device) => device.kind === "videoinput" && device.deviceId
      );
      setDevices(videoDevices);

      const dev1 = selectedDeviceId1 || videoDevices[0]?.deviceId || "";
      const dev2 = selectedDeviceId2 || (videoDevices.length > 1 ? videoDevices[1]?.deviceId : dev1);

      stopCameraStream(frontStreamRef, frontCameraRefs);
      stopCameraStream(backStreamRef, backCameraRefs);

      if (dev2) {
        await setupStream(dev2, backCameraRefs, backStreamRef, () => false);
      }
      if (dev1 && !isCarMode) {
        await setupStream(dev1, frontCameraRefs, frontStreamRef, () => false);
      }
      setIsCameraActive(true);
      toast.success("Camera đã được bật!");
    } catch (err) {
      console.error("Lỗi khởi động camera:", err);
      toast.error("Không thể khởi động camera. Vui lòng cấp quyền.");
    }
  };

  const handleToggleCamera = async () => {
    if (isCameraActive) {
      stopCameraStream(frontStreamRef, frontCameraRefs);
      stopCameraStream(backStreamRef, backCameraRefs);
      setIsCameraActive(false);
      toast.info("Đã tắt camera");
    } else {
      await startCameras();
    }
  };

  const handleCapture = (cardData) => {
    let captured = [];

    // 1. Chụp từ Cam Biển số (Back Cam)
    let backImgData = defaultPlatePlaceholder;
    if (backCameraRefs[0]?.current) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = backCameraRefs[0].current.videoWidth || 640;
        canvas.height = backCameraRefs[0].current.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(backCameraRefs[0].current, 0, 0, canvas.width, canvas.height);
        backImgData = canvas.toDataURL('image/png');
        if (backImages.current[0]) backImages.current[0].src = backImgData;
      } catch (e) {
        console.error("Lỗi chụp Cam Biển số:", e);
      }
    }

    // 2. Chụp từ Cam Khuôn mặt (Front Cam) - Nếu ẩn ở Chế độ Ô tô thì dùng ảnh Cam Biển số làm mồi
    let frontImgData = backImgData;
    if (!isCarMode && frontCameraRefs[0]?.current) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = frontCameraRefs[0].current.videoWidth || 640;
        canvas.height = frontCameraRefs[0].current.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(frontCameraRefs[0].current, 0, 0, canvas.width, canvas.height);
        frontImgData = canvas.toDataURL('image/png');
        if (frontImages.current[0]) frontImages.current[0].src = frontImgData;
      } catch (e) {
        console.error("Lỗi chụp Cam Khuôn mặt:", e);
      }
    }

    const timestamp = new Date().toLocaleString();
    captured = [
      { camFront1: frontImgData, timestamp },
      { camBack1: backImgData, timestamp }
    ];

    console.log("Ảnh đã chụp:", captured);
    setCapturedImages(captured);
    setSnapshotFront(frontImgData);
    setSnapshotBack(backImgData);
    setCardData(cardData);
  };

  // Snapshot preview images state
  const [snapshotFront, setSnapshotFront] = useState(defaultFacePlaceholder);
  const [snapshotBack, setSnapshotBack] = useState(defaultPlatePlaceholder);

  //RFID
  const [uid, setUid] = useState("");
  const [mode, setMode] = useState("");
  const [logs, setLogs] = useState([]);

  const [cardData, setCardData] = useState({});
  const lastRfidScanRef = useRef({ uid: '', time: 0 });
  const isGuestPendingRef = useRef(false);

  useEffect(() => {
    isGuestPendingRef.current = Boolean(userDetached?.isGuest || userDetached?.requireManualConfirm);
  }, [userDetached]);

  useEffect(() => {
    const ws = new WebSocket(getRfidWebSocketUrl());

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      const now = Date.now();

      // Nếu đang có xe khách vãng lai chờ bảo vệ thu tiền và bấm Duyệt -> Không quẹt đè làm mất form
      if (isGuestPendingRef.current) {
        console.log('Đang chờ bảo vệ duyệt xe khách vãng lai, bỏ qua quẹt thẻ đè.');
        return;
      }

      // Debounce: Bỏ qua nếu cùng 1 thẻ quẹt dội nhiều lần trong vòng 2 giây
      if (data.uid === lastRfidScanRef.current.uid && (now - lastRfidScanRef.current.time) < 2000) {
        console.log('Bỏ qua quẹt thẻ dội liên tiếp (debounce):', data.uid);
        return;
      }
      lastRfidScanRef.current = { uid: data.uid, time: now };

      setUid(data.uid);
      setMode(data.mode);
      setLogs((prevLogs) => [...prevLogs, data]);
      console.log('data from card received: ', data);

      handleCapture({ ...data, isRfidSwipe: true });
    };

    ws.onclose = () => console.log("WebSocket disconnected");
    ws.onerror = (error) => console.log("WebSocket error:", error);

    return () => ws.close();
  }, []);

  // Chỉ gửi dữ liệu khi có sự kiện quẹt thẻ RFID thật sự từ WebSocket
  useEffect(() => {
    if (cardData?.isRfidSwipe && capturedImages.length > 0) {
      handleSaveData();
    }
  }, [cardData, capturedImages]);


  const handleSaveData = async () => {
    console.log('begin handleSaveData: ', cardData, '. imagecaptured: ', capturedImages);
    setUserDetached(undefined)

    if (cardData?.mode === "IN" || cardData?.mode === "OUT") {
      let formData = new FormData();
      formData.append("cardData", JSON.stringify(cardData));
      formData.append("imageFront", base64ToBlob(capturedImages[0].camFront1));
      formData.append("imageBack", base64ToBlob(capturedImages[1].camBack1));
      formData.append("stationCode", stationaryId);
      formData.append("isCarMode", isCarMode);
      // let dataSend = { cardData, capturedImages }
      console.log('run handleSaveData : ', stationaryId);

      // let response = cardData.mode === "IN" ?
      //     await handleSaveInfoWhenIn(dataSend)
      //     :
      //     await handleCheckInfoWhenOut(dataSend)

      let response = await recognizePlate(formData);

      console.log(`mode: ${cardData?.mode}. res: `, response);
      if (cardData?.mode === "IN" && +response?.EC === 1) {
        setUserDetached(response?.DT);
        setCapacityChange(!capacityChange);
        const pStr = response?.DT?.vehicleInfo?.[0]?.plate || response?.DT?.dataUser?.vehicleInfo?.[0]?.plate || response?.DT?.detachedPlate || "Chưa xác định";

        // Nếu là Khách Vãng Lai -> Cần bảo vệ thu tiền mặt/QR và bấm nút cho vào
        if (response?.DT?.isGuest || response?.DT?.requireManualConfirm) {
          setScanStatusAlert({
            type: 'warning',
            title: '🟡 XE KHÁCH VÃNG LAI - CHỜ BẢO VỆ DUYỆT VÀO',
            message: `Vui lòng THU TIỀN VÉ XE (Tiền mặt / Quét mã QR) và BẤM NÚT [DUYỆT CHO XE VÀO] màu xanh bên dưới để cho xe vào. Biển số xe: ${pStr}`,
            plate: pStr
          });
          toast.warning(`⚠️ Xe Khách vãng lai: Vui lòng thu tiền và bấm nút [DUYỆT CHO XE VÀO]!`);
          announceVehicleStatus("Xe khách vãng lai. Vui lòng thu tiền và duyệt cho xe vào.");
          return; // Giữ nguyên form chờ bảo vệ bấm nút duyệt
        }

        setScanStatusAlert({
          type: 'success',
          title: '🟢 XE VÀO THÀNH CÔNG',
          message: `Cho phép xe vào bãi. Biển số xe: ${pStr}`,
          plate: pStr
        });
        toast.success(`Xe vào thành công! Biển số: ${pStr}`);
        announceVehicleStatus("Xe vào thành công.");

      } else if (cardData?.mode === "OUT" && (+response?.EC === 4 || response?.DT?.faceWarning)) {
        setUserDetached(response?.DT);
        const pStr = response?.DT?.detachedPlate || response?.DT?.existedPlate || "Chưa xác định";
        setScanStatusAlert({
          type: 'warning',
          title: '🟡 CẢNH BÁO KHUÔN MẶT NGƯỜI ĐIỀU KHIỂN',
          message: response?.EM || 'Người điều khiển lúc ra khác với lúc vào. Vui lòng xác nhận cho xe ra!',
          plate: pStr
        });
        setFaceWarningConfirm({
          confirmToken: response?.DT?.confirmToken,
          plate: pStr,
          message: response?.EM || 'Người điều khiển lúc ra khác với lúc vào. Vui lòng xác nhận cho xe ra!',
          userInfo: response?.DT?.userInfo || response?.DT?.dataUser?.userInfo || null,
        });
        toast.warning(`⚠️ ${pStr} - ${response?.EM || 'Cảnh báo lệch khuôn mặt người lái!'}`);
        announceVehicleStatus("Cảnh báo khuôn mặt người điều khiển. Vui lòng xác nhận.");
        return;

      } else if (cardData?.mode === "OUT" && +response?.EC === 1) {
        setUserDetached(response?.DT);
        setCapacityChange(!capacityChange);
        const pStr = response?.DT?.detachedPlate || response?.DT?.existedPlate || response?.DT?.vehicleInfo?.[0]?.plate || "Chưa xác định";
        setScanStatusAlert({
          type: 'success',
          title: '🟢 XE RA THÀNH CÔNG',
          message: `Cho phép xe ra khỏi bãi. Biển số xe: ${pStr}`,
          plate: pStr
        });
        toast.success(`Xe ra thành công! Biển số: ${pStr}`);
        announceVehicleStatus("Xe ra thành công.");

      } else {
        setScanStatusAlert({
          type: 'danger',
          title: '🔴 QUÉT THẤT BẠI',
          message: response?.EM || 'Không nhận diện được biển số / dữ liệu không hợp lệ!',
          plate: null
        });
        toast.error(`${response?.EM || 'Quét thất bại'}`);
        announceVehicleStatus("Xử lý xe thất bại.");
      }

      if (+response?.EC !== 1) {
        // Tự động clear ảnh và trạng thái sau 3 giây nếu quét thất bại để sẵn sàng thử lại
        setTimeout(() => {
          resetScanState();
        }, 3000);
      } else {
        // Quét thành công: Tự động clear ảnh và thông tin sau 2.5s để sẵn sàng cho lượt xe tiếp theo
        if (cardData?.mode === "OUT" || (!response?.DT?.isGuest && !response?.DT?.requireManualConfirm)) {
          setTimeout(() => {
            resetScanState();
          }, 2500);
        } else {
          // Khách vãng lai: giữ thông tin vé để bảo vệ thu tiền và bấm Duyệt cho xe vào
          setTimeout(() => {
            setScanStatusAlert(null);
          }, 20000);
        }
      }


    } else {            //TEST bằng cách bấm
      // alert("Thẻ không hợp lệ.");
      // console.log('thẻ không hợp lệ');
      // return;

      // Chuẩn bị dữ liệu gửi lên server
      if (capturedImages.length >= 2) {
        let formData = new FormData();
        // formData.append("cardData", JSON.stringify(cardData));
        formData.append("imageFront", capturedImages[0].camFront1);
        formData.append("imageBack", capturedImages[1].camBack1);
        console.log('formData before call api: ', formData);

        try {
          let result = await recognizePlate(formData); // Gửi file lên server
          console.log("Kết quả nhận diện biển số (môi trường test):", result);
        } catch (error) {
          console.error("Lỗi khi gửi dữ liệu nhận diện biển số:", error);
        }
      } else {
        console.warn("Không đủ ảnh trong mảng capturedImages để xử lý!");
      }

      return;
    }
  }

  const handleDeleteData = () => {
    resetScanState();
  };

  //ấn ESC clear data
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        handleDeleteData();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);


  //END RFID

  // DATA USER AFTER DETACH
  const [isEditingPlate, setIsEditingPlate] = useState(false);
  const [editedPlate, setEditedPlate] = useState("");
  const [isSubmittingManual, setIsSubmittingManual] = useState(false);

  // Sync editedPlate when userDetached changes
  useEffect(() => {
    const plateFromDetached = userDetached?.dataUser?.vehicleInfo?.[0]?.plate || userDetached?.results?.[0]?.plate || "";
    if (plateFromDetached) {
      setEditedPlate(plateFromDetached);
    }
  }, [userDetached]);

  // Helper reset toàn bộ ảnh chụp và thông tin xe sau khi hoàn tất lượt xe
  const resetScanState = () => {
    setUserDetached(undefined);
    setCapturedImages([]);
    setCardData({});
    setEditedPlate("");
    setUid("");
    setMode(""); // Trở về trạng thái chờ, hiển thị ---
    setScanStatusAlert(null);
    setIsEditingPlate(false);
    setSnapshotFront(defaultFacePlaceholder);
    setSnapshotBack(defaultPlatePlaceholder);
    frontImages.current.forEach((img) => { if (img) img.src = defaultFacePlaceholder; });
    backImages.current.forEach((img) => { if (img) img.src = defaultPlatePlaceholder; });
  };

  // Helper chụp ảnh nhanh từ camera nếu chưa có trong capturedImages
  const captureCurrentCameraFrames = () => {
    let backImgData = defaultPlatePlaceholder;
    if (backCameraRefs[0]?.current) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = backCameraRefs[0].current.videoWidth || 640;
        canvas.height = backCameraRefs[0].current.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(backCameraRefs[0].current, 0, 0, canvas.width, canvas.height);
        backImgData = canvas.toDataURL('image/png');
        if (backImages.current[0]) backImages.current[0].src = backImgData;
      } catch (e) {
        console.error("Lỗi chụp Cam Biển số:", e);
      }
    }

    let frontImgData = backImgData;
    if (!isCarMode && frontCameraRefs[0]?.current) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = frontCameraRefs[0].current.videoWidth || 640;
        canvas.height = frontCameraRefs[0].current.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(frontCameraRefs[0].current, 0, 0, canvas.width, canvas.height);
        frontImgData = canvas.toDataURL('image/png');
        if (frontImages.current[0]) frontImages.current[0].src = frontImgData;
      } catch (e) {
        console.error("Lỗi chụp Cam Khuôn mặt:", e);
      }
    }

    setSnapshotFront(frontImgData);
    setSnapshotBack(backImgData);

    const timestamp = new Date().toLocaleString();
    const frames = [
      { camFront1: frontImgData, timestamp },
      { camBack1: backImgData, timestamp }
    ];
    setCapturedImages(frames);
    return frames;
  };

  // Xử lý khi nhân viên nhập biển số thủ công và bấm Xác nhận (VÀO hoặc RA), phuong an du phong
  const handleManualPlateSubmit = async (targetDirection = "IN") => {
    if (!editedPlate || !editedPlate.trim()) {
      toast.warning("Vui lòng nhập biển số xe!");
      return;
    }
    const cleanPlate = editedPlate.trim().toUpperCase();
    setIsSubmittingManual(true);
    try {
      // 1. Chụp khung hình từ webcam hiện tại (hoặc dùng ảnh đã chụp khi quẹt thẻ)
      let frames = capturedImages;
      if (!frames || frames.length < 2 || !frames[0]?.camFront1) {
        frames = captureCurrentCameraFrames();
      }

      // 2. Cập nhật mode theo nút nhân viên chọn (IN hoặc OUT)
      setMode(targetDirection);

      const currentCard = {
        uid: uid || "MANUAL_" + Date.now().toString().slice(-6),
        mode: targetDirection
      };
      setCardData(currentCard);

      const formData = new FormData();
      formData.append("cardData", JSON.stringify(currentCard));
      formData.append("manualPlate", cleanPlate);
      formData.append("isManual", "true");
      formData.append("entryMethod", "MANUAL");
      formData.append("stationCode", stationaryId || "9");
      formData.append("isCarMode", isCarMode ? "true" : "false");
      if (frames[0]?.camFront1) {
        formData.append("imageFront", base64ToBlob(frames[0].camFront1));
      }
      if (frames[1]?.camBack1) {
        formData.append("imageBack", base64ToBlob(frames[1].camBack1));
      }

      toast.info(`Đang đối soát xe ${targetDirection === 'IN' ? 'VÀO' : 'RA'} biển số "${cleanPlate}" & tải ảnh lên AWS S3...`);
      const response = await recognizePlate(formData);

      if (+response?.EC === 1) {
        setUserDetached(response?.DT);
        setIsEditingPlate(false);
        setCapacityChange(prev => !prev);
        const pStr = response?.DT?.vehicleInfo?.[0]?.plate || response?.DT?.detachedPlate || cleanPlate;

        if (targetDirection === 'OUT') {
          setScanStatusAlert({
            type: 'success',
            title: '🟢 SO KHỚP XE RA THÀNH CÔNG',
            message: `Xe biển số ${pStr} đã hoàn tất kiểm tra và cho phép ra khỏi bãi!`,
            plate: pStr
          });
          toast.success(`Đã xử lý xe RA thành công!`);
          announceVehicleStatus("So khớp xe ra thành công. Cho phép xe ra.");
          // Clear ảnh snapshot và toàn bộ form sau 2.5s để sẵn sàng cho xe tiếp theo
          setTimeout(() => {
            resetScanState();
          }, 2500);
        } else {
          // targetDirection === 'IN'
          if (response?.DT?.isGuest || response?.DT?.requireManualConfirm) {
            setScanStatusAlert({
              type: 'warning',
              title: '🟡 XE KHÁCH VÃNG LAI - CHỜ BẢO VỆ DUYỆT VÀO',
              message: `Vui lòng THU TIỀN VÉ XE (4.000 VNĐ) và BẤM NÚT [DUYỆT CHO XE VÀO] màu xanh bên dưới để cho xe vào. Biển số xe: ${pStr}`,
              plate: pStr
            });
            toast.warning(`⚠️ Xe Khách vãng lai: Vui lòng thu tiền 4.000đ và bấm nút [DUYỆT CHO XE VÀO]!`);
            announceVehicleStatus("Xe khách vãng lai. Vui lòng thu tiền và duyệt cho xe vào.");
            // KHÔNG tự động reset ở đây! Giữ nguyên màn hình và nút Duyệt để bảo vệ bấm sau khi thu tiền
            return;
          } else {
            // Xe thành viên đăng ký
            setScanStatusAlert({
              type: 'success',
              title: '🟢 ĐÃ CHO XE VÀO THÀNH CÔNG (THÀNH VIÊN)',
              message: `Biển số ${pStr} đã khớp với hồ sơ thành viên. Ảnh minh chứng đã lưu lên AWS S3. Sẵn sàng cho xe vào!`,
              plate: pStr
            });
            toast.success(`Đã cho xe vào thành công! Chủ xe: ${response?.DT?.dataUser?.userInfo?.name || response?.DT?.userInfo?.name || 'Thành viên'}`);
            announceVehicleStatus("So khớp biển số thành công. Cho phép xe vào.");
            // Chỉ tự động clear đối với xe thành viên đã tự động hoàn tất
            setTimeout(() => {
              resetScanState();
            }, 2500);
          }
        }
      } else if (+response?.EC === 4 || response?.DT?.faceWarning) {
        setUserDetached(response?.DT);
        const pStr = response?.DT?.detachedPlate || response?.DT?.existedPlate || cleanPlate;
        setScanStatusAlert({
          type: 'warning',
          title: '🟡 CẢNH BÁO KHUÔN MẶT NGƯỜI ĐIỀU KHIỂN',
          message: response?.EM || 'Người điều khiển lúc ra khác với lúc vào. Vui lòng xác nhận cho xe ra!',
          plate: pStr
        });
        setFaceWarningConfirm({
          confirmToken: response?.DT?.confirmToken,
          plate: pStr,
          message: response?.EM || 'Người điều khiển lúc ra khác với lúc vào. Vui lòng xác nhận cho xe ra!',
          userInfo: response?.DT?.userInfo || response?.DT?.dataUser?.userInfo || null,
        });
        toast.warning(`⚠️ ${pStr} - ${response?.EM || 'Cảnh báo lệch khuôn mặt người lái!'}`);
        announceVehicleStatus("Cảnh báo khuôn mặt người điều khiển. Vui lòng xác nhận.");
        return;
      } else {
        setScanStatusAlert({
          type: 'danger',
          title: `🔴 XỬ LÝ XE ${targetDirection === 'IN' ? 'VÀO' : 'RA'} THẤT BẠI`,
          message: response?.EM || "Không tìm thấy dữ liệu phù hợp với biển số này!",
          plate: cleanPlate
        });
        toast.error(response?.EM || "Không tìm thấy dữ liệu phù hợp với biển số này!");
        announceVehicleStatus(`Xử lý xe ${targetDirection === 'IN' ? 'vào' : 'ra'} thất bại.`);
        // Tự động clear ảnh và trạng thái sau 3 giây khi thất bại
        setTimeout(() => {
          resetScanState();
        }, 3000);
      }
    } catch (err) {
      console.error("Lỗi khi xử lý nhập biển số thủ công:", err);
      setScanStatusAlert({
        type: 'danger',
        title: `🔴 LỖI XỬ LÝ XE ${targetDirection === 'IN' ? 'VÀO' : 'RA'}`,
        message: err.message,
        plate: cleanPlate
      });
      toast.error("Không thể xử lý biển số thủ công: " + err.message);
      announceVehicleStatus(`Xử lý xe ${targetDirection === 'IN' ? 'vào' : 'ra'} thất bại.`);
      // Tự động clear ảnh và trạng thái sau 3 giây khi lỗi
      setTimeout(() => {
        resetScanState();
      }, 3000);
    } finally {
      setIsSubmittingManual(false);
    }
  };

  // Check if plate matches registered user's vehicles list
  const isPlateUnregistered = useMemo(() => {
    if (!userDetached || !editedPlate) return false;
    const userVehicles = userDetached?.dataUser?.userInfo?.vehicles || userDetached?.dataUser?.userInfo?.UserVehicles || [];
    if (!userVehicles || userVehicles.length === 0) return false;
    const match = userVehicles.some(v => (v.license_plate || v.plate || "").toUpperCase() === editedPlate.trim().toUpperCase());
    return !match;
  }, [userDetached, editedPlate]);

  // Manual Approve Entry/Exit Handler
  const handleManualApprove = async (overrideMode) => {
    const targetMode = overrideMode || (cardData?.mode === "OUT" ? "OUT" : "IN");
    const targetPlate = editedPlate || userDetached?.detachedPlate || userDetached?.vehicleInfo?.[0]?.plate || "";

    if (!targetPlate) {
      toast.error("Vui lòng nhập/kiểm tra biển số xe!");
      announceVehicleStatus("Xử lý xe thất bại. Vui lòng kiểm tra biển số.");
      return;
    }

    // Nếu lượt xe RA đã được backend xử lý & cập nhật slot tự động khi quẹt thẻ
    if (targetMode === "OUT" && (userDetached?.dataUser?.type === "OUT" || userDetached?.alreadySaved)) {
      toast.success("✅ Cho xe RA thành công!");
      announceVehicleStatus("Xe ra thành công.");
      resetScanState();
      return;
    }
    try {
      const payload = {
        userData: {
          userInfo: userDetached?.dataUser?.userInfo || userDetached?.userInfo || { userCode: "GUEST_KHACH_VANGLAI", name: "Khách vãng lai" },
          vehicleInfo: [{ plate: targetPlate, vehicle: { type: "Xe máy" } }],
          timeIn: targetMode === "IN" ? (userDetached?.dataUser?.timeIn || new Date().toISOString()) : (userDetached?.dataUser?.timeIn || new Date().toISOString()),
          timeOut: targetMode === "OUT" ? new Date().toISOString() : null,
          type: targetMode,
          stationId: stationaryId || "T",
          ref: userDetached?.ref || userDetached?.dataUser?.ref || userDetached?.sessionId || null
        }
      };
      let res = await handleSaveInOutHistory(payload);
      if (res && res.EC === 1) {
        setCapacityChange(!capacityChange);
        toast.success(targetMode === "IN" ? "✅ Đã thu tiền & Duyệt xe VÀO thành công!" : "✅ Cho xe RA thành công!");
        announceVehicleStatus(targetMode === "IN" ? "Xe vào thành công." : "Xe ra thành công.");

        // Reset form sau khi duyệt thành công
        resetScanState();
      } else {
        toast.error(res?.EM || "Lỗi khi xử lý cho xe vào/ra!");
        announceVehicleStatus("Xử lý xe thất bại.");
        setScanStatusAlert({
          type: 'danger',
          title: '🔴 XỬ LÝ THẤT BẠI',
          message: res?.EM || "Không thể xử lý cho xe vào/ra!",
          plate: targetPlate
        });
        setTimeout(() => {
          resetScanState();
        }, 3000);
      }
    } catch (err) {
      console.error("Lỗi khi duyệt xe thủ công:", err);
      toast.error("Không thể xử lý cho xe vào/ra!");
      announceVehicleStatus("Xử lý xe thất bại.");
      setScanStatusAlert({
        type: 'danger',
        title: '🔴 LỖI HỆ THỐNG',
        message: err.message,
        plate: targetPlate
      });
      setTimeout(() => {
        resetScanState();
      }, 3000);
    }
  };

  const [scanStatusAlert, setScanStatusAlert] = useState(null);

  return (
    <div className="main-content" style={{ minHeight: "100vh", backgroundColor: "#f8f9fa", padding: "20px" }}>


      {/* Unified Modern Dashboard Header */}
      <div className="row mb-4">
        <div className="col-12">
          <div
            className="card border-0 shadow-lg overflow-hidden position-relative"
            style={{
              background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #312e81 100%)',
              borderRadius: '16px',
              color: '#ffffff'
            }}
          >
            {/* Decorative Glow Elements */}
            <div
              className="position-absolute rounded-circle opacity-25"
              style={{
                width: '280px',
                height: '280px',
                background: 'radial-gradient(circle, #6366f1 0%, transparent 70%)',
                top: '-80px',
                right: '-40px',
                pointerEvents: 'none'
              }}
            ></div>

            <div className="card-body p-4 position-relative z-1">
              <div className="row align-items-center gy-3">
                {/* Left Side: System Title & Station Info */}
                <div className="col-lg-5 col-md-12">
                  <div className="d-flex align-items-center gap-3">
                    <div
                      className="d-flex align-items-center justify-content-center rounded-4 p-3 shadow-sm"
                      style={{
                        background: 'rgba(255, 255, 255, 0.1)',
                        backdropFilter: 'blur(12px)',
                        border: '1px solid rgba(255, 255, 255, 0.2)'
                      }}
                    >
                      <i className="bi bi-shield-lock-fill text-warning fs-2"></i>
                    </div>
                    <div>
                      <h4 className="fw-bold mb-1 tracking-wide text-white">
                        HỆ THỐNG GIÁM SÁT XE RA VÀO
                      </h4>
                      <div className="d-flex align-items-center gap-2 text-white-50 small mt-1">
                        <span className="badge bg-success bg-opacity-25 text-success border border-success border-opacity-25 rounded-pill px-2 py-1">
                          <i className="bi bi-broadcast me-1"></i> Trực Tuyến
                        </span>
                        <span>| Trạm trực: <strong>{stationaryId || "T-01"}</strong></span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Side: Guard & Realtime Station Metrics */}
                <div className="col-lg-7 col-md-12">
                  <div className="row g-2">
                    {/* Nhân viên trực */}
                    <div className="col-sm-4">
                      <div
                        className="p-3 rounded-3 h-100"
                        style={{
                          background: 'rgba(255, 255, 255, 0.07)',
                          backdropFilter: 'blur(8px)',
                          border: '1px solid rgba(255, 255, 255, 0.12)'
                        }}
                      >
                        <div className="text-white-50 small mb-1 d-flex align-items-center">
                          <i className="bi bi-person-badge text-info me-1"></i> Nhân Viên Trực
                        </div>
                        <div className="fw-bold text-white fs-6 text-truncate">
                          {user?.userData?.name || user?.userData?.userName || user?.account?.userCode || "Nhân viên trạm đỗ"}
                        </div>
                      </div>
                    </div>

                    {/* Khu vực trực */}
                    <div className="col-sm-4">
                      <div
                        className="p-3 rounded-3 h-100"
                        style={{
                          background: 'rgba(255, 255, 255, 0.07)',
                          backdropFilter: 'blur(8px)',
                          border: '1px solid rgba(255, 255, 255, 0.12)'
                        }}
                      >
                        <div className="text-white-50 small mb-1 d-flex align-items-center">
                          <i className="bi bi-geo-alt-fill text-success me-1"></i> Khu Vực Đỗ
                        </div>
                        <div className="fw-bold text-info fs-6 text-truncate">
                          {stationaryData?.description || "Bãi Đỗ Xe Chính"}
                        </div>
                      </div>
                    </div>

                    {/* Đồng hồ thời gian thực */}
                    <div className="col-sm-4">
                      <div
                        className="p-3 rounded-3 h-100"
                        style={{
                          background: 'rgba(255, 255, 255, 0.07)',
                          backdropFilter: 'blur(8px)',
                          border: '1px solid rgba(255, 255, 255, 0.12)'
                        }}
                      >
                        <div className="text-white-50 small mb-1 d-flex align-items-center">
                          <i className="bi bi-clock-history text-warning me-1"></i> Thời Gian Thực
                        </div>
                        <div className="fw-bold text-warning fs-6">
                          {liveTimeStr}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tiến độ */}
      {/* <div className="row mt-3">
        <div className="col-md-12">
          <div className="card" style={{ border: "none" }}>
            <div className="card-body">
              <div className="row">
                <h5>Tiến độ</h5>
                <div className="col-md-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    fill="blue"
                    className="bi bi-cursor-fill"
                    viewBox="0 0 16 16"
                  >
                    <path d="M14.082 2.182a.5.5 0 0 1 .103.557L8.528 15.467a.5.5 0 0 1-.917-.007L5.57 10.694.803 8.652a.5.5 0 0 1-.006-.916l12.728-5.657a.5.5 0 0 1 .556.103z" />
                  </svg>
                  <span className="text-primary">Bước 1</span>
                  <br />
                  <p style={{ fontWeight: "500" }}>Chờ xác nhận</p>
                </div>
                <div className="col-md-1">
                  <hr />
                </div>
                <div className="col-md-2">
                  <span>Bước 2</span>
                  <br />
                  <p style={{ fontWeight: "500" }}>Xe trong bãi</p>
                </div>
                <div className="col-md-1">
                  <hr />
                </div>
                <div className="col-md-2">
                  <span className="">Bước 3</span>
                  <br />
                  <p style={{ fontWeight: "500" }}>Xe sẵn sàng ra ngoài</p>
                </div>
                <div className="col-md-1">
                  <hr />
                </div>
                <div className="col-md-2">
                  <span>Bước 4</span>
                  <br />
                  <p style={{ fontWeight: "500" }}>Xe đã ra ngoài</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div> */}

      {/* Side-by-Side Monitoring Dashboard */}
      <div className="row g-4 mt-1">
        {/* LEFT COLUMN (col-lg-7): LIVE CAMERAS & CONTROLS */}
        <div className="col-lg-7 col-md-12">
          {/* 1. Camera Feeds & AI Detection */}
          <div className="card border-0 shadow-sm rounded-4 mb-4">
            <div className="card-header bg-white border-0 pt-3 px-4 d-flex justify-content-between align-items-center flex-wrap gap-2">
              <h5 className="fw-bold mb-0 text-primary d-flex align-items-center gap-2">
                <i className="bi bi-cpu-fill text-primary fs-4"></i>
                Nhận diện Camera AI & Chụp Ảnh
              </h5>

              {/* NÚT SWITCH PHÂN LUỒNG CỔNG Ô TÔ / XE MÁY */}
              <div className="d-flex align-items-center gap-2 bg-light p-2 px-3 rounded-pill border shadow-sm">
                <i className={`bi ${isCarMode ? 'bi-car-front-fill text-primary' : 'bi-person-bounding-box text-success'} fs-5`}></i>
                <div className="form-check form-switch m-0 d-flex align-items-center gap-2">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    role="switch"
                    id="carModeSwitchToggle"
                    checked={isCarMode}
                    onChange={(e) => setIsCarMode(e.target.checked)}
                    style={{ width: "45px", height: "24px", cursor: "pointer" }}
                  />
                  <label
                    className={`form-check-label fw-bold small cursor-pointer m-0 ${isCarMode ? 'text-primary' : 'text-dark'}`}
                    htmlFor="carModeSwitchToggle"
                    style={{ userSelect: 'none', cursor: 'pointer' }}
                  >
                    {isCarMode ? 'CHẾ ĐỘ CỔNG Ô TÔ (Đã tắt cam mặt)' : 'CHẾ ĐỘ CỔNG XE MÁY (Bắt buộc quét mặt)'}
                  </label>
                </div>
              </div>
            </div>
            <div className="card-body p-3">
              {/* Camera Views Grid */}
              <div className="row g-3 mb-3">
                {/* CAM 1 (BÊN TRÁI): Plate - Biển số xe */}
                <div className={isCarMode ? "col-12" : "col-12 col-md-6"}>
                  <div className="bg-light p-2 rounded-3 border">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <small className="fw-bold text-secondary">CAMERA BIỂN SỐ XE</small>
                      <span className={`badge ${isCameraActive ? 'bg-danger animate-pulse' : 'bg-secondary'} rounded-circle p-1`}></span>
                    </div>
                    <div className="row g-2">
                      <div className="col-6 position-relative">
                        {!isCameraActive && (
                          <div
                            className="bg-dark rounded-3 w-100 d-flex flex-column align-items-center justify-content-center text-white-50 shadow-sm"
                            style={{ height: isCarMode ? "180px" : "140px" }}
                          >
                            <i className="bi bi-camera-video-off fs-4 mb-1 text-secondary"></i>
                            <span style={{ fontSize: "0.75rem" }}>Camera đang tắt</span>
                          </div>
                        )}
                        <video
                          ref={backCameraRefs[0]}
                          autoPlay
                          muted
                          playsInline
                          className="bg-dark rounded-3 w-100 shadow-sm"
                          style={{
                            height: isCarMode ? "180px" : "140px",
                            objectFit: "cover",
                            display: isCameraActive ? "block" : "none"
                          }}
                        />
                      </div>
                      <div className="col-6">
                        <img
                          ref={(el) => (backImages.current[0] = el)}
                          src={snapshotBack || defaultPlatePlaceholder}
                          alt="Plate"
                          className="rounded-3 w-100 border shadow-sm"
                          style={{ height: isCarMode ? "180px" : "140px", objectFit: "cover" }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* CAM 2 (BÊN PHẢI): Face - Chỉ hiện khi ở Chế độ Xe máy */}
                {!isCarMode && (
                  <div className="col-12 col-md-6">
                    <div className="bg-light p-2 rounded-3 border">
                      <div className="d-flex align-items-center justify-content-between mb-2">
                        <small className="fw-bold text-secondary">CAMERA KHUÔN MẶT</small>
                        <span className={`badge ${isCameraActive ? 'bg-success animate-pulse' : 'bg-secondary'} rounded-circle p-1`}></span>
                      </div>
                      <div className="row g-2">
                        <div className="col-6 position-relative">
                          {!isCameraActive && (
                            <div
                              className="bg-dark rounded-3 w-100 d-flex flex-column align-items-center justify-content-center text-white-50 shadow-sm"
                              style={{ height: "140px" }}
                            >
                              <i className="bi bi-camera-video-off fs-4 mb-1 text-secondary"></i>
                              <span style={{ fontSize: "0.75rem" }}>Camera đang tắt</span>
                            </div>
                          )}
                          <video
                            ref={frontCameraRefs[0]}
                            autoPlay
                            muted
                            playsInline
                            className="bg-dark rounded-3 w-100 shadow-sm"
                            style={{
                              height: "140px",
                              objectFit: "cover",
                              display: isCameraActive ? "block" : "none"
                            }}
                          />
                        </div>
                        <div className="col-6">
                          <img
                            ref={(el) => (frontImages.current[0] = el)}
                            src={snapshotFront || defaultFacePlaceholder}
                            alt="Face"
                            className="rounded-3 w-100 border shadow-sm"
                            style={{ height: "140px", objectFit: "cover" }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Camera Selectors & Capture Button */}
              <div className="p-3 bg-light rounded-3 d-flex flex-wrap align-items-center justify-content-between gap-2 border">
                <div className="d-flex align-items-center gap-2 flex-grow-1">
                  <small className="fw-semibold text-muted text-nowrap">Cam Biển số:</small>
                  <select
                    value={selectedDeviceId2}
                    onChange={(e) => setSelectedDeviceId2(e.target.value)}
                    className="form-select form-select-sm border-0 shadow-sm"
                  >
                    {devices.map((device, index) => (
                      <option key={`device2-${device.deviceId}`} value={device.deviceId}>
                        {device.label || `Camera ${index + 1}`}
                      </option>
                    ))}
                  </select>
                </div>

                {!isCarMode && (
                  <div className="d-flex align-items-center gap-2 flex-grow-1">
                    <small className="fw-semibold text-muted text-nowrap">Cam Khuôn mặt:</small>
                    <select
                      value={selectedDeviceId1}
                      onChange={(e) => setSelectedDeviceId1(e.target.value)}
                      className="form-select form-select-sm border-0 shadow-sm"
                    >
                      {devices.map((device, index) => (
                        <option key={`device1-${device.deviceId}`} value={device.deviceId}>
                          {device.label || `Camera ${index + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleToggleCamera}
                  className={`btn ${isCameraActive ? 'btn-danger' : 'btn-primary'} btn-sm fw-bold px-3 shadow-sm d-flex align-items-center gap-1.5`}
                  title={isCameraActive ? "Bấm để tắt camera" : "Bấm để bật camera"}
                >
                  <i className={`bi ${isCameraActive ? 'bi-camera-video-off-fill' : 'bi-camera-video-fill'}`}></i>
                  {isCameraActive ? "TẮT CAMERA" : "BẬT CAMERA"}
                </button>
              </div>
            </div>
          </div>



          {/* 3. Action Button: Chỉ hiển thị khi cần nhân viên can thiệp (Xe khách vãng lai VÀO cần thu tiền, hoặc xe RA có cảnh báo nghi vấn) */}
          {(() => {
            const isGuestPending = Boolean(userDetached?.isGuest || userDetached?.requireManualConfirm);
            const currentMode = cardData?.mode === "OUT" ? "OUT" : "IN";

            // Khách vãng lai VÀO: Bắt buộc nhân viên thu tiền mặt/QR rồi bấm duyệt
            if (isGuestPending && currentMode === "IN") {
              return (
                <div className="mb-4">
                  <button
                    type="button"
                    className="btn btn-success fw-bold w-100 py-3 shadow-lg d-flex align-items-center justify-content-center gap-2 text-uppercase border-3"
                    style={{
                      fontSize: "17px",
                      borderRadius: "12px",
                      boxShadow: "0 0 20px rgba(25, 135, 84, 0.7)"
                    }}
                    onClick={() => handleManualApprove("IN")}
                  >
                    <i className="bi bi-cash-coin fs-4"></i>
                    🟢 DUYỆT CHO XE VÀO (ĐÃ THU TIỀN MẶT / QR)
                  </button>
                </div>
              );
            }

            // Trường hợp xe RA có cảnh báo nghi vấn lệch biển số cần bảo vệ xác nhận cưỡng chế
            if (isPlateUnregistered && currentMode === "OUT") {
              return (
                <div className="mb-4">
                  <button
                    type="button"
                    className="btn btn-warning fw-bold w-100 py-3 shadow-lg d-flex align-items-center justify-content-center gap-2 text-uppercase text-dark"
                    style={{ fontSize: "17px", borderRadius: "12px" }}
                    onClick={() => handleManualApprove("OUT")}
                  >
                    <i className="bi bi-exclamation-triangle-fill fs-4 text-danger"></i>
                    XÁC NHẬN CHO XE RA (CƯỠNG CHẾ)
                  </button>
                </div>
              );
            }

            // Tất cả trường hợp còn lại (Khách thành viên tự động, Khách vãng lai RA tự động, hoặc Chờ quẹt thẻ):
            // Hoàn toàn không cần nút bấm, hệ thống chạy tự động 100%!
            return null;
          })()}

          {/* 4. RFID Reader Live Status Card */}
          <div className="card border-0 shadow-sm rounded-4">
            <div className="card-header bg-primary bg-opacity-10 border-0 pt-3 px-4 d-flex justify-content-between align-items-center">
              <span className="fw-bold text-primary d-flex align-items-center gap-2">
                <i className="bi bi-broadcast fs-5"></i> Trạng thái RFID Reader
              </span>
              <span className={`badge ${uid ? 'bg-success' : 'bg-warning text-dark'} px-3 py-2 rounded-pill`}>
                {uid ? '🟢 Đã nhận thẻ' : '🟡 Chờ quẹt thẻ...'}
              </span>
            </div>
            <div className="card-body p-3">
              <div className="row text-center align-items-center">
                <div className="col-6 border-end">
                  <small className="text-muted d-block text-uppercase fw-semibold mb-1">Mã Thẻ RFID (UID)</small>
                  <span className="fs-5 fw-bold text-dark font-monospace">{uid || "---"}</span>
                </div>
                <div className="col-6">
                  <small className="text-muted d-block text-uppercase fw-semibold mb-1">Chế độ làn RFID</small>
                  {mode ? (
                    <span
                      className={`badge ${mode === 'OUT' ? 'bg-danger text-white' : 'bg-success text-white'} px-3 py-2 rounded-pill fw-bold fs-6 shadow-sm d-inline-flex align-items-center gap-1.5`}
                      title="Chế độ tự động xác định từ đầu đọc thẻ RFID hoặc khi bấm nút"
                    >
                      <i className={`bi ${mode === 'OUT' ? 'bi-box-arrow-right' : 'bi-box-arrow-in-right'}`}></i>
                      {mode === 'OUT' ? 'LÀN XE RA (OUT)' : 'LÀN XE VÀO (IN)'}
                    </span>
                  ) : (
                    <span className="fs-5 fw-bold text-muted font-monospace">---</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (col-lg-5): VEHICLE, OWNER, CAPACITY & PAYMENT INFO */}
        <div className="col-lg-5 col-md-12">
          {/* 1. Vehicle & Owner Details Card */}
          <div className="card border-0 shadow-sm rounded-4 mb-4">
            <div className="card-header bg-white border-0 pt-3 px-4">
              <h5 className="fw-bold mb-0 text-primary d-flex align-items-center gap-2">
                <i className="bi bi-person-bounding-box text-primary fs-4"></i>
                Thông tin xe & chủ xe
              </h5>
            </div>
            <div className="card-body p-4">
              <div className="row g-3">
                {/* Biển số xe */}
                <div className="col-12">
                  <div className={`p-3 rounded-3 border text-center transition ${isEditingPlate ? "border-primary bg-white shadow-sm" : "bg-light"}`}>
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <small className="text-muted fw-bold text-uppercase">Biển số xe nhận diện</small>
                      {!isEditingPlate ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary rounded-pill px-2.5 py-0.5 fw-semibold d-inline-flex align-items-center gap-1"
                          style={{ fontSize: "0.78rem" }}
                          title="Bấm để nhập biển số xe bằng tay"
                          onClick={() => setIsEditingPlate(true)}
                        >
                          <i className="bi bi-pencil-fill"></i> Nhập thủ công
                        </button>
                      ) : (
                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-0.5 rounded-pill" style={{ fontSize: "0.75rem" }}>
                          Chế độ nhập tay
                        </span>
                      )}
                    </div>

                    {!isEditingPlate ? (
                      <div className="d-flex align-items-center justify-content-center py-1">
                        <span
                          className="text-center fw-bold fs-2 letter-spacing-1 text-primary cursor-pointer"
                          style={{ cursor: "pointer" }}
                          title="Bấm để nhập biển số xe bằng tay"
                          onClick={() => setIsEditingPlate(true)}
                        >
                          {editedPlate || "--- CHỜ QUẸT THẺ ---"}
                        </span>
                      </div>
                    ) : (
                      <div className="py-2">
                        <div className="input-group mb-2">
                          <input
                            autoFocus
                            className="form-control form-control-lg text-center fw-bold fs-3 text-primary border-primary shadow-sm"
                            type="text"
                            value={editedPlate}
                            placeholder="VD: 12B1-16888"
                            onChange={(e) => setEditedPlate(e.target.value.toUpperCase())}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleManualPlateSubmit("IN");
                              if (e.key === 'Escape') setIsEditingPlate(false);
                            }}
                            disabled={isSubmittingManual}
                          />
                        </div>
                        <div className="d-flex align-items-center justify-content-center gap-2 flex-wrap">
                          <button
                            type="button"
                            className="btn btn-success btn-sm px-3 py-2 fw-bold rounded-pill d-inline-flex align-items-center gap-1.5 shadow-sm"
                            onClick={() => handleManualPlateSubmit("IN")}
                            disabled={isSubmittingManual || !editedPlate.trim()}
                            title="So khớp biển số và xác nhận cho xe VÀO"
                          >
                            {isSubmittingManual && mode === "IN" ? (
                              <>
                                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                <span>Đang xử lý vào...</span>
                              </>
                            ) : (
                              <>
                                <i className="bi bi-box-arrow-in-right fs-6"></i>
                                <span>Xác nhận XE VÀO</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm px-3 py-2 fw-bold rounded-pill d-inline-flex align-items-center gap-1.5 shadow-sm"
                            onClick={() => handleManualPlateSubmit("OUT")}
                            disabled={isSubmittingManual || !editedPlate.trim()}
                            title="So khớp biển số, khuôn mặt và xác nhận cho xe RA"
                          >
                            {isSubmittingManual && mode === "OUT" ? (
                              <>
                                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                <span>Đang xử lý ra...</span>
                              </>
                            ) : (
                              <>
                                <i className="bi bi-box-arrow-right fs-6"></i>
                                <span>Xác nhận XE RA</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm px-3 py-2 rounded-pill"
                            onClick={() => {
                              setIsEditingPlate(false);
                              resetScanState();
                            }}
                            disabled={isSubmittingManual}
                          >
                            <i className="bi bi-x-lg"></i> Hủy
                          </button>
                        </div>
                        <small className="text-muted d-block mt-2" style={{ fontSize: "0.78rem" }}>
                          💡 Nhập biển số rồi chọn <b>[Xác nhận XE VÀO]</b> hoặc <b>[Xác nhận XE RA]</b>
                        </small>
                      </div>
                    )}
                  </div>
                </div>

                {/* Họ tên */}
                <div className="col-md-6">
                  <div className="p-2 bg-light rounded-3 border">
                    <small className="text-muted d-block small">HỌ VÀ TÊN</small>
                    <strong className="text-dark">
                      {userDetached ? (userDetached?.dataUser?.userInfo?.name || userDetached?.userInfo?.name || "Khách vãng lai") : "---"}
                    </strong>
                  </div>
                </div>

                {/* Loại xe */}
                <div className="col-md-6">
                  <div className="p-2 bg-light rounded-3 border">
                    <small className="text-muted d-block small">LOẠI XE</small>
                    <strong className="text-dark">
                      {userDetached?.vehicleInfo?.[0]?.vehicleDetails?.modelCode
                        ? `${userDetached.vehicleInfo[0].vehicleDetails.brand || ''} ${userDetached.vehicleInfo[0].vehicleDetails.modelCode}`
                        : (userDetached?.dataUser?.vehicleInfo?.[0]?.vehicle?.type || userDetached?.vehicleInfo?.[0]?.vehicle?.type || (userDetached ? "Xe máy" : "---"))}
                    </strong>
                  </div>
                </div>

                {/* Số điện thoại */}
                <div className="col-md-6">
                  <div className="p-2 bg-light rounded-3 border">
                    <small className="text-muted d-block small">SỐ ĐIỆN THOẠI</small>
                    <strong className="text-dark">
                      {userDetached?.dataUser?.userInfo?.phoneNumber || userDetached?.userInfo?.phoneNumber || "---"}
                    </strong>
                  </div>
                </div>

                {/* Email */}
                <div className="col-md-6">
                  <div className="p-2 bg-light rounded-3 border">
                    <small className="text-muted d-block small">EMAIL</small>
                    <strong className="text-dark text-truncate d-block">
                      {userDetached?.dataUser?.userInfo?.email || userDetached?.userInfo?.email || "---"}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Payment & Checkout Info Card */}
          <div className="card border-0 shadow-sm rounded-4 mb-4">
            <div className="card-header bg-white border-0 pt-3 px-4">
              <h5 className="fw-bold mb-0 text-success d-flex align-items-center gap-2">
                <i className="bi bi-credit-card-2-back-fill text-success fs-4"></i>
                Thông tin thanh toán & Lượt xe
              </h5>
            </div>
            <div className="card-body p-4">
              <div className="row g-3">
                <div className="col-6">
                  <small className="text-muted d-block small">THỜI GIAN VÀO</small>
                  <strong className="text-dark">
                    {userDetached?.dataUser?.timeIn ? new Date(userDetached.dataUser.timeIn).toLocaleTimeString('vi-VN') : "---"}
                  </strong>
                </div>
                <div className="col-6">
                  <small className="text-muted d-block small">THỜI GIAN RA</small>
                  <strong className="text-dark">
                    {userDetached?.dataUser?.timeOut ? new Date(userDetached.dataUser.timeOut).toLocaleTimeString('vi-VN') : "---"}
                  </strong>
                </div>
                <div className="col-6">
                  <small className="text-muted d-block small">LOẠI KHÁCH HÀNG</small>
                  <strong className="text-dark">
                    {(() => {
                      if (!userDetached) return "---";
                      const uInfo = userDetached?.dataUser?.userInfo || userDetached?.userInfo;
                      if (!uInfo?.userId && !uInfo?.userCode) return "Khách vãng lai";
                      const pkg = uInfo?.activePackage;
                      const isPkgActive = pkg && ['ACTIVE', 'APPROVED', 'CANCELLED', 'CANCELED'].includes(String(pkg.status || '').toUpperCase()) && new Date(pkg.expiresAt) >= new Date();
                      return isPkgActive ? `Thành viên (${pkg.packageName || "ĐÃ ĐĂNG KÝ GÓI"})` : "Thành viên đăng ký";
                    })()}
                  </strong>
                </div>
                <div className="col-6">
                  <small className="text-muted d-block small">PHƯƠNG THỨC</small>
                  <strong className="text-dark">
                    {(() => {
                      if (!userDetached) return "---";
                      const uInfo = userDetached?.dataUser?.userInfo || userDetached?.userInfo;
                      if (!uInfo?.userId && !uInfo?.userCode) return "Tiền mặt / QR";
                      const pkg = uInfo?.activePackage;
                      const isPkgActive = pkg && ['ACTIVE', 'APPROVED', 'CANCELLED', 'CANCELED'].includes(String(pkg.status || '').toUpperCase()) && new Date(pkg.expiresAt) >= new Date();
                      return isPkgActive ? (pkg.packageName || "Gói xe thành viên (Miễn phí)") : "Trừ ví điện tử";
                    })()}
                  </strong>
                </div>
                <div className="col-12 pt-2 border-top">
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-bold text-muted">TỔNG PHÍ ĐỖ XE:</span>
                    <span className={`fs-4 fw-bold ${userDetached?.dataUser?.userInfo?.activePackage && ['ACTIVE', 'APPROVED', 'CANCELLED', 'CANCELED'].includes(String(userDetached?.dataUser?.userInfo?.activePackage?.status || '').toUpperCase()) && new Date(userDetached?.dataUser?.userInfo?.activePackage?.expiresAt) >= new Date() ? 'text-success' : 'text-danger'}`}>
                      {(() => {
                        if (!userDetached) return "---";
                        const uInfo = userDetached?.dataUser?.userInfo || userDetached?.userInfo;
                        if (!uInfo?.userId && !uInfo?.userCode) return "4.000 VNĐ";
                        const pkg = uInfo?.activePackage;
                        const isPkgActive = pkg && ['ACTIVE', 'APPROVED', 'CANCELLED', 'CANCELED'].includes(String(pkg.status || '').toUpperCase()) && new Date(pkg.expiresAt) >= new Date();
                        return isPkgActive ? "0 VNĐ (Miễn phí gói)" : "4.000 VNĐ";
                      })()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Parking Lot Capacity Card */}
          <div className="card border-0 shadow-sm rounded-4">
            <div className="card-header bg-white border-0 pt-3 px-4">
              <h5 className="fw-bold mb-0 text-info d-flex align-items-center gap-2">
                <i className="bi bi-p-square-fill text-info fs-4"></i>
                Sức chứa bãi đỗ xe
              </h5>
            </div>
            <div className="card-body p-3">
              <div className="row text-center g-2">
                <div className="col-4">
                  <div className="p-2 bg-light rounded-3">
                    <small className="text-muted d-block">Tên bãi</small>
                    <strong className="text-dark">{stationaryData?.description || stationaryData?.name || (stationaryData?.parkingLotName ? `Bãi ${stationaryData.parkingLotName}` : "T")}</strong>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 bg-light rounded-3">
                    <small className="text-muted d-block">Chỗ trống</small>
                    <strong className="text-primary fs-5">{stationaryData?.availableSlots ?? stationaryData?.capacity ?? "---"}</strong>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 bg-light rounded-3">
                    <small className="text-muted d-block">Trạng thái</small>
                    <strong className={`badge ${stationaryData?.capacity == null ? 'bg-secondary' : ((stationaryData?.availableSlots ?? stationaryData?.capacity ?? 0) > 0 ? 'bg-success' : 'bg-danger')}`}>
                      {stationaryData?.capacity == null ? "---" : ((stationaryData?.availableSlots ?? stationaryData?.capacity ?? 0) <= 0 ? "Đầy chỗ" : "Còn chỗ")}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {faceWarningConfirm && (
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
          <div className="bg-white rounded-4 p-4 shadow-lg border border-warning border-3 w-100" style={{ maxWidth: '520px' }}>
            <h5 className="fw-bold text-warning-emphasis mb-2">
              ⚠️ Cảnh báo khuôn mặt người điều khiển - {faceWarningConfirm.plate}
            </h5>
            <div className="alert alert-warning small mb-3">
              <div className="fw-semibold mb-1">{faceWarningConfirm.message}</div>
              {faceWarningConfirm.userInfo?.name && (
                <div><strong>Chủ xe:</strong> {faceWarningConfirm.userInfo.name} ({faceWarningConfirm.userInfo.userCode})</div>
              )}
            </div>
            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-danger fw-semibold"
                disabled={isConfirmingFaceExit}
                onClick={async () => {
                  setIsConfirmingFaceExit(true);
                  try {
                    const res = await confirmScanExit({ confirmToken: faceWarningConfirm.confirmToken, approve: false });
                    toast.error(res?.EM || 'Đã chặn lượt xe ra.');
                    setScanStatusAlert({
                      type: 'danger',
                      title: '🔴 ĐÃ CHẶN XE RA',
                      message: res?.EM || 'Đã chặn lượt xe ra.',
                      plate: faceWarningConfirm.plate,
                    });
                    setTimeout(() => resetScanState(), 2500);
                  } finally {
                    setIsConfirmingFaceExit(false);
                    setFaceWarningConfirm(null);
                  }
                }}
              >
                ❌ Chặn không cho ra
              </button>
              <button
                type="button"
                className="btn btn-success fw-semibold"
                disabled={isConfirmingFaceExit}
                onClick={async () => {
                  setIsConfirmingFaceExit(true);
                  try {
                    const res = await confirmScanExit({ confirmToken: faceWarningConfirm.confirmToken, approve: true });
                    if (+res?.EC === 1) {
                      setUserDetached(res?.DT);
                      setCapacityChange(prev => !prev);
                      toast.success(`✅ Đã xác nhận cho xe ${faceWarningConfirm.plate} RA thành công!`);
                      announceVehicleStatus("Xe ra thành công.");
                      setScanStatusAlert({
                        type: 'success',
                        title: '🟢 XE RA THÀNH CÔNG',
                        message: `Đã xác nhận cho xe ${faceWarningConfirm.plate} ra khỏi bãi.`,
                        plate: faceWarningConfirm.plate,
                      });
                      setTimeout(() => resetScanState(), 2500);
                    } else {
                      toast.error(res?.EM || 'Xác nhận thất bại');
                    }
                  } finally {
                    setIsConfirmingFaceExit(false);
                    setFaceWarningConfirm(null);
                  }
                }}
              >
                {isConfirmingFaceExit ? 'Đang xử lý...' : '✅ Xác nhận cho xe ra'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chỗ đã xóa */}
    </div>
  );
};

export default Scan;
