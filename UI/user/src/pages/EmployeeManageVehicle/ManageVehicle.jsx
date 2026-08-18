import "./ManageVehicle.css";
import { UserContext } from "../../context/UserContext";
import React, { useState, useEffect, useContext } from "react";
import { Helmet } from "react-helmet-async";
import {
  getEmployee,
  getDataUser,
  updateTicketAndUserMongo,
  updateTicketAndUser,
  addTicketMongo,
  addTicket,
} from "../../services/employeeServices";

import { set } from "lodash";
import { toast } from "react-toastify";

import Footer from "../../components/Footer/Footer";
import { Col, Row } from "react-bootstrap";
import { useSelector } from "react-redux";

const QLXe = (props) => {
  // const { user } = useContext(UserContext);
  const user = useSelector((state) => state.user);

  const [newRecordHistoryInOut, setNewRecordHistoryInOut] = useState({});

  const [dataFinal, setDataFinal] = useState(null);
  //Dữ liệu biển số xe
  const [isFetching, setIsFetching] = useState(false);

  // Thông tin về nhân viên và bãi giữ xe được giao
  const [employeeData, setEmployeeData] = useState(null);

  // Xử lý cho phép chỉnh sửa thông tin biển số xe
  const [isEditingPlate, setIsEditingPlate] = useState(false);

  // Thông tin biển số
  const [plate, setPlate] = useState({ plate: "", image: "" });

  // useEffect(() => {
  //   console.log("check user in userInfo run effect: ", user);
  //   // setData(user.userData.userData ? user.userData.userData : user.userData)
  // }, [user]);

  const plateChange = async () => {
    try {
      const licensePlate = plate?.plate;

      // console.log("License Plate:", licensePlate);

      if (!licensePlate) {
        throw new Error("License plate value is undefined");
      }

      // const url = new URL("http://localhost:1014/api/employee/manager");
      // url.searchParams.append("licensePlate", licensePlate);

      // // console.log("Constructed URL:", url.toString());

      // let response = await fetch(url, {
      //   method: "GET",
      //   headers: {
      //     "Content-Type": "application/json",
      //   },
      // });

      // if (response.ok) {
      //   const contentType = response.headers.get("content-type");
      //   if (contentType && contentType.indexOf("application/json") !== -1) {
      //     let dateUser = await response.json();
      //     // console.log(dateUser);
      //     setDataFinal(dateUser);
      //     // console.log('Data final:', dataFinal);
      //   } else {
      //     console.error("Response is not JSON:", await response.text());
      //   }
      // } else {
      //   console.error(
      //     "Server responded with an error:",
      //     response.status,
      //     await response.text()
      //   );
      // }

      const response = await getDataUser(
        licensePlate,
        employeeData.DT.userWithParkingLot?.userId
      );
      // console.log("Response:", response);
      setDataFinal(response);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  // Thêm phần lấy thông tin nhân viên và bãi giữ được giao
  const handleGetInforEmployee = async () => {
    try {
      // const url1 = new URL(
      //   "http://localhost:1014/api/employee/getInforEmployee"
      // );
      // url1.searchParams.append("employeeId", user.userData.userData ? user.userData.userData.userCode : user.userData);

      // const response1 = await fetch(url1, {
      //   method: "GET",
      //   headers: {
      //     "Content-Type": "application/json",
      //   },
      // });

      // console.log("User data:", user.userData);
      // In ra userCode
      // console.log("User code:", user.userData.userData.userCode);
      const response1 = await getEmployee(user.userData.userData.userCode);

      // if (response1.ok) {
      //   const contentType = response1.headers.get("content-type");
      //   if (contentType && contentType.indexOf("application/json") !== -1) {
      //     let employeeDataFinal = await response1.json();
      //     setEmployeeData(employeeDataFinal);
      //   } else {
      //     console.error("Response1 is not JSON:", await response1.text());
      //   }
      // } else {
      //   console.error(
      //     "Server responded1 with an error:",
      //     response1.status,
      //     await response1.text()
      //   );
      // }
      // console.log("Response1 :", response1);
      setEmployeeData(response1);
    } catch (error) {
      console.error("Error fetching employee data 1:", error);
    }
  };
  // Thông tin nhân viên và bãi giữ xe được giao
  // console.log("Employee Data:", employeeData);

  useEffect(() => {
    handleGetInforEmployee();
    return () => {
      setEmployeeData(null);
    };
  }, [plate?.plate]);

  useEffect(() => {
    plateChange(plate?.plate);
    return () => {
      setDataFinal(null);
    };
  }, [plate?.plate]);
  // Check data
  // console.log("Data final:", dataFinal);
  // Check plate
  // console.log("Plate:", plate);

  useEffect(() => {
    if (!isFetching) return; // Only fetch if isFetching is true
    const fetchLatestPlate = async () => {
      try {
        const response = await fetch("http://localhost:5000/detected_plates");
        const data = await response.json();
        if (data.length > 0) {
          setPlate(data[data.length - 1]);
          // Tìm kiếm thông tin người dùng
          // plateChange({ target: { value: data[data.length - 1].plate } });
        }
      } catch (error) {
        console.error("Error fetching plates:", error);
      }
    };

    // fetchLatestPlate(); // Fetch once initially

    const intervalId = setInterval(fetchLatestPlate, 1000); // Fetch every 1 seconds

    // Cleanup interval on component unmount
    return () => clearInterval(intervalId);
  }, [isFetching]);

  // Xử lý thay đổi thông tin biển số xe
  const handleChangePlate = (e) => {
    setPlate({ plate: e.target.value, image: "" });
    // plateChange(plate?.plate);
  };

  // Xử lý khi nhấn nút xác nhận
  const handleSubmit = async () => {
    if (dataFinal?.DT?.dataCustomerMongo) {
      //khách vãng lai thanh toán
      // Thực hiện cập nhật thông tin vé cho khách vãng lai
      // console.log("Thực hiện cập nhật thông tin vé cho khách vãng lai");
      const response = await updateTicketAndUserMongo(
        plate?.plate,
        dataFinal?.DT?.dataCustomerMongo?.parkingLotId
      );
      if (response.EM === "Update data mongo success") {
        toast.success(`Thanh toán vé của ${plate.plate} thành công`);
      } else {
        toast.error("Thanh toán vé không thành công");
      }
    } else if (dataFinal?.DT?.userDataFinal?.userWithTicket) {
      //khách có tài khoản thanh toán
      // Thực hiện cập nhật thông tin ra
      // console.log("Thực hiện cập nhật thông tin ra");

      let price =
        ((new Date() -
          new Date(dataFinal?.DT?.userDataFinal?.userWithTicket?.createdAt)) /
          (1000 * 60 * 60)) *
        1000;
      const response = await updateTicketAndUser(
        plate?.plate,
        employeeData?.DT?.userWithParkingLot?.parkingLotId,
        price,
        newRecordHistoryInOut
      );
      if (
        response.EM === "ParkingLot_Vehicle and Ewallet updated successfully"
      ) {
        toast.success(`Thanh toán vé của ${plate.plate} thành công`);
        setNewRecordHistoryInOut({});
      } else {
        toast.error("Thanh toán vé không thành công");
      }
    } else if (
      //vào
      dataFinal?.EM === "Vehicle not found" && //nếu biển số xe nhập vào không tìm thấy trong db (người này là vãng lai)
      employeeData?.DT?.userWithParkingLot?.ParkingLot?.capacity > 0 //bãi giữ xe còn chỗ
    ) {
      // Thực hiện cập nhật thông tin vào cho mongo
      // console.log("Thực hiện cập nhật thông tin vào cho khách vãng lai");
      const response = await addTicketMongo(
        plate?.plate,
        employeeData?.DT?.userWithParkingLot?.parkingLotId
      );
      // Kiểm tra thông báo trả về
      // console.log("Response:", response);
      if (response.EM === "Add ticket mongo success") {
        toast.success(`Đã thêm vé của ${plate.plate} thành công`);
      } else {
        toast.error("Thêm vé không thành công");
      }
    } else if (
      //khách có tài khoản đi vào
      dataFinal?.EM === "Success" &&
      employeeData?.DT?.userWithParkingLot?.ParkingLot?.capacity > 0
    ) {
      // Thực hiện cập nhật thông tin vào db maria
      // console.log("Thực hiện cập nhật thông tin vào cho khách đã đăng ký");
      const response = await addTicket(
        employeeData?.DT?.userWithParkingLot?.parkingLotId,
        dataFinal?.DT?.userDataFinal?.vehicleData?.vehicleId
      );
      setNewRecordHistoryInOut(response.DT);
      // console.log('newRecordHistoryInOut: ', newRecordHistoryInOut);
      if (response.EM === "Add ticket success") {
        toast.success(`Đã thêm vé của ${plate.plate} thành công`);
      } else {
        toast.error("Thêm vé không thành công");
      }
    } else if (
      employeeData?.DT?.userWithParkingLot?.ParkingLot?.capacity === 0 //hết chỗ
    ) {
      toast.error("Bãi đỗ đã đầy");
    } else {
      toast.error("Vui lòng nhập biển số xe");
    }
    setPlate({ plate: "", image: "" });
  };

  return (
    <div>
      <Helmet>
        <title>Trang quản lý xe ra vào</title>
      </Helmet>
      {/* <Header /> */}
      <main>
        <div className="container my-3">
          {/*//Màn hình quản lý cho phép xe ra vào*/}
          <div className="container chucNangQL p-3">
            <div
              className="row"
              style={{
                backgroundImage:
                  "../../resource/img/parkingBackgroundCartoon.jpg",
              }}
            >
              <div className="form-group mx-2">
                <p className="card-title">
                  <strong style={{ fontSize: "25px" }}>
                    Hệ thống quản lý xe ra vào
                  </strong>
                </p>
              </div>
              <div className="col-md-12">
                <div className="card" style={{ border: "none" }}>
                  <div className="card-body">
                    <div className="row">
                      <div
                        className="col-md-2"
                        style={{ borderRight: "1px solid #d2d2dc" }}
                      >
                        <img
                          src="https://www.hdcarwallpapers.com/walls/porsche_911_r_geneva_auto_2016-wide.jpg"
                          alt="Hình ảnh xe"
                          className="rounded-circle mx-2"
                          width={"100px"}
                          height={"100px"}
                          style={{ objectFit: "cover" }}
                        ></img>
                      </div>
                      <div className="col-md-4">
                        {/* Thông tin nhân viên */}
                        <Row>
                          <Col>
                            <div className="form-group">
                              <p className="card-title">
                                <strong>{user.userData.userData.name}</strong>
                              </p>
                              <span style={{ color: "#d2d2dc" }}>
                                Nhân viên
                              </span>
                            </div>
                          </Col>
                          <Col>
                            {/* Khu vực trực xe */}
                            <div className="form-group">
                              <p className="card-title">
                                <strong>
                                  {
                                    employeeData?.DT?.userWithParkingLot
                                      ?.ParkingLot?.parkingLotName
                                  }
                                </strong>
                              </p>
                              <span style={{ color: "#d2d2dc" }}>
                                Khu vực trực xe
                              </span>
                            </div>
                          </Col>
                        </Row>
                      </div>
                      <div className="col-md-2"></div>
                      <div className="col-md-2 ">
                        <div className="form-group border-end">
                          <p className="lblThoiGianVao">
                            <strong>
                              {dataFinal?.DT?.userDataFinal?.userWithTicket
                                ?.createdAt
                                ? new Date(
                                    dataFinal.DT.userDataFinal.userWithTicket.createdAt
                                  ).toLocaleString()
                                : dataFinal?.DT?.dataCustomerMongo?.createdAt
                                ? new Date(
                                    dataFinal.DT.dataCustomerMongo.createdAt
                                  ).toLocaleString()
                                : new Date().toLocaleString()}
                            </strong>
                          </p>
                          <span style={{ color: "#d2d2dc" }}>
                            Thời gian vào
                          </span>
                        </div>
                      </div>
                      <div className="col-md-2 ">
                        <div className="form-group ">
                          <p className="lblThoiGianRa">
                            <strong>
                              {dataFinal?.DT?.userDataFinal?.userWithTicket
                                ? new Date().toLocaleString()
                                : dataFinal?.DT?.dataCustomerMongo
                                ? new Date().toLocaleString()
                                : "___"}
                            </strong>
                          </p>
                          <span style={{ color: "#d2d2dc" }}>Thời gian ra</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/*Tiến độ (xe đang ở bước nào bao gồm các bước bắt đầu gửi, chờ xác nhận, xe đã vào bãi, sẵn sàng để ra)*/}

            <div className="row mt-3">
              <div className="col-md-12">
                <div className="card" style={{ border: "none" }}>
                  <div className="card-body">
                    <div className="row">
                      <h5>Tiến độ</h5>

                      <div className="col-md-2">
                        {!dataFinal?.DT?.userDataFinal?.userWithTicket &&
                        !dataFinal?.DT?.dataCustomerMongo ? (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="18"
                            height="18"
                            fill="currentColor"
                            className="bi bi-cursor-fill"
                            style={{ color: "blue" }}
                            viewBox="0 0 16 16"
                          >
                            <path d="M14.082 2.182a.5.5 0 0 1 .103.557L8.528 15.467a.5.5 0 0 1-.917-.007L5.57 10.694.803 8.652a.5.5 0 0 1-.006-.916l12.728-5.657a.5.5 0 0 1 .556.103z" />
                          </svg>
                        ) : (
                          <></>
                        )}
                        <span
                          className={
                            !dataFinal?.DT?.userDataFinal?.userWithTicket &&
                            !dataFinal?.DT?.dataCustomerMongo
                              ? "text-primary"
                              : ""
                          }
                        >
                          Bước 1{" "}
                        </span>{" "}
                        <br></br>
                        <p style={{ fontWeight: "500" }}>Chờ xác nhận</p>
                      </div>
                      <div className="col-md-1">
                        <hr></hr>
                      </div>
                      <div className="col-md-2">
                        <span>Bước 2</span> <br></br>
                        <p style={{ fontWeight: "500" }}>Xe trong bãi</p>
                      </div>
                      <div className="col-md-1">
                        <hr></hr>
                      </div>
                      <div className="col-md-2">
                        {dataFinal?.DT?.userDataFinal?.userWithTicket ||
                        dataFinal?.DT?.dataCustomerMongo ? (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="18"
                            height="18"
                            fill="currentColor"
                            className="bi bi-cursor-fill"
                            style={{ color: "blue" }}
                            viewBox="0 0 16 16"
                          >
                            <path d="M14.082 2.182a.5.5 0 0 1 .103.557L8.528 15.467a.5.5 0 0 1-.917-.007L5.57 10.694.803 8.652a.5.5 0 0 1-.006-.916l12.728-5.657a.5.5 0 0 1 .556.103z" />
                          </svg>
                        ) : (
                          <></>
                        )}
                        <span
                          className={
                            dataFinal?.DT?.userDataFinal?.userWithTicket ||
                            dataFinal?.DT?.dataCustomerMongo
                              ? "text-primary"
                              : ""
                          }
                        >
                          Bước 3
                        </span>{" "}
                        <br></br>
                        <p style={{ fontWeight: "500" }}>
                          Xe sẵn sàng ra ngoài
                        </p>
                      </div>
                      <div className="col-md-1">
                        <hr></hr>
                      </div>
                      <div className="col-md-2">
                        <span>Bước 4</span> <br></br>
                        <p style={{ fontWeight: "500" }}>Xe đã ra ngoài</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="row mt-3">
              {/*    Thông tin xe và chủ xe*/}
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

                        <span style={{ marginLeft: "10px", marginTop: "10px" }}>
                          Thông tin xe và chủ xe
                        </span>
                      </h5>
                      <div className="col-md-6">
                        <div className="form-group">
                          <div className="inputContainer">
                            <input
                              required=""
                              className="customInput"
                              type="text"
                              value={
                                dataFinal?.DT?.userDataFinal?.userDetailMongo
                                  ?.name
                                  ? dataFinal?.DT?.userDataFinal
                                      ?.userDetailMongo?.name
                                  : ""
                              }
                              style={{ textAlign: "right" }}
                              id="txtTen"
                              disabled="true"
                            />
                            <label className="inputLabel" id="lblTen">
                              HỌ TÊN
                            </label>
                            <div className="inputUnderline"></div>
                          </div>
                        </div>
                        <div className="form-group">
                          <div className="inputContainer">
                            <input
                              required=""
                              className="customInput"
                              type="gmail"
                              value={
                                dataFinal?.DT?.userDataFinal?.userDetailMongo
                                  ?.email
                                  ? dataFinal?.DT?.userDataFinal
                                      ?.userDetailMongo?.email
                                  : ""
                              }
                              style={{ textAlign: "right" }}
                              id="txtMail"
                              disabled="true"
                            />
                            <label className="inputLabel" id="lblMail">
                              MAIL
                            </label>
                            <div className="inputUnderline"></div>
                          </div>
                        </div>
                        <div className="form-group">
                          <div className="inputContainer">
                            <input
                              required=""
                              className="customInput"
                              type="text"
                              value={
                                dataFinal?.DT?.userDataFinal?.userDetailMongo
                                  ?.address
                                  ? dataFinal?.DT?.userDataFinal
                                      ?.userDetailMongo?.address
                                  : ""
                              }
                              style={{ textAlign: "right" }}
                              id="txtDiaChi"
                              disabled="true"
                            />
                            <label className="inputLabel" id="lblDiaChi">
                              ĐỊA CHỈ
                            </label>
                            <div className="inputUnderline"></div>
                          </div>
                        </div>
                        <div className="form-group">
                          <div className="inputContainer">
                            <input
                              required=""
                              className="customInput"
                              type="text"
                              value={
                                dataFinal?.DT?.userDataFinal?.userDetailMongo
                                  ?.phoneNumber
                                  ? dataFinal?.DT?.userDataFinal
                                      ?.userDetailMongo?.phoneNumber
                                  : ""
                              }
                              style={{ textAlign: "right" }}
                              id="txtSoDienThoai"
                              disabled="true"
                            />
                            <label className="inputLabel" id="lblSoDienThoai">
                              SỐ ĐIỆN THOẠI
                            </label>
                            <div className="inputUnderline"></div>
                          </div>
                        </div>
                      </div>

                      <div className="col-md-6">
                        <div className="form-group">
                          <div className="inputContainer">
                            <input
                              required=""
                              className="customInput"
                              type="text"
                              value={
                                dataFinal?.DT?.userDataFinal?.userDetailMongo
                                  ?.dateOfBirth
                                  ? new Date(
                                      dataFinal?.DT?.userDataFinal?.userDetailMongo?.dateOfBirth
                                    ).toLocaleDateString()
                                  : ""
                              }
                              style={{ textAlign: "right" }}
                              id="txtNgaySinh"
                              disabled="true"
                            />
                            <label className="inputLabel" id="lblNgaySinh">
                              NGÀY SINH
                            </label>
                            <div className="inputUnderline"></div>
                          </div>
                        </div>
                        <div className="form-group">
                          <div className="inputContainer">
                            <input
                              required=""
                              className="customInput"
                              type="text"
                              value={
                                dataFinal?.DT?.userDataFinal?.vehicleData?.model
                                  ? dataFinal?.DT?.userDataFinal?.vehicleData
                                      ?.model
                                  : ""
                              }
                              style={{ textAlign: "right" }}
                              id="txtLoaiXe"
                              disabled="true"
                            />
                            <label className="inputLabel" id="lblLoaiXe">
                              LOẠI XE
                            </label>
                            <div className="inputUnderline"></div>
                          </div>
                        </div>
                        <div className="form-group">
                          <div className="inputContainer">
                            <input
                              required=""
                              className="customInput"
                              type="text"
                              style={{ textAlign: "center" }}
                              id="txtLoaiXe"
                              placeholder={"Ví dụ 59A12345"}
                              onChange={handleChangePlate}
                              // onBlur={(e) => plateChange(e)}
                              value={plate?.plate}
                              disabled={!isEditingPlate}
                            />
                            <label className="inputLabel" id="lblBienSoXe">
                              BIỂN SỐ XE
                            </label>
                            {/* Button edit thông tin biển số xe */}
                            <button
                              type="button"
                              className="btn btn-primary btn-toggle-fetch"
                              id="btnEditPlate"
                              title="Chỉnh sửa"
                              onClick={() => {
                                setIsEditingPlate(!isEditingPlate);
                                setPlate(plate ? plate?.plate : "");
                              }}
                              style={
                                isEditingPlate
                                  ? {
                                      backgroundColor: "yellow",
                                      position: "absolute",
                                      right: "0",
                                      top: "0",
                                      border: "none",
                                    }
                                  : {
                                      backgroundColor: "blue",
                                      position: "absolute",
                                      right: "0",
                                      top: "0",
                                    }
                              }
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
                        <div className="card" style={{ padding: "2%" }}>
                          <div className="row">
                            <div>
                              <h5>
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  width="25"
                                  height="25"
                                  fill="blue"
                                  class="bi bi-window"
                                  viewBox="0 0 16 16"
                                >
                                  <path d="M2.5 4a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1m2-.5a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0m1 .5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1" />
                                  <path d="M2 1a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V3a2 2 0 0 0-2-2zm13 2v2H1V3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1M2 14a1 1 0 0 1-1-1V6h14v7a1 1 0 0 1-1 1z" />
                                </svg>
                                <span style={{ marginLeft: "1%" }}>
                                  Nhận diện biển số xe
                                </span>
                              </h5>
                            </div>
                            <div className="col-md-6">
                              <h5>Hình ảnh đầu vào:</h5>
                              <img
                                src={
                                  isFetching
                                    ? "http://localhost:5000/process_webcam"
                                    : ""
                                }
                                alt="Webcam stream"
                                width={"100%"}
                                height={"80%"}
                                objectFit="cover"
                              />
                            </div>
                            <div className="col-md-6">
                              <h5>Phát hiện biển số:</h5>
                              {/* Button dừng cập nhật */}
                              <button
                                type="button"
                                className="btn btn-outline-primary btn-toggle-fetch"
                                id="btnEditPlate"
                                onClick={() => setIsFetching(!isFetching)}
                                style={{
                                  position: "absolute",
                                  right: "2%",
                                  top: "5%",
                                }}
                              >
                                {isFetching
                                  ? "Dừng cập nhật"
                                  : "Bắt đầu cập nhật"}
                              </button>
                              {plate ? (
                                <img
                                  src={`data:image/jpeg;base64,${plate.image}`}
                                  alt="Latest Plate"
                                  width={"100%"}
                                  height={"80%"}
                                  objectFit="cover"
                                />
                              ) : (
                                <p>Chưa phát hiện biển số.</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              {/*    Thông chỗ để xe*/}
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
                      <span style={{ marginLeft: "10px" }}>
                        Thông tin chỗ để xe
                      </span>
                    </h5>
                    <div className="row mt-3">
                      <div className="col-md-4">
                        <div
                          className="card p-2"
                          style={{
                            backgroundColor: "#f6f9ff",
                            border: "1px solid white",
                            borderRadius: "2px",
                          }}
                        >
                          <span style={{ color: "#d2d2dc" }}>Tên chỗ đỗ</span>
                          <label htmlFor="name">
                            <strong>
                              {employeeData?.DT?.userWithParkingLot?.ParkingLot
                                ?.parkingLotName
                                ? employeeData?.DT?.userWithParkingLot
                                    ?.ParkingLot?.parkingLotName
                                : "___"}
                            </strong>{" "}
                          </label>
                        </div>
                      </div>

                      <div className="col-md-4">
                        <div
                          className="card p-2"
                          style={{
                            backgroundColor: "#f6f9ff",
                            border: "1px solid white",
                            borderRadius: "2px",
                          }}
                        >
                          <span style={{ color: "#d2d2dc" }}>Sức chứa</span>
                          <label htmlFor="name">
                            <strong>
                              {employeeData?.DT?.userWithParkingLot?.ParkingLot
                                ? employeeData?.DT?.userWithParkingLot
                                    ?.ParkingLot?.capacity
                                : "___"}
                            </strong>{" "}
                          </label>
                        </div>
                      </div>

                      <div className="col-md-4">
                        <div
                          className="card p-2"
                          style={{
                            backgroundColor: "#f6f9ff",
                            border: "1px solid white",
                            borderRadius: "2px",
                          }}
                        >
                          <span style={{ color: "#d2d2dc" }}>Trạng thái</span>
                          <label htmlFor="name">
                            <strong>
                              {employeeData?.DT?.userWithParkingLot?.ParkingLot
                                ?.status
                                ? employeeData?.DT?.userWithParkingLot
                                    ?.ParkingLot?.status
                                : "___"}
                            </strong>{" "}
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                {/*    Thông tin thanh toán*/}
                <div className="card mt-3 p-3" style={{ border: "none" }}>
                  <div className="card-body">
                    <h5>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="25"
                        height="25"
                        fill="currentColor"
                        className="bi bi-credit-card-2-back-fill"
                        viewBox="0 0 16 16"
                        style={{ color: "blue" }}
                      >
                        <path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5H0zm11.5 1a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h2a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5zM0 11v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1z" />
                      </svg>
                      <span style={{ marginLeft: "10px" }}>
                        Thông tin thanh toán
                      </span>
                    </h5>
                    <div className="form-group">
                      <div className="inputContainer">
                        <input
                          required=""
                          className="customInput"
                          type="text"
                          // aaa
                          value={
                            dataFinal?.DT?.userDataFinal?.userWithTicket
                              ?.createdAt
                              ? new Date(
                                  dataFinal.DT.userDataFinal.userWithTicket.createdAt
                                ).toLocaleString()
                              : dataFinal?.DT?.dataCustomerMongo?.createdAt
                              ? new Date(
                                  dataFinal.DT.dataCustomerMongo.createdAt
                                ).toLocaleString()
                              : new Date().toLocaleString()
                          }
                          style={{ textAlign: "right" }}
                          id="txtThoiGianVao"
                          disabled="true"
                        />
                        <label className="inputLabel" id="lblThoiGianVao">
                          THỜI GIAN VÀO
                        </label>
                        <div className="inputUnderline"></div>
                      </div>
                    </div>
                    <div className="form-group">
                      <div className="inputContainer">
                        <input
                          required=""
                          className="customInput"
                          type="text"
                          value={
                            dataFinal?.DT?.userDataFinal?.userWithTicket
                              ? new Date().toLocaleString()
                              : dataFinal?.DT?.dataCustomerMongo
                              ? new Date().toLocaleString()
                              : ""
                          }
                          style={{ textAlign: "right" }}
                          id="txtThoiGianRa"
                          disabled="true"
                        />
                        <label className="inputLabel" id="lblThoiGianRa">
                          THỜI GIAN RA
                        </label>
                        <div className="inputUnderline"></div>
                      </div>
                    </div>
                    <div className="form-group">
                      <div className="inputContainer">
                        <input
                          required=""
                          className="customInput"
                          type="text"
                          value={
                            dataFinal?.DT?.userDataFinal?.userDetailMongo
                              ? dataFinal?.DT?.userDataFinal?.userDetailMongo
                                  ?.role
                              : dataFinal?.DT?.dataCustomerMongo?.role
                              ? dataFinal?.DT?.dataCustomerMongo?.role
                              : ""
                          }
                          style={{ textAlign: "right" }}
                          id="txtLoaiKH"
                          disabled="true"
                        />
                        <label className="inputLabel" id="lblLoaiKH">
                          LOẠI KHÁCH HÀNG
                        </label>
                        <div className="inputUnderline"></div>
                      </div>
                    </div>
                    <div className="form-group">
                      <div className="inputContainer">
                        <input
                          required=""
                          className="customInput"
                          type="text"
                          value={
                            dataFinal?.DT?.userDataFinal?.userDetailMongo?.role
                              ? "Tự động"
                              : dataFinal?.DT?.dataCustomerMongo?.role
                              ? "Tiền mặt"
                              : ""
                          }
                          style={{ textAlign: "right" }}
                          id="txtNgaySinh"
                          disabled="true"
                        />
                        <label className="inputLabel" id="lblNgaySinh">
                          PHƯƠNG THỨC THANH TOÁN
                        </label>
                        <div className="inputUnderline"></div>
                      </div>
                    </div>
                    <div className="form-group">
                      <div className="inputContainer">
                        <input
                          required=""
                          className="customInput"
                          type="text"
                          value={
                            dataFinal?.DT?.userDataFinal?.userWithTicket
                              ? ((new Date() -
                                  new Date(
                                    dataFinal?.DT?.userDataFinal?.userWithTicket?.createdAt
                                  )) /
                                  (1000 * 60 * 60)) *
                                3000
                              : dataFinal?.DT?.dataCustomerMongo
                              ? ((new Date() -
                                  new Date(
                                    dataFinal?.DT?.dataCustomerMongo?.createdAt
                                  )) /
                                  (1000 * 60 * 60)) *
                                3000
                              : ""
                          }
                          style={{ textAlign: "right" }}
                          id="txtTongThanhToan"
                          disabled="true"
                        />
                        <label className="inputLabel" id="lblTongThanhToan">
                          TỔNG THANH TOÁN
                        </label>
                        <div className="inputUnderline"></div>
                      </div>
                    </div>
                    {/*    Nút thanh toán*/}
                    <div className="form-group mt-1 btn-block">
                      <div className="d-grid">
                        <button
                          type="button"
                          className="btn text-primary"
                          style={{
                            border: "1px solid gray",
                            borderColor: "gainsboro",
                          }}
                          onClick={handleSubmit}
                        >
                          <strong>
                            {dataFinal?.DT?.userDataFinal?.userWithTicket ||
                            dataFinal?.DT?.dataCustomerMongo
                              ? "Xác nhận thanh toán"
                              : "Xác nhận vào"}
                          </strong>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      {/* <Footer /> */}
    </div>
  );
};

export default QLXe;
