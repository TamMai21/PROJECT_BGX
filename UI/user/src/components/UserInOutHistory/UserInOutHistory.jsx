import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Button } from "react-bootstrap";
import "./ViewHistory.css";
import TicketsTable from "./TicketsTable";
import Pagination from "./Pagination";
import { toast } from "react-toastify";
import { findTicketInPeriodOfTime, getAllParkingLots, getAllTicketUser } from "../../services/userServices";
import { useSelector } from "react-redux";

const UserInOutHistory = (props) => {
    const user = useSelector(state => state.user);

    const [allTickets, setAllTickets] = useState([]);
    const [filteredTickets, setFilteredTickets] = useState([]);
    const [parkingLotList, setParkingLotList] = useState([]);
    const [parkingLotFilter, setParkingLotFilter] = useState("ALL");
    const [dateFromFilter, setDateFromFilter] = useState("");
    const [dateToFilter, setDateToFilter] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [ticketsPerPage] = useState(6);
    const [loading, setLoading] = useState(false);

    // 1. Fetch All User Tickets
    const fetchTickets = async () => {
        setLoading(true);
        try {
            const response = await getAllTicketUser(user);
            if (response && response.data) {
                setAllTickets(response.data);
                setFilteredTickets(response.data);
            }
        } catch (error) {
            console.error("Error at fetchTickets in ViewHistory:", error);
        } finally {
            setLoading(false);
        }
    };

    // 2. Fetch Dynamic Parking Lots List from DB
    const fetchAllParkingLots = async () => {
        try {
            let response = await getAllParkingLots();
            if (response && response.ok) {
                setParkingLotList(response.data || []);
            }
        } catch (err) {
            console.error("Error fetching parking lots:", err);
        }
    };

    useEffect(() => {
        fetchTickets();
        fetchAllParkingLots();
    }, []);

    // 3. Dynamic Filtering (Auto update on selection change)
    useEffect(() => {
        let filtered = [...allTickets];

        // Filter by Parking Lot ID if not "ALL"
        if (parkingLotFilter && parkingLotFilter !== "ALL") {
            filtered = filtered.filter(ticket => {
                const id = ticket.parkingLotId 
                    || ticket.ParkingLot?.parkingLotId 
                    || ticket.ParkingLot?.id;
                return String(id) === String(parkingLotFilter);
            });
        }

        // Filter by Date From
        if (dateFromFilter) {
            const fromDate = new Date(dateFromFilter);
            fromDate.setHours(0, 0, 0, 0);
            filtered = filtered.filter(ticket => {
                const ticketDate = new Date(ticket.createdAt || ticket.timeIn);
                return ticketDate >= fromDate;
            });
        }

        // Filter by Date To
        if (dateToFilter) {
            const toDate = new Date(dateToFilter);
            toDate.setHours(23, 59, 59, 999);
            filtered = filtered.filter(ticket => {
                const ticketDate = new Date(ticket.createdAt || ticket.timeIn);
                return ticketDate <= toDate;
            });
        }

        setFilteredTickets(filtered);
        setCurrentPage(1);
    }, [allTickets, parkingLotFilter, dateFromFilter, dateToFilter]);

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
            ref: ticket.ref || detail?.ref || null,
            licensePlate: plate,
            parkingLot: ticket.parkingLotName || ticket.ParkingLot?.description || detail?.parkingLotName || "Bãi đỗ chính",
            checkInTime: inTime ? new Date(inTime).toLocaleString('vi-VN') : "-",
            checkOutTime: outTime ? new Date(outTime).toLocaleString('vi-VN') : "Đang trong bãi",
            price: ticket.price ? `${typeof ticket.price === 'number' ? ticket.price.toLocaleString('vi-VN') : ticket.price} đ` : "Miễn phí",
            isManual: Boolean(ticket.isManual || detail?.isManual || ticket.entryMethod === "MANUAL" || detail?.entryMethod === "MANUAL" || String(ticket.ref || detail?.ref || "").startsWith("MANUAL_")),
            entryMethod: ticket.entryMethod || detail?.entryMethod || "RFID",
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

    const handleSearch = async () => {
        if ((dateFromFilter && !dateToFilter) || (!dateFromFilter && dateToFilter)) {
            toast.error("Vui lòng chọn đầy đủ Từ ngày và Đến ngày để lọc");
            return;
        }

        setLoading(true);
        try {
            let response = await findTicketInPeriodOfTime({ dateFromFilter, dateToFilter, user, parkingLotFilter });
            if (response && response.data) {
                setFilteredTickets(response.data);
                setCurrentPage(1);
            }
        } catch (error) {
            console.error("Error at findTicketInPeriodOfTime:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setParkingLotFilter("ALL");
        setDateFromFilter("");
        setDateToFilter("");
        fetchTickets();
    };

    return (
        <div className="user-inout-history-page py-4">
            <Helmet>
                <title>SmartPark - Lịch Sử Xe Ra Vào</title>
            </Helmet>

            <div className="container">
                {/* Header Card */}
                <div className="page-header-card mb-4 p-4 rounded-4 shadow-sm bg-white border d-flex justify-content-between align-items-center flex-wrap gap-3">
                    <div>
                        <h3 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                            <i className="bi bi-clock-history text-primary"></i>
                            Lịch sử xe ra vào của tôi
                        </h3>
                        <p className="text-muted mb-0 small">
                            Theo dõi thời gian ra/vào bãi và chi phí dịch vụ gửi xe của cá nhân
                        </p>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                        <span className="badge bg-primary-subtle text-primary px-3 py-2 rounded-pill fw-semibold">
                            Hiển thị: {filteredTickets.length} / {allTickets.length} phiếu
                        </span>
                    </div>
                </div>

                {/* Main Filter & Table Card */}
                <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
                    {/* Dynamic Filter Section */}
                    <div className="card-header bg-white border-bottom p-3 p-md-4">
                        <div className="row g-3 align-items-end">
                            <div className="col-12 col-md-4">
                                <label className="form-label text-secondary fw-semibold small mb-1">Khu vực bãi xe:</label>
                                <select
                                    className="form-select bg-light"
                                    value={parkingLotFilter}
                                    onChange={(e) => setParkingLotFilter(e.target.value)}
                                >
                                    <option value="ALL">-- Tất cả khu vực bãi xe --</option>
                                    {parkingLotList && parkingLotList.length > 0 && (
                                        parkingLotList.map((item, index) => (
                                            <option key={index} value={item.parkingLotId}>
                                                {item.description} - {item.parkingLotName}
                                            </option>
                                        ))
                                    )}
                                </select>
                            </div>

                            <div className="col-6 col-md-3">
                                <label className="form-label text-secondary fw-semibold small mb-1">Từ ngày:</label>
                                <input
                                    type="date"
                                    className="form-control bg-light"
                                    value={dateFromFilter}
                                    onChange={(e) => setDateFromFilter(e.target.value)}
                                    max={new Date().toISOString().split("T")[0]}
                                />
                            </div>

                            <div className="col-6 col-md-3">
                                <label className="form-label text-secondary fw-semibold small mb-1">Đến ngày:</label>
                                <input
                                    type="date"
                                    className="form-control bg-light"
                                    value={dateToFilter}
                                    onChange={(e) => setDateToFilter(e.target.value)}
                                    max={new Date().toISOString().split("T")[0]}
                                />
                            </div>

                            <div className="col-12 col-md-2 d-flex gap-2">
                                <Button
                                    variant="primary"
                                    className="w-100 fw-semibold d-flex align-items-center justify-content-center gap-1"
                                    onClick={handleSearch}
                                >
                                    <i className="bi bi-funnel-fill"></i>
                                    Lọc
                                </Button>
                                {(parkingLotFilter !== "ALL" || dateFromFilter || dateToFilter) && (
                                    <Button
                                        variant="light"
                                        className="border text-secondary"
                                        onClick={handleReset}
                                        title="Đặt lại bộ lọc"
                                    >
                                        <i className="bi bi-arrow-counterclockwise"></i>
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Table Body */}
                    <div className="card-body p-0">
                        {loading ? (
                            <div className="text-center py-5">
                                <div className="spinner-border text-primary" role="status"></div>
                                <div className="text-muted mt-2 small">Đang tải dữ liệu...</div>
                            </div>
                        ) : (
                            <TicketsTable data={currentTickets} startIndex={indexOfFirstTicket} />
                        )}
                    </div>

                    {/* Footer Pagination */}
                    <div className="card-footer bg-white border-top p-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
                        <div className="text-muted small">
                            Hiển thị <b>{currentTickets.length}</b> / <b>{formattedTickets.length}</b> phiếu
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
    );
};

export default UserInOutHistory;
