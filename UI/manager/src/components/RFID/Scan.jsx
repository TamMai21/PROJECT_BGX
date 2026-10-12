import React, { useEffect, useRef, useState } from "react";
import defaultImage from "../../image/default_image.jpg";
import { Card, ListGroup } from "react-bootstrap";
import {
  handleCheckInfoWhenOut,
  handleSaveInfoWhenIn,
  recognizePlate,
} from "../../services/api";

import { useSelector } from "react-redux";
import "./Scan.css";
import "./ModernScan.css";

const Scan = () => {
  const frontCameraRefs = [useRef(null)];
  const backCameraRefs = [useRef(null)];
  const frontImages = useRef([]);
  const backImages = useRef([]);

  const [devices, setDevices] = useState([]);
  const [selectedDeviceId1, setSelectedDeviceId1] = useState("");
  const [selectedDeviceId2, setSelectedDeviceId2] = useState("");

  const [capturedImages, setCapturedImages] = useState([]);

  useEffect(() => {
    async function getDevices() {
      try {
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = allDevices.filter(
          (device) => device.kind === "videoinput"
        );
        setDevices(videoDevices);
        if (videoDevices.length > 0) {
          setSelectedDeviceId1(videoDevices[1].deviceId);
          setSelectedDeviceId2(videoDevices[1].deviceId);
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
        video: { deviceId: { exact: deviceId } },
      });
      refs.forEach((ref) => {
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
        const canvas = document.createElement("canvas");
        canvas.width = ref.current.videoWidth;
        canvas.height = ref.current.videoHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(ref.current, 0, 0, canvas.width, canvas.height);
        const imgData = canvas.toDataURL("image/png");

        const timestamp = new Date().toLocaleString();

        if (index < frontCameraRefs.length) {
          frontImages.current[index].src = imgData;
          captured.push({
            [`camFront${index + 1}`]: imgData,
            timestamp,
          });
        } else {
          const backIndex = index - frontCameraRefs.length;
          backImages.current[backIndex].src = imgData;
          captured.push({
            [`camBack${backIndex + 1}`]: imgData,
            timestamp,
          });
        }
      }
    });

    console.log("Ảnh đã chụp:", captured);
    setCapturedImages(captured);
    setCardData(cardData);
  };

  //RFID
  const [uid, setUid] = useState("");
  const [mode, setMode] = useState("");
  const [logs, setLogs] = useState([]);

  const [cardData, setCardData] = useState({});
  const user = useSelector((state) => state.user);

  useEffect(() => {
    const scannerUrl = import.meta.env.VITE_SCANNER_WS_URL;
    if (!scannerUrl) {
      console.info("RFID scanner is disabled because VITE_SCANNER_WS_URL is not configured");
      return undefined;
    }

    const ws = new WebSocket(scannerUrl);

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setUid(data.uid);
      setMode(data.mode);
      setLogs((prevLogs) => [...prevLogs, data]);
      console.log("data from card received: ", data);

      // setCardData(data);
      handleCapture(data);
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
    console.log(
      "begin handleSaveData: ",
      cardData,
      ". imagecaptured: ",
      capturedImages
    );

    if (cardData?.mode === "IN" || cardData?.mode === "OUT") {
      let dataSend = { cardData, capturedImages };
      console.log("run handleSaveData");

      let response =
        cardData.mode === "IN"
          ? await handleSaveInfoWhenIn(dataSend)
          : await handleCheckInfoWhenOut(dataSend);

      console.log("res: ", response);
    } else {
      // alert("Thẻ không hợp lệ.");
      // console.log('thẻ không hợp lệ');
      // return;
      //TEST bằng cách bấm
      // Chuẩn bị dữ liệu gửi lên server
      if (capturedImages.length >= 2) {
        let formData = new FormData();
        // formData.append("cardData", JSON.stringify(cardData));
        formData.append("imageFront", capturedImages[0].camFront1);
        formData.append("imageBack", capturedImages[1].camBack1);
        console.log("formData before call api: ", formData);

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
  };

  const handleDeleteData = () => {
    setCardData({});
    setCapturedImages([]);
  };

  //ấn ESC clear data
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        handleDeleteData();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  //END RFID

  return (
    <div className="container-fluid my-4" style={{ backgroundColor: "#f8fafc", minHeight: "100vh" }}>
      <div className="row">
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
                      <h6 className="fw-bold text-primary mb-0">Nguyễn Văn A</h6>
                      <small className="text-muted d-flex align-items-center">
                        <i className="bi bi-person-badge me-1"></i>
                        Nhân viên
                      </small>
                    </div>
                    <div className="col-md-3">
                      <h6 className="fw-bold text-success mb-0">Khu vực A1</h6>
                      <small className="text-muted d-flex align-items-center">
                        <i className="bi bi-geo-alt me-1"></i>
                        Khu vực trực xe
                      </small>
                    </div>
                    <div className="col-md-3">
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
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tiến độ */}
      <div className="row mt-3">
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
      </div>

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
                      <input
                        className="customInput"
                        type="text"
                        value="Nguyễn Văn A"
                        disabled
                      />
                      <label className="inputLabel">HỌ TÊN</label>
                      <div className="inputUnderline"></div>
                    </div>
                  </div>
                  <div className="form-group">
                    <div className="inputContainer">
                      <input
                        className="customInput"
                        type="email"
                        value="vana@example.com"
                        disabled
                      />
                      <label className="inputLabel">MAIL</label>
                      <div className="inputUnderline"></div>
                    </div>
                  </div>
                  <div className="form-group">
                    <div className="inputContainer">
                      <input
                        className="customInput"
                        type="text"
                        value="123 Lê Lợi, Q1, TP.HCM"
                        disabled
                      />
                      <label className="inputLabel">ĐỊA CHỈ</label>
                      <div className="inputUnderline"></div>
                    </div>
                  </div>
                  <div className="form-group">
                    <div className="inputContainer">
                      <input
                        className="customInput"
                        type="text"
                        value="0909123456"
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
                      <input
                        className="customInput"
                        type="text"
                        value="01/01/1990"
                        disabled
                      />
                      <label className="inputLabel">NGÀY SINH</label>
                      <div className="inputUnderline"></div>
                    </div>
                  </div>
                  <div className="form-group">
                    <div className="inputContainer">
                      <input
                        className="customInput"
                        type="text"
                        value="Toyota Camry"
                        disabled
                      />
                      <label className="inputLabel">LOẠI XE</label>
                      <div className="inputUnderline"></div>
                    </div>
                  </div>
                  <div className="form-group">
                    <div className="inputContainer">
                      <input
                        className="customInput"
                        type="text"
                        value="59A-12345"
                        disabled
                        style={{ textAlign: "center" }}
                      />
                      <label className="inputLabel">BIỂN SỐ XE</label>
                      <button
                        type="button"
                        className="btn btn-primary btn-toggle-fetch"
                        title="Chỉnh sửa"
                        style={{ position: "absolute", right: "0", top: "0" }}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="18"
                          height="18"
                          fill="currentColor"
                          class="bi bi-pencil-square"
                          viewBox="0 0 16 16"
                        >
                          <path d="M15.502 1.94a.5.5 0 0 1 0 .706L14.459 3.69l-2-2L13.502.646a.5.5 0 0 1 .707 0l1.293 1.293zm-1.75 2.456-2-2L4.939 9.21a.5.5 0 0 0-.121.196l-.805 2.414a.25.25 0 0 0 .316.316l2.414-.805a.5.5 0 0 0 .196-.12l6.813-6.814z" />
                          <path
                            fill-rule="evenodd"
                            d="M1 13.5A1.5 1.5 0 0 0 2.5 15h11a1.5 1.5 0 0 0 1.5-1.5v-6a.5.5 0 0 0-1 0v6a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5v-11a.5.5 0 0 1 .5-.5H9a.5.5 0 0 0 0-1H2.5A1.5 1.5 0 0 0 1 2.5z"
                          />
                        </svg>
                      </button>
                      <div className="inputUnderline"></div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="row mt-3">
                <div className="form-group">
                  <div className="card p-3">
                    <div className=" flex flex-col">
                      <div className="bg-blue-300 w-full h-10">
                      </div>

                      {/* Giao diện nhận diện từ 2 camera */}
                      <div className="p-4 bg-gray">
                        <h5 className="text-xl font-semibold mb-4 flex items-center">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="25"
                            height="25"
                            fill="blue"
                            className="bi bi-window mr-2"
                            viewBox="0 0 16 16"
                          >
                            <path d="M2.5 4a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1m2-.5a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0m1 .5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1" />
                            <path d="M2 1a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V3a2 2 0 0 0-2-2zm13 2v2H1V3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1M2 14a1 1 0 0 1-1-1V6h14v7a1 1 0 0 1-1 1z" />
                          </svg>
                          Nhận diện
                        </h5>

                        <div className="grid grid-cols-2 gap-8">
                          {/* CAM 1: Nhận diện biển số */}
                          <div>
                            <div className="row">
                              <div className="col-md-6">
                                <p className="text-black font-medium mb-2">
                                  CAMERA TRƯỚC (Nhận diện biển số)
                                </p>
                                <video
                                  ref={frontCameraRefs[0]}
                                  autoPlay
                                  muted
                                  playsInline
                                  className="bg-gray-300"
                                  style={{
                                    width: "100%",
                                    height: "240px",
                                    objectFit: "cover",
                                  }}
                                />
                              </div>
                              <div className="col-md-6">
                                <p className="text-black font-medium mt-3">
                                  Biển số đã phát hiện:
                                </p>
                                <img
                                  ref={(el) => (frontImages.current[0] = el)}
                                  src={defaultImage}
                                  alt="Plate"
                                  style={{
                                    width: "100%",
                                    height: "240px",
                                    objectFit: "cover",
                                  }}
                                />
                              </div>
                            </div>
                          </div>

                          {/* CAM 2: Nhận diện khuôn mặt */}
                          <div>
                            <div className="row">
                              <div className="col-md-6">
                                <p className="text-black font-medium mb-2">
                                  CAMERA SAU (Nhận diện khuôn mặt)
                                </p>
                                <video
                                  ref={backCameraRefs[0]}
                                  autoPlay
                                  muted
                                  playsInline
                                  className="bg-gray-300"
                                  style={{
                                    width: "100%",
                                    height: "240px",
                                    objectFit: "cover",
                                  }}
                                />
                              </div>
                              <div className="col-md-6">
                                {" "}
                                <p className="text-black font-medium mt-3">
                                  Khuôn mặt đã phát hiện:
                                </p>
                                <img
                                  ref={(el) => (backImages.current[0] = el)}
                                  src={defaultImage}
                                  alt="Face"
                                  style={{
                                    width: "100%",
                                    height: "240px",
                                    objectFit: "cover",
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Chọn thiết bị và nút chụp */}
                      <div className="h-16 bg-gray-200 w-full flex justify-around items-center px-4">
                        <div className="flex items-center space-x-2 w-50">
                          <label
                            className="font-medium text-black"
                            style={{ marginRight: "15%", width: "20%" }}
                          >
                            Camera trước:
                          </label>
                          <select
                            value={selectedDeviceId1}
                            onChange={(e) =>
                              setSelectedDeviceId1(e.target.value)
                            }
                            className="p-2 border border-gray-300 rounded"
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

                        <div className="flex items-center space-x-2 w-50">
                          <label
                            className="font-medium text-black"
                            style={{ marginRight: "15%", width: "20%" }}
                          >
                            Camera sau:
                          </label>
                          <select
                            value={selectedDeviceId2}
                            onChange={(e) =>
                              setSelectedDeviceId2(e.target.value)
                            }
                            className="p-2 border border-gray-300 rounded"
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
                          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
                        >
                          CHỤP
                        </button>
                      </div>

                      {/* RFID Section */}
                      <Card>
                        <Card.Header>RFID Reader</Card.Header>
                        <Card.Body>
                          <Card.Text>
                            <strong>Current UID:</strong> {uid || "No UID Read"}
                          </Card.Text>
                          <Card.Text>
                            <strong>Mode:</strong> {mode || "Unknown"}
                          </Card.Text>
                        </Card.Body>
                        <ListGroup variant="flush">
                          <ListGroup.Item>
                            <strong>Logs:</strong>
                          </ListGroup.Item>
                          {logs.map((log, index) => (
                            <ListGroup.Item key={index}>
                              UID: {log.uid}, Mode: {log.mode}
                            </ListGroup.Item>
                          ))}
                        </ListGroup>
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
                      <strong>Bãi A1</strong>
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
                      <strong>200</strong>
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
                      <strong>Hoạt động</strong>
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
                    value="05/07/2025, 09:30:00"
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
                    value="05/07/2025, 10:45:00"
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
                    value="Khách vãng lai"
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
                    value="Tiền mặt"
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
                    value="45.000"
                    disabled
                  />
                  <label className="inputLabel">TỔNG THANH TOÁN</label>
                  <div className="inputUnderline"></div>
                </div>
              </div>
              <div className="form-group mt-1 btn-block">
                <div className="d-grid">
                  <button
                    type="button"
                    className="btn text-primary"
                    style={{ border: "1px solid gainsboro" }}
                  >
                    <strong>Xác nhận thanh toán</strong>
                  </button>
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
