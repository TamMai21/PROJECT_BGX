import React, { useEffect, useRef, useState, useMemo } from "react";
import defaultImage from "../image/default_image.jpg";
import { Card, ListGroup } from "react-bootstrap";
import {
  handleCheckInfoWhenOut,
  handleSaveInfoWhenIn,
  recognizePlate,
} from "../services/api";

import { useSelector } from "react-redux";
import "./Scan.css";
import "./ModernScan.css";
import { base64ToBlob } from '../util/convertImgFile';
import { toast } from "react-toastify";
import { haandleGetParkingLotInfo, handleSaveInOutHistory } from "../services/employeeServices";

const Scan = () => {
  const frontCameraRefs = [useRef(null)];
  const backCameraRefs = [useRef(null)];
  const frontImages = useRef([]);
  const backImages = useRef([]);
  const stationaryId = useSelector(state => state.user.stationaryId)

  const [devices, setDevices] = useState([]);
  const [selectedDeviceId1, setSelectedDeviceId1] = useState('');
  const [selectedDeviceId2, setSelectedDeviceId2] = useState('');

  const [capturedImages, setCapturedImages] = useState([]);
  const [stationaryData, setStationaryData] = useState({});
  const [capacityChange, setCapacityChange] = useState(false);

  useEffect(() => {
    const fetchParkingLotData = async () => {
      try {
        let res = await haandleGetParkingLotInfo(stationaryId);
        console.log('Fetched parking lot data: ', res);
        setStationaryData(res.DT); // vì backend trả về {EM, EC, DT}
        // setCapacityChange(!capacityChange);

      } catch (error) {
        console.error('Error fetching parking lot data:', error);
      }
    }
    fetchParkingLotData();
  }, [capacityChange]);




  useEffect(() => {
    async function getDevices() {
      try {
        // Xin quyền truy cập camera trước
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true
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
  }, []);
  const setupStream = async (deviceId, refs) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: deviceId } }
      });
      refs.forEach(ref => {
        if (ref.current) ref.current.srcObject = stream;
      });
    } catch (err) {
      console.error("Lỗi khi truy cập camera:", err);
    }
  };

  useEffect(() => {
    if (selectedDeviceId1) setupStream(selectedDeviceId1, frontCameraRefs);
  }, [selectedDeviceId1]);

  useEffect(() => {
    if (selectedDeviceId2) setupStream(selectedDeviceId2, backCameraRefs);
  }, [selectedDeviceId2]);

  const handleCapture = (cardData) => {
    const captured = [];
    // console.log('data card in handlecaptures: ', cardData);

    [...frontCameraRefs, ...backCameraRefs].forEach((ref, index) => {
      if (ref.current) {
        const canvas = document.createElement('canvas');
        canvas.width = ref.current.videoWidth;
        canvas.height = ref.current.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(ref.current, 0, 0, canvas.width, canvas.height);
        const imgData = canvas.toDataURL('image/png');

        const timestamp = new Date().toLocaleString();

        if (index < frontCameraRefs.length) {
          frontImages.current[index].src = imgData;
          captured.push({
            [`camFront${index + 1}`]: imgData,
            timestamp
          });
        } else {
          const backIndex = index - frontCameraRefs.length;
          backImages.current[backIndex].src = imgData;
          captured.push({
            [`camBack${backIndex + 1}`]: imgData,
            timestamp
          });
        }
      }
    });

    console.log("Ảnh đã chụp:", captured);
    setCapturedImages(captured)
    setCardData(cardData)
  };

  //RFID
  const [uid, setUid] = useState("");
  const [mode, setMode] = useState("");
  const [logs, setLogs] = useState([]);

  const [cardData, setCardData] = useState({});

  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8384");

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setUid(data.uid);
      setMode(data.mode);
      setLogs((prevLogs) => [...prevLogs, data]);
      console.log('data from card received: ', data);

      // setCardData(data);
      handleCapture(data)
      // handleSaveData()
    };

    ws.onclose = () => console.log("WebSocket disconnected");
    ws.onerror = (error) => console.log("WebSocket error:", error);

    return () => ws.close();
  }, []);

  // thay đổi thẻ và ảnh dc chụp thì gửi đi
  useEffect(() => {

    // console.log('useEFFECT2: ', cardData, capturedImages);
    if (cardData && capturedImages.length > 0) {
      // console.log('useEFFECT2: ', cardData, capturedImages);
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
        setScanStatusAlert({
          type: 'success',
          title: '🟢 XE VÀO THÀNH CÔNG',
          message: `Cho phép xe vào bãi. Biển số xe: ${pStr}`,
          plate: pStr
        });
        toast.success(`Xe vào thành công! Biển số: ${pStr}`);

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

      } else {
        setScanStatusAlert({
          type: 'danger',
          title: '🔴 QUÉT THẤT BẠI',
          message: response?.EM || 'Không nhận diện được biển số / dữ liệu không hợp lệ!',
          plate: null
        });
        toast.error(`${response?.EM || 'Quét thất bại'}`);
      }
      await new Promise(resolve => setTimeout(resolve, 3000));
      setUserDetached(undefined);
      setCapturedImages([])
      setCardData({})
      // frontImages.current = [];
      // backImages.current = [];
      frontImages.current.forEach((img) => {
        if (img) img.src = defaultImage; // hoặc img.src = "" nếu muốn mất hình
      });

      backImages.current.forEach((img) => {
        if (img) img.src = defaultImage; // reset về mặc định
      });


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
    setCardData({})
    setCapturedImages([])
  }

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
  const [userDetached, setUserDetached] = useState();
  const [isEditingPlate, setIsEditingPlate] = useState(false);
  const [editedPlate, setEditedPlate] = useState("");

  // Sync editedPlate when userDetached changes
  useEffect(() => {
    const plateFromDetached = userDetached?.dataUser?.vehicleInfo?.[0]?.plate || userDetached?.results?.[0]?.plate || "";
    setEditedPlate(plateFromDetached);
  }, [userDetached]);

  // Check if plate matches registered user's vehicles list
  const isPlateUnregistered = useMemo(() => {
    if (!userDetached || !editedPlate) return false;
    const userVehicles = userDetached?.dataUser?.userInfo?.vehicles || userDetached?.dataUser?.userInfo?.UserVehicles || [];
    if (!userVehicles || userVehicles.length === 0) return false;
    const match = userVehicles.some(v => (v.license_plate || v.plate || "").toUpperCase() === editedPlate.trim().toUpperCase());
    return !match;
  }, [userDetached, editedPlate]);

  // Manual Approve Entry/Exit Handler
  const handleManualApprove = async (actionMode) => {
    if (!editedPlate) {
      toast.error("Vui lòng nhập/kiểm tra biển số xe!");
      return;
    }
    try {
      const payload = {
        userData: {
          userInfo: userDetached?.dataUser?.userInfo || { userCode: uid },
          vehicleInfo: [{ plate: editedPlate, vehicle: { type: "Xe máy" } }],
          timeIn: actionMode === "IN" ? new Date().toISOString() : (userDetached?.dataUser?.timeIn || new Date().toISOString()),
          timeOut: actionMode === "OUT" ? new Date().toISOString() : null,
          type: actionMode,
          stationId: stationaryId || "T"
        }
      };
      let res = await handleSaveInOutHistory(payload);
      if (res && res.EC === 1) {
        setCapacityChange(!capacityChange);
        toast.success(actionMode === "IN" ? "✅ Cho xe VÀO thành công!" : "✅ Cho xe RA thành công!");
      } else {
        toast.error(res?.EM || "Lỗi khi xử lý cho xe vào/ra!");
      }
    } catch (err) {
      console.error("Lỗi khi duyệt xe thủ công:", err);
      toast.error("Không thể xử lý cho xe vào/ra!");
    }
  };

  const [scanStatusAlert, setScanStatusAlert] = useState(null);

  return (
    <div className="main-content" style={{ minHeight: "100vh", backgroundColor: "#f8f9fa", padding: "20px" }}>
      {/* Banner thông báo trạng thái Xe Vào / Xe Ra */}
      {scanStatusAlert && (
        <div className={`alert alert-${scanStatusAlert.type} shadow-lg border-3 d-flex align-items-center justify-content-between p-4 mb-4 rounded-4`}>
          <div className="d-flex align-items-center gap-3">
            <div className="fs-1 fw-bold">
              {scanStatusAlert.type === 'success' ? '🟢' : '🔴'}
            </div>
            <div>
              <h3 className="fw-bold mb-1">{scanStatusAlert.title}</h3>
              <p className="mb-0 fs-5 fw-semibold">{scanStatusAlert.message}</p>
            </div>
          </div>
          <button type="button" className="btn-close fs-5" onClick={() => setScanStatusAlert(null)}></button>
        </div>
      )}

      {/* Employee Info Card */}
      <div className="row mb-4">
        {/* Header Card */}
        <div className="col-12 mb-4">
          <div className="card border-0 shadow-sm" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
            <div className="card-body text-white">
              <div className="d-flex align-items-center">
                <div className="bg-white bg-opacity-20 rounded-circle p-3 me-3">
                  <i className="bi bi-camera-video fs-3"></i>
                </div>
                <div>
                  <h3 className="mb-1 fw-bold">Hệ thống quản lý xe ra vào</h3>
                  <p className="mb-0 opacity-90">Giám sát và quản lý phương tiện thông minh</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Employee Info Card */}
      <div className="row mb-4">
        <div className="col-12">
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <div className="row align-items-center">
                <div className="col-auto">
                  <div className="position-relative">
                    <img
                      src="https://www.hdcarwallpapers.com/walls/porsche_911_r_geneva_auto_2016-wide.jpg"
                      alt="Hình ảnh xe"
                      className="rounded-circle"
                      width="80"
                      height="80"
                      style={{ objectFit: "cover", border: "3px solid #e3f2fd" }}
                    />
                    <div className="position-absolute bottom-0 end-0 bg-success rounded-circle"
                      style={{ width: "20px", height: "20px", border: "2px solid white" }}></div>
                  </div>
                </div>
                <div className="col">
                  <div className="row">
                    <div className="col-md-3">
                      <h6 className="fw-bold text-primary mb-0">XYZ</h6>
                      <small className="text-muted d-flex align-items-center">
                        <i className="bi bi-person-badge me-1"></i>
                        Nhân viên
                      </small>
                    </div>
                    <div className="col-md-3">
                      <h6 className="fw-bold text-success mb-0">Khu vực </h6>
                      <small className="text-muted d-flex align-items-center">
                        <i className="bi bi-geo-alt me-1"></i>
                        Khu vực trực xe
                      </small>
                    </div>
                    {/* <div className="col-md-3">
                      <h6 className="fw-bold text-info mb-0">05/07/2025, 09:30:00</h6>
                      <small className="text-muted d-flex align-items-center">
                        <i className="bi bi-clock me-1"></i>
                        Thời gian vào
                      </small>
                    </div>
                    <div className="col-md-3">
                      <h6 className="fw-bold text-warning mb-0">05/07/2025, 10:45:00</h6>
                      <small className="text-muted d-flex align-items-center">
                        <i className="bi bi-clock-history me-1"></i>
                        Thời gian ra
                      </small>
                    </div> */}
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

      {/*//Màn hình quản lý cho phép xe ra vào*/}
      <div className="row mt-3">
        {/* Thông tin xe và chủ xe */}
        <div className="col-md-8">
          <div className="card p-3" style={{ border: "none" }}>
            <div className="card-body">
              <div className="row">
                <h5>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="25"
                    height="25"
                    fill="currentColor"
                    className="bi bi-person-square"
                    viewBox="0 0 16 16"
                    style={{ color: "blue" }}
                  >
                    <path d="M11 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0" />
                    <path d="M2 0a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2zm12 1a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1v-1c0-1-1-4-6-4s-6 3-6 4v1a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1z" />
                  </svg>
                  <span style={{ marginLeft: "10px" }}>
                    Thông tin xe và chủ xe
                  </span>
                </h5>
                <div className="col-md-6">
                  <div className="form-group">
                    <div className="inputContainer">
                      {/* 7. Tên */}
                      <input
                        className="customInput"
                        type="text"
                        value={userDetached?.dataUser?.userInfo?.name || ""}
                        disabled
                      />
                      <label className="inputLabel">HỌ TÊN</label>
                      <div className="inputUnderline"></div>
                    </div>
                  </div>
                  <div className="form-group">
                    <div className="inputContainer">
                      {/* 6. Email */}
                      <input
                        className="customInput"
                        type="email"
                        value={userDetached?.dataUser?.userInfo?.email || ""}
                        disabled
                      />
                      <label className="inputLabel">MAIL</label>
                      <div className="inputUnderline"></div>
                    </div>
                  </div>
                  <div className="form-group">
                    <div className="inputContainer">
                      {/* 5. Địa chỉ */}
                      <input
                        className="customInput"
                        type="text"
                        value={userDetached?.dataUser?.userInfo?.address || ""}
                        disabled
                      />
                      <label className="inputLabel">ĐỊA CHỈ</label>
                      <div className="inputUnderline"></div>
                    </div>
                  </div>
                  <div className="form-group">
                    <div className="inputContainer">
                      {/* 4. Số điện thoại */}
                      <input
                        className="customInput"
                        type="text"
                        value={userDetached?.dataUser?.userInfo?.phoneNumber || ""}
                        disabled
                      />
                      <label className="inputLabel">SỐ ĐIỆN THOẠI</label>
                      <div className="inputUnderline"></div>
                    </div>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="form-group">
                    <div className="inputContainer">
                      {/* 3. Ngày sinh */}
                      <input
                        className="customInput"
                        type="text"
                        value={
                          userDetached?.dataUser?.userInfo?.dateOfBirth
                            ? new Date(userDetached.dataUser.userInfo.dateOfBirth).toLocaleDateString('vi-VN')
                            : ""
                        }
                        disabled
                      />
                      <label className="inputLabel">NGÀY SINH</label>
                      <div className="inputUnderline"></div>
                    </div>
                  </div>
                  <div className="form-group">
                    <div className="inputContainer">
                      {/* 2. Loại xe */}
                      <input
                        className="customInput"
                        type="text"
                        value={
                          userDetached
                            ? (userDetached?.dataUser?.vehicleInfo?.[0]?.vehicle?.type ||
                              userDetached?.results?.[0]?.vehicle?.type || "")
                            : ""
                        }
                        disabled
                      />
                      <label className="inputLabel">LOẠI XE</label>
                      <div className="inputUnderline"></div>
                    </div>
                  </div>
                  <div className="form-group">
                    <div className="inputContainer">
                      {/* 1. Biển số xe */}
                      <input
                        className="customInput"
                        type="text"
                        value={editedPlate}
                        onChange={(e) => setEditedPlate(e.target.value.toUpperCase())}
                        disabled={!isEditingPlate}
                        style={{ textAlign: "center", fontWeight: "bold", fontSize: "1.1rem", color: isEditingPlate ? "#0d6efd" : "#000" }}
                      />
                      <label className="inputLabel">BIỂN SỐ XE</label>
                      <button
                        type="button"
                        className={`btn ${isEditingPlate ? "btn-success" : "btn-primary"} btn-toggle-fetch`}
                        title={isEditingPlate ? "Khóa/Lưu biển số" : "Chỉnh sửa biển số"}
                        onClick={() => setIsEditingPlate(!isEditingPlate)}
                        style={{ position: "absolute", right: "0", top: "0" }}
                      >
                        {isEditingPlate ? (
                          <i className="bi bi-check-lg text-white"></i>
                        ) : (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="18"
                            height="18"
                            fill="currentColor"
                            className="bi bi-pencil-square"
                            viewBox="0 0 16 16"
                          >
                            <path d="M15.502 1.94a.5.5 0 0 1 0 .706L14.459 3.69l-2-2L13.502.646a.5.5 0 0 1 .707 0l1.293 1.293zm-1.75 2.456-2-2L4.939 9.21a.5.5 0 0 0-.121.196l-.805 2.414a.25.25 0 0 0 .316.316l2.414-.805a.5.5 0 0 0 .196-.12l6.813-6.814z" />
                            <path
                              fillRule="evenodd"
                              d="M1 13.5A1.5 1.5 0 0 0 2.5 15h11a1.5 1.5 0 0 0 1.5-1.5v-6a.5.5 0 0 0-1 0v6a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5v-11a.5.5 0 0 1 .5-.5H9a.5.5 0 0 0 0-1H2.5A1.5 1.5 0 0 0 1 2.5z"
                            />
                          </svg>
                        )}
                      </button>
                      <div className="inputUnderline"></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Warning alert if plate is unregistered */}
              {isPlateUnregistered && (
                <div className="alert alert-warning d-flex align-items-center mt-3 shadow-sm border-warning" role="alert">
                  <i className="bi bi-exclamation-triangle-fill fs-4 me-3 text-warning"></i>
                  <div>
                    <strong>Cảnh báo:</strong> Biển số <strong>{editedPlate}</strong> không nằm trong danh sách đăng ký của người dùng!
                    <div className="small text-muted mt-1">Vui lòng bấm nút bút chì ✏️ để sửa lại biển số nếu AI quét sai, hoặc sử dụng các nút cho xe vào/ra thủ công bên dưới.</div>
                  </div>
                </div>
              )}

              {/* Manual Approve Action Buttons */}
              <div className="d-flex gap-3 mt-3">
                <button
                  type="button"
                  className="btn btn-success fw-bold flex-grow-1 py-2 shadow-sm d-flex align-items-center justify-content-center gap-2"
                  onClick={() => handleManualApprove("IN")}
                >
                  <i className="bi bi-box-arrow-in-right fs-5"></i> CHO XE VÀO
                </button>
                <button
                  type="button"
                  className="btn btn-danger fw-bold flex-grow-1 py-2 shadow-sm d-flex align-items-center justify-content-center gap-2"
                  onClick={() => handleManualApprove("OUT")}
                >
                  <i className="bi bi-box-arrow-right fs-5"></i> CHO XE RA
                </button>
              </div>

              <div className="row mt-3">
                <div className="form-group">
                  <div className="card p-3 shadow-sm border-0">
                    <div className="d-flex flex-column gap-3">
                      {/* Giao diện nhận diện từ 2 camera */}
                      <div className="p-3 bg-light rounded">
                        <h5 className="fw-bold mb-3 d-flex align-items-center text-primary">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="22"
                            height="22"
                            fill="currentColor"
                            className="bi bi-window me-2"
                            viewBox="0 0 16 16"
                          >
                            <path d="M2.5 4a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1m2-.5a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0m1 .5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1" />
                            <path d="M2 1a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V3a2 2 0 0 0-2-2zm13 2v2H1V3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1M2 14a1 1 0 0 1-1-1V6h14v7a1 1 0 0 1-1 1z" />
                          </svg>
                          Nhận diện phương tiện
                        </h5>

                        <div className="row g-3">
                          {/* CAM 1: Nhận diện khuôn mặt */}
                          {/* CAM 1: Nhận diện khuôn mặt */}
                          <div className="col-12 col-xl-6">
                            <div className="border rounded p-2 bg-white h-100">
                              <h6 className="fw-bold text-dark mb-2">
                                CAMERA TRƯỚC (Khuôn mặt)
                              </h6>
                              <div className="row g-2">
                                <div className="col-6">
                                  <video
                                    ref={frontCameraRefs[0]}
                                    autoPlay
                                    muted
                                    playsInline
                                    className="bg-dark rounded w-100"
                                    style={{
                                      height: "180px",
                                      objectFit: "cover",
                                    }}
                                  />
                                </div>
                                <div className="col-6">
                                  <img
                                    ref={(el) => (frontImages.current[0] = el)}
                                    src={defaultImage}
                                    alt="Face"
                                    className="rounded w-100 border"
                                    style={{
                                      height: "180px",
                                      objectFit: "cover",
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* CAM 2: Nhận diện biển số */}
                          <div className="col-12 col-xl-6">
                            <div className="border rounded p-2 bg-white h-100">
                              <h6 className="fw-bold text-dark mb-2">
                                CAMERA SAU (Biển số)
                              </h6>
                              <div className="row g-2">
                                <div className="col-6">
                                  <video
                                    ref={backCameraRefs[0]}
                                    autoPlay
                                    muted
                                    playsInline
                                    className="bg-dark rounded w-100"
                                    style={{
                                      height: "180px",
                                      objectFit: "cover",
                                    }}
                                  />
                                </div>
                                <div className="col-6">
                                  <img
                                    ref={(el) => (backImages.current[0] = el)}
                                    src={defaultImage}
                                    alt="Plate"
                                    className="rounded w-100 border"
                                    style={{
                                      height: "180px",
                                      objectFit: "cover",
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Chọn thiết bị và nút chụp */}
                      <div className="p-3 bg-light rounded d-flex flex-wrap align-items-center justify-content-between gap-3">
                        <div className="d-flex align-items-center gap-2 flex-grow-1" style={{ minWidth: "200px" }}>
                          <label className="fw-semibold text-dark mb-0 text-nowrap">
                            Cam trước:
                          </label>
                          <select
                            value={selectedDeviceId1}
                            onChange={(e) => setSelectedDeviceId1(e.target.value)}
                            className="form-select form-select-sm"
                          >
                            {devices.map((device, index) => (
                              <option
                                key={`device1-${device.deviceId}`}
                                value={device.deviceId}
                              >
                                {device.label || `Camera ${index + 1}`}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="d-flex align-items-center gap-2 flex-grow-1" style={{ minWidth: "200px" }}>
                          <label className="fw-semibold text-dark mb-0 text-nowrap">
                            Cam sau:
                          </label>
                          <select
                            value={selectedDeviceId2}
                            onChange={(e) => setSelectedDeviceId2(e.target.value)}
                            className="form-select form-select-sm"
                          >
                            {devices.map((device, index) => (
                              <option
                                key={`device2-${device.deviceId}`}
                                value={device.deviceId}
                              >
                                {device.label || `Camera ${index + 1}`}
                              </option>
                            ))}
                          </select>
                        </div>

                        <button
                          onClick={handleCapture}
                          className="btn btn-primary fw-bold px-4"
                        >
                          CHỤP
                        </button>
                      </div>

                      {/* RFID Reader Card */}
                      <Card className="border shadow-sm">
                        <Card.Header className="bg-primary text-white fw-bold d-flex justify-content-between align-items-center">
                          <span><i className="bi bi-broadcast me-2"></i>Trạng thái RFID Reader</span>
                          <span className={`badge ${uid ? 'bg-success' : 'bg-warning text-dark'}`}>
                            {uid ? 'Đã nhận thẻ' : 'Chờ quẹt thẻ...'}
                          </span>
                        </Card.Header>
                        <Card.Body>
                          <div className="row text-center">
                            <div className="col-6 border-end">
                              <small className="text-muted d-block">Mã Thẻ (UID)</small>
                              <span className="fs-5 fw-bold text-dark">{uid || "---"}</span>
                            </div>
                            <div className="col-6">
                              <small className="text-muted d-block">Chế độ (Mode)</small>
                              <span className={`fs-5 fw-bold ${mode === 'IN' ? 'text-success' : mode === 'OUT' ? 'text-danger' : 'text-secondary'}`}>
                                {mode || "---"}
                              </span>
                            </div>
                          </div>
                        </Card.Body>
                        {logs.length > 0 && (
                          <ListGroup variant="flush" style={{ maxHeight: "120px", overflowY: "auto" }}>
                            <ListGroup.Item className="bg-light fw-bold py-1">
                              Lịch sử quẹt thẻ vừa nhận:
                            </ListGroup.Item>
                            {logs.slice(-5).reverse().map((log, index) => (
                              <ListGroup.Item key={index} className="py-1 small">
                                <span className="badge bg-secondary me-2">{log.mode}</span>
                                UID: <strong className="text-primary">{log.uid}</strong>
                              </ListGroup.Item>
                            ))}
                          </ListGroup>
                        )}
                      </Card>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Thông tin chỗ đỗ */}
        <div className="col-md-4">
          <div className="card p-3" style={{ border: "none" }}>
            <div className="card-body">
              <h5>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="25"
                  height="25"
                  fill="currentColor"
                  className="bi bi-p-square-fill"
                  viewBox="0 0 16 16"
                  style={{ color: "blue" }}
                >
                  <path d="M8.27 8.074c.893 0 1.419-.545 1.419-1.488s-.526-1.482-1.42-1.482H6.778v2.97z" />
                  <path d="M2 0a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2zm3.5 4.002h2.962C10.045 4.002 11 5.104 11 6.586c0 1.494-.967 2.578-2.55 2.578H6.784V12H5.5z" />
                </svg>
                <span style={{ marginLeft: "10px" }}>Thông tin chỗ để xe</span>
              </h5>
              <div className="row mt-3">
                <div className="col-md-4">
                  <div
                    className="card p-2 "
                    style={{ backgroundColor: "#f6f9ff", border: "none" }}
                  >
                    <span style={{ color: "#d2d2dc" }}>Tên chỗ đỗ</span>
                    <label>
                      <strong>Bãi {stationaryData ? stationaryData.parkingLotName : "không rõ"}</strong>
                    </label>
                  </div>
                </div>
                <div className="col-md-4">
                  <div
                    className="card p-2"
                    style={{ backgroundColor: "#f6f9ff", border: "none" }}
                  >
                    <span style={{ color: "#d2d2dc" }}>Sức chứa</span>
                    <label>
                      <strong>{stationaryData ? stationaryData.capacity : "không rõ"}</strong>
                    </label>
                  </div>
                </div>
                <div className="col-md-4">
                  <div
                    className="card p-2"
                    style={{ backgroundColor: "#f6f9ff", border: "none" }}
                  >
                    <span style={{ color: "#d2d2dc" }}>Trạng thái</span>
                    <label>
                      <strong>{stationaryData ? (stationaryData.capacity < 50 ? "Đầy" : "Còn trống") : "Không rõ"}</strong>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Thông tin thanh toán */}
          <div className="card mt-3 p-3" style={{ border: "none" }}>
            <div className="card-body">
              <h5>
                <svg
                  width="25"
                  height="25"
                  fill="blue"
                  className="bi bi-credit-card-2-back-fill"
                  viewBox="0 0 16 16"
                >
                  <path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5H0zm11.5 1a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h2a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5zM0 11v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1z" />
                </svg>
                <span style={{ marginLeft: "10px" }}>Thông tin thanh toán</span>
              </h5>
              <div className="form-group">
                <div className="inputContainer">
                  <input
                    className="customInput"
                    type="text"
                    value={userDetached?.dataUser?.timeIn || ""}
                    disabled
                  />
                  <label className="inputLabel">THỜI GIAN VÀO</label>
                  <div className="inputUnderline"></div>
                </div>
              </div>
              <div className="form-group">
                <div className="inputContainer">
                  <input
                    className="customInput"
                    type="text"
                    value={userDetached?.dataUser?.timeOut || ""}
                    disabled
                  />
                  <label className="inputLabel">THỜI GIAN RA</label>
                  <div className="inputUnderline"></div>
                </div>
              </div>
              <div className="form-group">
                <div className="inputContainer">
                  <input
                    className="customInput"
                    type="text"
                    value={userDetached?.dataUser?.userInfo?.userId ? "Người dùng đã đăng ký" : "Khách vãng lai"}
                    disabled
                  />
                  <label className="inputLabel">LOẠI KHÁCH HÀNG</label>
                  <div className="inputUnderline"></div>
                </div>
              </div>
              <div className="form-group">
                <div className="inputContainer">
                  <input
                    className="customInput"
                    type="text"
                    value={userDetached?.dataUser?.userInfo?.userId ? "Trừ vào tài khoản" : "Thu tiền mặt"}
                    disabled
                  />
                  <label className="inputLabel">PHƯƠNG THỨC THANH TOÁN</label>
                  <div className="inputUnderline"></div>
                </div>
              </div>
              <div className="form-group">
                <div className="inputContainer">
                  <input
                    className="customInput"
                    type="text"
                    value="4.000"
                    disabled
                  />
                  <label className="inputLabel">TỔNG THANH TOÁN</label>
                  <div className="inputUnderline"></div>
                </div>
              </div>
              <div className="form-group mt-1 btn-block">
                <div className="d-grid">
                  {/* <button
                    type="button"
                    className="btn text-primary"
                    style={{ border: "1px solid gainsboro" }}
                  >
                    <strong>Xác nhận thanh toán</strong>
                  </button> */}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Chỗ đã xóa */}
    </div>
  );
};

export default Scan;
