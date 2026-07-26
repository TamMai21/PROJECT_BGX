import React, { useContext, useEffect, useState } from "react";
import Footer from "../../components/Footer/Footer";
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
import { InputGroup, FormControl } from "react-bootstrap";


const ViewHistory = () => {
  // const { user } = useContext(UserContext);
  const user = useSelector((state) => state.user);
  const stationaryId = useSelector((state) => state.user.stationaryId);
  const navigate = useNavigate();
  const addTicket = () => {
    navigate("/employee/manage-vehicle/");
  };

  const [licensePlate, setLicensePlate] = useState("");
  const [data, setData] = useState([]);

  const [filteredTickets, setFilteredTickets] = useState([]);
  const [inArea, setIn] = useState(true);
  const [outArea, setOut] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [ticketsPerPage] = useState(5);

  // Thông tin về nhân viên và bãi giữ xe được giao
  const [employeeData, setEmployeeData] = useState(null);

  // Lấy thông tất cả phiếu gửi
  const fetchTickets = async () => {
    try {
      // let userCode = user.userData.userData.userCode;

      const response = await getAllTicket(stationaryId);
      console.log("response ticket:", response);
      setData(response.DT);
    } catch (error) {
      console.error("Error at fetchTickets in ViewHistory:", error);
    }
  };

  useEffect(() => {
    // console.log('run here1');
    fetchTickets();
  }, []);

  // Chỉ khai báo một lần duy nhất ở đây
  const ticketsToPaginate = filteredTickets.length > 0 ? filteredTickets : data;
  const formattedTickets = ticketsToPaginate.map((ticket) => ({
    id: ticket.id || ticket._id,
    licensePlate:
      ticket.licensePlate ||
      ticket.Vehicle?.license_plate ||
      ticket.vehicle?.plate,
    owner: ticket.userCode ? ticket.userCode : "Khách vãng lai", //Nên thêm usercode cho mỗi lượt ra vào
    parkingLot:
      ticket.parkingLotName ||
      employeeData?.DT?.userWithParkingLot?.ParkingLot?.parkingLotName ||
      ticket.parkingLotName,
    checkInTime: ticket.timeIn
      ? new Date(ticket.timeIn).toLocaleString()
      : new Date(ticket.createdAt).toLocaleString(),
    checkOutTime: ticket.timeOut
      ? new Date(ticket.timeOut).toLocaleString()
      : new Date(ticket.updatedAt).getTime() ===
        new Date(ticket.createdAt).getTime()
        ? ""
        : new Date(ticket.updatedAt).toLocaleString(),
  }));

  // Tính index phân trang
  const indexOfLastTicket = currentPage * ticketsPerPage;
  const indexOfFirstTicket = indexOfLastTicket - ticketsPerPage;
  const currentTickets = formattedTickets.slice(
    indexOfFirstTicket,
    indexOfLastTicket
  );

  const paginate = (pageNumber) => {
    if (
      pageNumber > 0 &&
      pageNumber <= Math.ceil(formattedTickets.length / ticketsPerPage)
    ) {
      setCurrentPage(pageNumber);
    }
  };

  // ---------------- Bộ lọc ----------------
  useEffect(() => {
    let filtered = [...data];

    // Lọc theo biển số
    if (licensePlate.trim() !== "") {
      filtered = filtered.filter((ticket) => {
        const plate =
          ticket.licensePlate ||
          ticket.Vehicle?.license_plate ||
          ticket.vehicle?.plate ||
          "";
        return plate.toLowerCase().includes(licensePlate.trim().toLowerCase());
      });
    }

    // Lọc theo trạng thái trong bãi / ra ngoài
    if (inArea && !outArea) {
      filtered = filtered.filter(
        (ticket) => !ticket.timeOut && !ticket.checkOutTime
      );
    } else if (!inArea && outArea) {
      filtered = filtered.filter(
        (ticket) => ticket.timeOut || ticket.checkOutTime
      );
    } else if (!inArea && !outArea) {
      filtered = [];
    }

    setFilteredTickets(filtered);
    setCurrentPage(1);
  }, [data, licensePlate, inArea, outArea]);

  return (
    <div>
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
                          <h2>Lịch sử ra vào</h2>
                        </div>
                        <div className="col-sm-6">
                          <form style={{ float: "right", padding: "0% 2%" }}>
                            <div className="form-group d-flex justify-content-evenly">
                              <InputGroup
                                className="mb-3"
                                style={{
                                  maxWidth: "350px",
                                  marginLeft: "auto",
                                }}
                              >
                                <FormControl
                                  type="text"
                                  value={licensePlate}
                                  onChange={(e) =>
                                    setLicensePlate(e.target.value)
                                  }
                                  placeholder="🔍 Nhập biển số xe"
                                  style={{
                                    borderRadius: "20px 0 0 20px",
                                    border: "1px solid #0d6efd",
                                    padding: "10px 15px",
                                  }}
                                />
                                <Button
                                  variant="primary"
                                  style={{
                                    borderRadius: "0 20px 20px 0",
                                    padding: "0 20px",
                                  }}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    // Nếu muốn reset filter
                                    setLicensePlate("");
                                  }}
                                >
                                  Tìm
                                </Button>
                              </InputGroup>
                              {/* 
                              <Button
                                className="btn btn-primary"
                                type="submit"
                                onClick={(e) => {
                                  e.preventDefault();
                                  // filterTickets();
                                }}
                                style={{ marginLeft: "0", padding: "2%" }}
                              >
                                Tìm
                              </Button> */}
                            </div>
                          </form>
                        </div>
                      </div>
                    </div>
                    <TicketsTable
                      data={currentTickets}
                      startIndex={indexOfFirstTicket}
                    />
                    <div className="d-flex justify-content-between w-100">
                      <div className="hint-text">
                        Hiển thị <b>{currentTickets.length}</b> /{" "}
                        <b>{ticketsToPaginate.length}</b> phiếu
                      </div>
                      <Pagination
                        ticketsPerPage={ticketsPerPage}
                        totalTickets={ticketsToPaginate.length}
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
                            onChange={() => setIn(!inArea)}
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
                            onChange={() => setOut(!outArea)}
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
