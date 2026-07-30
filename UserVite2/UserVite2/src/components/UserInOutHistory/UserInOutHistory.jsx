
import React, { useContext, useEffect, useState } from "react";
import Footer from "../Footer/Footer";
import { Helmet } from "react-helmet-async";
import { Form, Button } from "react-bootstrap";
import parkingBackgroundCartoon from "../../resource/img/parkingBackgroundCartoon.jpg";
import "./ViewHistory.css";
import TicketsTable from "./TicketsTable";
import Pagination from "../Employee/Employee_ManageTicket/Pagination";
import { UserContext } from '../../context/UserContext';
import { toast } from "react-toastify";
import { findTicketInPeriodOfTime, getAllParkingLots, getAllTicketUser } from "../../services/userServices"
import { useSelector } from "react-redux";
const UserInOutHistory = (props) => {

    // const { user } = useContext(UserContext);
    const user = useSelector(state => state.user)

    const [parkingLotFilter, setParkingLotFilter] = useState(1)
    const [parkingLot, setParkingLot] = useState({})
    const [dateFromFilter, setDateFromFilter] = useState("")
    const [dateToFilter, setDateToFilter] = useState("");
    const [data, setData] = useState(null);
    const [filteredTickets, setFilteredTickets] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [ticketsPerPage] = useState(5);

    // Thông tin về nhân viên và bãi giữ xe được giao
    // const [employeeData, setEmployeeData] = useState(null);
    // const handleGetInforEmployee = async () => {
    //     try {
    //         // In ra userCode
    //         // console.log("User code:", user.userData.userData.userCode);
    //         const response1 = await getEmployee(user.userData.userData.userCode);
    //         setEmployeeData(response1);
    //     } catch (error) {
    //         console.error("Error fetching employee data 1:", error);
    //     }
    // };

    // Lấy thông tất cả phiếu gửi
    const fetchTickets = async () => {
        try {
            let userCode = user.userData.userData.userCode;
            const response = await getAllTicketUser(user);
            // console.log("response ticket:", response);
            response.DT.map((item, index) => {
                // console.log('item', index, item.price);
            })
            // setData(response);
            setFilteredTickets(response.DT)
            //handleGetInforEmployee();
        } catch (error) {
            console.error("Error at fetchTickets in ViewHistory:", error);
        }
    };

    const fetchAllParkingLots = async () => {
        let response = await getAllParkingLots()
        if (response && +response.EC === 1) {
            // console.log('pakinglot: ', response.DT);
            setParkingLot(response.DT)
        }
    }

    // useEffect(() => {
    //     if (data) {
    //         let combinedTickets = data.DT.combinedTickets;
    //         let mongoTickets = data.DT.mongoTickets;
    //         let newFilteredTickets = [];

    //         if (inArea && outArea) {
    //             newFilteredTickets = [
    //                 ...combinedTickets,
    //                 ...mongoTickets,
    //             ];
    //         } else if (inArea) {
    //             newFilteredTickets = [
    //                 ...combinedTickets.filter(ticket => ticket.createdAt === ticket.updatedAt),
    //                 ...mongoTickets.filter(ticket => ticket.createdAt === ticket.updatedAt),
    //             ];
    //         } else if (outArea) {
    //             newFilteredTickets = [
    //                 ...combinedTickets.filter(ticket => ticket.createdAt !== ticket.updatedAt),
    //                 ...mongoTickets.filter(ticket => ticket.createdAt !== ticket.updatedAt),
    //             ];
    //         } else {
    //             toast.warning("Không có phiếu gửi nào");
    //         }

    //         setFilteredTickets(newFilteredTickets);
    //     }
    // }, [inArea, outArea, data]);

    useEffect(() => {
        // console.log('run here1');
        fetchTickets();
        fetchAllParkingLots()
    }, []);


    const formattedTickets = filteredTickets.map(ticket => {
        const detail = ticket.detailInOut && Array.isArray(ticket.detailInOut) && ticket.detailInOut.length > 0 
            ? ticket.detailInOut[ticket.detailInOut.length - 1] 
            : null;

        const plate = ticket.licensePlate 
            || ticket.vehicle?.plate 
            || ticket.Vehicle?.license_plate 
            || detail?.vehicle?.plate 
            || "N/A";

        const inTime = ticket.timeIn || detail?.timeIn || ticket.createdAt;
        const outTime = ticket.timeOut || detail?.timeOut || (ticket.type === "OUT" ? ticket.updatedAt : null);

        return {
            id: ticket.id || ticket._id,
            licensePlate: plate,
            parkingLot: ticket.parkingLotName || ticket.ParkingLot?.description || detail?.parkingLotName || "Bãi đỗ chính",
            checkInTime: inTime ? new Date(inTime).toLocaleString('vi-VN') : "-",
            checkOutTime: outTime ? new Date(outTime).toLocaleString('vi-VN') : "Đang trong bãi",
            price: ticket.price ? `${typeof ticket.price === 'number' ? ticket.price.toLocaleString('vi-VN') : ticket.price} đ` : "Miễn phí"
        };
    });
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


    // const findTicketInOnePeriodOfTime = async (dateFromFilter, dateToFilter) => {
    //     try {
    //         let response = await findTicketInPeriodOfTime(dateFromFilter, dateToFilter)
    //     } catch (error) {
    //         console.error("Error at fetchTickets in ViewHistory:", error);
    //     }
    // };



    const handleSearch = async () => {


        if ((dateFromFilter && !dateToFilter) || (!dateFromFilter && dateToFilter)) {
            toast.error("Hãy nhập đầy đủ ngày để lọc")
            return;
        }

        // console.log('DateFrom: ', dateFromFilter, "DateTo: ", dateToFilter, 'place to find: ', parkingLotFilter);
        let response = await findTicketInPeriodOfTime({ dateFromFilter, dateToFilter, user, parkingLotFilter })
        // console.log('response: ', response.DT);
        setFilteredTickets(response.DT)
        // if (licensePlate === "") {
        //     toast.warning("Vui lòng nhập mã phiếu gửi");
        //     return;
        // } else if (inArea && outArea) {
        //     findTicketByLicensePlate(licensePlate);
        // } else if (inArea) {
        //     findTicketByLicensePlateInArea(licensePlate);
        // } else if (outArea) {
        //     findTicketByLicensePlateOutArea(licensePlate);
        // } else {
        //     setData(null);
        //     toast.warning("Không có phiếu gửi nào");
        //     return;
        // }
    };

    return (
        <>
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
                                                    <div className="col-4">
                                                        <h2>
                                                            Lịch sử ra vào<b> gần đây</b>
                                                        </h2>
                                                    </div>
                                                    <div className="col-8">
                                                        <div style={{ width: "100%", padding: "0% 1%" }}>
                                                            <div className="form-group d-flex justify-content-evenly">
                                                                <select
                                                                    className='form-control form-select' onChange={(event) => { setParkingLotFilter(event.target.value) }}>
                                                                    {parkingLot.length > 0 &&
                                                                        parkingLot.map((item, index) => {
                                                                            return (
                                                                                <option key={`group-${index}`} value={item.parkingLotId}>{item.description} - {item.parkingLotName}</option>
                                                                            )
                                                                        })
                                                                    }
                                                                </select>
                                                                <label style={{ padding: "1%" }}>Từ ngày</label>
                                                                <input
                                                                    type="date"
                                                                    // name="findUserById"
                                                                    // id="findUserById"
                                                                    //value={licensePlate}
                                                                    onChange={(e) =>
                                                                        setDateFromFilter(e.target.value)
                                                                    }
                                                                    placeholder="Từ ngày"
                                                                    style={{ padding: "1%" }}
                                                                    max={new Date().toISOString().split("T")[0]}
                                                                />
                                                                <label style={{ padding: "1%" }}>Đến ngày</label>
                                                                <input
                                                                    type="date"
                                                                    // name="findUserById"
                                                                    // id="findUserById"
                                                                    //value={licensePlate}
                                                                    onChange={(e) =>
                                                                        setDateToFilter(e.target.value)
                                                                    }
                                                                    placeholder="Đến ngày"
                                                                    style={{ padding: "1%" }}
                                                                    max={new Date().toISOString().split("T")[0]}
                                                                />
                                                                <Button
                                                                    className="btn btn-primary"
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        handleSearch();
                                                                    }}
                                                                    style={{ marginLeft: "0", padding: "2%" }}
                                                                >
                                                                    Lọc
                                                                </Button>
                                                            </div>
                                                        </div>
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
        </>
    );
}

export default UserInOutHistory;