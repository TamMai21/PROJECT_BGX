import React, { useContext, useEffect, useState } from "react";
import Footer from "../../components/Footer/Footer";
import { Helmet } from "react-helmet-async";
import { Form, Button } from "react-bootstrap";
import parkingBackgroundCartoon from "../../resource/img/parkingBackgroundCartoon.jpg";
import "./ViewHistory.css";
import TicketsTable from "../../components/Employee/Employee_ManageTicket/TicketsTable";
import Pagination from "../../components/Employee/Employee_ManageTicket/Pagination";
import {
  getAllTicket,
  getAllTicketInArea,
  getAllTicketOutArea,
  getEmployee,
  getTicketByLicensePlate,
  getTicketByLicensePlateInArea,
  getTicketByLicensePlateOutArea,

} from "../../services/employeeServices";
import { UserContext } from "../../context/UserContext";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom/dist";
import { useSelector } from "react-redux";

const ViewHistory = () => {
  // const { user } = useContext(UserContext);
  const user = useSelector(state => state.user)

  const navigate = useNavigate()
  const addTicket = () => {
    navigate("/employee/manage-vehicle/")
  };

  const [licensePlate, setLicensePlate] = useState("");
  const [data, setData] = useState(null);
  const [filteredTickets, setFilteredTickets] = useState([]);
  const [inArea, setIn] = useState(true);
  const [outArea, setOut] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [ticketsPerPage] = useState(5);

  // Thông tin về nhân viên và bãi giữ xe được giao
  const [employeeData, setEmployeeData] = useState(null);
  const handleGetInforEmployee = async () => {
    try {
      // In ra userCode
      // console.log("User code:", user.userData.userData.userCode);
      const response1 = await getEmployee(user.userData.userData.userCode);
      setEmployeeData(response1);
    } catch (error) {
      console.error("Error fetching employee data 1:", error);
    }
  };

  // Lấy thông tất cả phiếu gửi
  const fetchTickets = async () => {
    try {
      let userCode = user.userData.userData.userCode;
      const response = await getAllTicket(userCode);
      // console.log("response ticket:", response);
      setData(response);
      handleGetInforEmployee();
    } catch (error) {
      console.error("Error at fetchTickets in ViewHistory:", error);
    }
  };

  useEffect(() => {
    if (data) {
      let combinedTickets = data.DT.combinedTickets;
      let mongoTickets = data.DT.mongoTickets;
      let newFilteredTickets = [];

      if (inArea && outArea) {
        newFilteredTickets = [
          ...combinedTickets,
          ...mongoTickets,
        ];
      } else if (inArea) {
        newFilteredTickets = [
          ...combinedTickets.filter(ticket => ticket.createdAt === ticket.updatedAt),
          ...mongoTickets.filter(ticket => ticket.createdAt === ticket.updatedAt),
        ];
      } else if (outArea) {
        newFilteredTickets = [
          ...combinedTickets.filter(ticket => ticket.createdAt !== ticket.updatedAt),
          ...mongoTickets.filter(ticket => ticket.createdAt !== ticket.updatedAt),
        ];
      } else {
        toast.warning("Không có phiếu gửi nào");
      }

      setFilteredTickets(newFilteredTickets);
    }
  }, [inArea, outArea, data]);

  useEffect(() => {
    // console.log('run here1');
    fetchTickets();
  }, []);

  const handleInAreaChange = () => {
    setIn(!inArea);
  };

  const handleOutAreaChange = () => {
    setOut(!outArea);
  };

  const formattedTickets = filteredTickets.map(ticket => ({
    id: ticket.id || ticket._id,
    licensePlate: ticket.licensePlate || ticket.Vehicle.license_plate,
    owner: ticket.userDetail ? ticket.userDetail.name : "Khách vãng lai",
    parkingLot: ticket.parkingLotName || employeeData?.DT?.userWithParkingLot?.ParkingLot?.parkingLotName,
    checkInTime: new Date(ticket.createdAt).toLocaleString(),
    checkOutTime: new Date(ticket.updatedAt).getTime() === new Date(ticket.createdAt).getTime() ? "" : new Date(ticket.updatedAt).toLocaleString(),
  }));

  const indexOfLastTicket = currentPage * ticketsPerPage;
  const indexOfFirstTicket = indexOfLastTicket - ticketsPerPage;
  const currentTickets = formattedTickets.slice(indexOfFirstTicket, indexOfLastTicket);

  const paginate = (pageNumber) => {
    if (
      pageNumber > 0 &&
      pageNumber <= Math.ceil(formattedTickets.length / ticketsPerPage)
    ) {
      setCurrentPage(pageNumber);
    }
  };

  const findTicketByLicensePlate = async (licensePlate) => {
    try {
      let userCode = user.userData.userData.userCode;
      const response = await getTicketByLicensePlate(userCode, licensePlate);
      // console.log("response:", response);
      if (response) {
        setData(response);
      } else {
        toast.warning("Không có phiếu gửi nào");
      }
    } catch (error) {
      console.error("Error at fetchTickets in ViewHistory:", error);
    }
  };

  const findTicketByLicensePlateInArea = async (licensePlate) => {
    try {
      let userCode = user.userData.userData.userCode;
      const response = await getTicketByLicensePlateInArea(
        userCode,
        licensePlate
      );
      // console.log("response:", response);
      if (response) {
        setData(response);
      } else {
        toast.warning("Không có phiếu gửi nào");
      }
    } catch (error) {
      console.error("Error at fetchTickets in ViewHistory:", error);
    }
  };

  const findTicketByLicensePlateOutArea = async (licensePlate) => {
    try {
      let userCode = user.userData.userData.userCode;
      const response = await getTicketByLicensePlateOutArea(
        userCode,
        licensePlate
      );
      // console.log("response:", response);
      if (response) {
        setData(response);
      } else {
        toast.warning("Không có phiếu gửi nào");
      }
    } catch (error) {
      console.error("Error at fetchTickets in ViewHistory:", error);
    }
  };

  const handleSearch = (licensePlate) => {
    if (licensePlate === "") {
      toast.warning("Vui lòng nhập mã phiếu gửi");
      return;
    } else if (inArea && outArea) {
      findTicketByLicensePlate(licensePlate);
    } else if (inArea) {
      findTicketByLicensePlateInArea(licensePlate);
    } else if (outArea) {
      findTicketByLicensePlateOutArea(licensePlate);
    } else {
      setData(null);
      toast.warning("Không có phiếu gửi nào");
      return;
    }
  };

  return (
    <div>
      <Helmet>
        <title>Lịch sử ra vào</title>
      </Helmet>
      <main style={{ backgroundImage: `url(${parkingBackgroundCartoon})` }}>
        <div className="container my-5">
          <Form
            style={{
              borderStyle: "solid",
              backgroundColor: "rgba(255, 255, 255, 0.7)",
              backdropFilter: "blur(10px)",
              margin: "auto",
              padding: "2.5%",
            }}
          >
            <h3 className="mb-4">Lịch sử xe ra vào</h3>
            <section>
              <div className="container-xl">
                <div className="table-responsive">
                  <div className="table-wrapper" style={{ minHeight: "50%" }}>
                    <div className="table-title">
                      <div className="row">
                        <div className="col-sm-6">
                          <h2>
                            Danh sách <b>phiếu gửi</b>
                          </h2>
                        </div>
                        <div className="col-sm-6">
                          <form style={{ float: "right", padding: "0% 2%" }}>
                            <div className="form-group d-flex justify-content-evenly">
                              <input
                                type="text"
                                name="findUserById"
                                id="findUserById"
                                value={licensePlate}
                                onChange={(e) =>
                                  setLicensePlate(e.target.value)
                                }
                                placeholder="Nhập mã phiếu gửi"
                                style={{ padding: "2%" }}
                              />
                              <Button
                                className="btn btn-primary"
                                type="submit"
                                onClick={(e) => {
                                  e.preventDefault();
                                  handleSearch(licensePlate);
                                }}
                                style={{ marginLeft: "0", padding: "2%" }}
                              >
                                Tìm
                              </Button>
                            </div>
                          </form>
                          <Button
                            className="btn btn-success"
                            id="btnThemPhieu"
                            onClick={addTicket}
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="24"
                              height="24"
                              fill="currentColor"
                              className="bi bi-plus-square-fill"
                              viewBox="0 0 16 16"
                            >
                              <path d="M2 0a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2zm6.5 4.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3a.5.5 0 0 1 1 0" />
                            </svg>
                            <span style={{ marginRight: "10px" }}>
                              Thêm phiếu gửi
                            </span>
                          </Button>
                        </div>
                      </div>
                    </div>
                    {filteredTickets ? (
                      <TicketsTable data={currentTickets} />
                    ) : (
                      <p>Loading...</p>
                    )}

                    <div className="d-flex justify-content-between w-100">
                      <div className="hint-text">
                        Hiển thị <b>{currentTickets.length}</b> của{" "}
                        <b>{formattedTickets.length}</b> phiếu
                      </div>
                      <Pagination
                        ticketsPerPage={ticketsPerPage}
                        totalTickets={formattedTickets.length}
                        paginate={paginate}
                        currentPage={currentPage}
                      />
                      <div className="d-flex">
                        <div className="form-check form-switch">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="inAreaSwitch"
                            checked={inArea}
                            onChange={handleInAreaChange}
                          />
                          <label
                            className="form-check-label"
                            htmlFor="inAreaSwitch"
                          >
                            Đang trong bãi
                          </label>
                        </div>
                        <div className="form-check form-switch">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="outAreaSwitch"
                            checked={outArea}
                            onChange={handleOutAreaChange}
                          />
                          <label
                            className="form-check-label"
                            htmlFor="outAreaSwitch"
                          >
                            Đã ra ngoài
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </Form>
        </div>
      </main>
      {/* <Footer /> */}
    </div>
  );
};

export default ViewHistory;
