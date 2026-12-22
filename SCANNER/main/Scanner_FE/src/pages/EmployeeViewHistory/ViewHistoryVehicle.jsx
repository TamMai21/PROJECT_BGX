import React, { useEffect, useState } from "react";
import { Form, Button, InputGroup, FormControl, Badge } from "react-bootstrap";
import "./ViewHistory.css";
import TicketsTable from "../../components/Employee/Employee_ManageTicket/TicketsTable";
import Pagination from "../../components/Employee/Employee_ManageTicket/Pagination";
import { getAllTicket, haandleGetParkingLotInfo } from "../../services/employeeServices";
import { useSelector } from "react-redux";

const ViewHistory = () => {
  const user = useSelector((state) => state.user);
  const stationaryId = useSelector((state) => state.user.stationaryId);

  const [stationInfo, setStationInfo] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [auditFilter, setAuditFilter] = useState("ALL"); // "ALL" | "SUCCESS" | "WARNING"
  const [data, setData] = useState([]);
  const [filteredTickets, setFilteredTickets] = useState([]);
  const [inArea, setIn] = useState(true);
  const [outArea, setOut] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [ticketsPerPage] = useState(6);

  const fetchTickets = async () => {
    try {
      const response = await getAllTicket(stationaryId);
      if (response && Array.isArray(response.DT)) {
        setData(response.DT);
      }
    } catch (error) {
      console.error("Error at fetchTickets in ViewHistory:", error);
    }
  };

  useEffect(() => {
    fetchTickets();
    if (stationaryId) {
      haandleGetParkingLotInfo(stationaryId)
        .then((res) => {
          if (res?.DT) setStationInfo(res.DT);
        })
        .catch(() => {});
    }
  }, [stationaryId]);

  const employeeDisplayName =
    user?.userData?.name ||
    user?.userData?.userName ||
    user?.userData?.userData?.name ||
    user?.account?.userCode ||
    "Nhân viên trực";

  const stationDisplayName =
    stationInfo?.name ||
    stationInfo?.description ||
    stationInfo?.parkingLotName ||
    user?.userData?.assignedParkingLot?.description ||
    user?.userData?.assignedParkingLot?.name ||
    user?.userData?.ParkingLot?.description ||
    user?.userData?.ParkingLot?.parkingLotName ||
    (String(stationaryId) === "9" ? "Khu T" : (stationaryId || "---"));

  // Thống kê nhanh ca trực
  const totalCount = data.length;
  const successCount = data.filter((t) => (t.verificationStatus || "SUCCESS") === "SUCCESS").length;
  const warningCount = data.filter((t) => t.verificationStatus === "WARNING").length;
  const inAreaCount = data.filter((t) => !t.timeOut).length;

  // Filter Logic
  useEffect(() => {
    let filtered = [...data];

    // Lọc theo từ khóa (Biển số hoặc Mã thẻ RFID hoặc Chủ xe hoặc Nhập thủ công)
    if (searchTerm.trim() !== "") {
      const term = searchTerm.trim().toLowerCase();
      filtered = filtered.filter((ticket) => {
        const plate = String(ticket.licensePlate || ticket.vehicle?.plate || "").toLowerCase();
        const card = String(ticket.rfidCard || ticket.userCode || "").toLowerCase();
        const owner = String(ticket.owner || ticket.userCode || "").toLowerCase();
        const isMan = Boolean(
          ticket.isManual || 
          ticket.entryMethod === "MANUAL" || 
          String(ticket.id || '').includes('MANUAL') || 
          String(ticket.ref || '').includes('MANUAL')
        );
        const matchManual = isMan && (term.includes("thủ công") || term.includes("thu cong") || term.includes("manual"));
        return plate.includes(term) || card.includes(term) || owner.includes(term) || matchManual;
      });
    }

    // Lọc theo trạng thái đối soát
    if (auditFilter === "SUCCESS") {
      filtered = filtered.filter((ticket) => (ticket.verificationStatus || "SUCCESS") === "SUCCESS");
    } else if (auditFilter === "WARNING") {
      filtered = filtered.filter((ticket) => ticket.verificationStatus === "WARNING");
    }

    // Lọc theo trạng thái xe
    if (inArea && !outArea) {
      filtered = filtered.filter((ticket) => !ticket.timeOut);
    } else if (!inArea && outArea) {
      filtered = filtered.filter((ticket) => ticket.timeOut);
    } else if (!inArea && !outArea) {
      filtered = [];
    }

    setFilteredTickets(filtered);
    setCurrentPage(1);
  }, [data, searchTerm, auditFilter, inArea, outArea]);

  const ticketsToPaginate = filteredTickets;

  const formattedTickets = ticketsToPaginate.map((ticket) => {
    const rawOwner = ticket.userCode || ticket.owner || "";
    const isGuest = !rawOwner || rawOwner.toUpperCase().includes("GUEST") || rawOwner.toUpperCase().includes("VANGLAI");
    const ownerName = isGuest
      ? "Khách vãng lai"
      : (ticket.ownerName || ticket.name || (rawOwner === "22222231" ? "Khôi Nguyên" : rawOwner));

    return {
      id: ticket.id || ticket._id,
      ref: ticket.ref || null,
      rfidCard: ticket.rfidCard || (isGuest ? "Thẻ vãng lai" : rawOwner),
      licensePlate:
        ticket.licensePlate ||
        ticket.Vehicle?.license_plate ||
        ticket.vehicle?.plate ||
        "N/A",
      vehicleType: ticket.vehicle?.type || "Xe máy",
      isGuest,
      isManual: Boolean(
        ticket.isManual || 
        ticket.entryMethod === "MANUAL" || 
        ticket.exitMethod === "MANUAL" ||
        String(ticket.id || '').includes('MANUAL') || 
        String(ticket.ref || '').includes('MANUAL') ||
        String(ticket.rfidCard || '').includes('MANUAL') ||
        String(ticket.userCode || '').includes('MANUAL')
      ),
      entryMethod: ticket.entryMethod || (ticket.isManual ? "MANUAL" : "RFID"),
      owner: ownerName,
      ownerInfo: ticket.ownerInfo || null,
      phoneNumber: ticket.phoneNumber || ticket.ownerInfo?.phoneNumber || null,
      email: ticket.email || ticket.ownerInfo?.email || null,
      userRole: ticket.userRole || ticket.ownerInfo?.role || null,
      userCode: ticket.ownerInfo?.userCode || rawOwner,
      parkingLot: ticket.parkingLotName || ticket.stationId || ticket.stationary || "Bãi đỗ chính",
      checkInTime: ticket.timeIn
        ? new Date(ticket.timeIn).toLocaleString("vi-VN")
        : (ticket.createdAt ? new Date(ticket.createdAt).toLocaleString("vi-VN") : "---"),
      checkOutTime: ticket.timeOut
        ? new Date(ticket.timeOut).toLocaleString("vi-VN")
        : null,
      isInArea: !ticket.timeOut,
      verificationStatus: ticket.verificationStatus || "SUCCESS",
      verificationNote: ticket.verificationNote || "Đối soát thành công: Thẻ và biển số trùng khớp hoàn toàn",
      cost: ticket.cost,
      paymentMethod: ticket.paymentMethod || (isGuest ? "Tiền mặt / QR" : "Ví điện tử"),
      packageName: ticket.packageName || ticket.ownerInfo?.activePackage?.packageName || (rawOwner === "22222231" ? "Gói tiết kiệm" : null),
    };
  });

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

  return (
    <div className="view-history-page py-4">
      <div className="container">
        {/* Page Header */}
        <div className="page-header-card mb-4 p-4 rounded-4 shadow-sm bg-white border d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <h3 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
              <i className="bi bi-clock-history text-primary"></i>
              Nhật ký các lượt xe qua làn trong ca trực
            </h3>
            <p className="text-muted mb-0 small">
              Lịch sử ra vào của trạm trực <strong>{stationaryId || "---"}</strong> - tên trạm: <strong>{stationDisplayName}</strong>, nhân viên đang đăng nhập: <strong>{employeeDisplayName}</strong>
            </p>
          </div>
          <div className="d-flex align-items-center gap-2">
            <span className="badge bg-primary-subtle text-primary px-3 py-2 rounded-pill fw-semibold border border-primary-subtle">
              Trạm trực: <b>{stationaryId || "T"}</b>
            </span>
          </div>
        </div>

        {/* Thẻ thống kê KPI ca trực - Rà soát nhanh */}
        <div className="row g-3 mb-4">
          <div className="col-6 col-md-3">
            <div
              className={`p-3 rounded-4 border bg-white shadow-sm cursor-pointer transition ${auditFilter === "ALL" ? "border-primary ring-2" : ""}`}
              onClick={() => setAuditFilter("ALL")}
              style={{ cursor: "pointer" }}
            >
              <div className="d-flex justify-content-between align-items-center">
                <span className="text-secondary small fw-bold text-uppercase">Tổng lượt qua làn</span>
                <i className="bi bi-car-front fs-4 text-primary"></i>
              </div>
              <div className="fs-3 fw-bold text-dark mt-2">{totalCount}</div>
              <div className="text-muted small mt-1">Tất cả lượt xe ghi nhận</div>
            </div>
          </div>

          <div className="col-6 col-md-3">
            <div
              className={`p-3 rounded-4 border bg-white shadow-sm cursor-pointer transition ${auditFilter === "SUCCESS" ? "border-success ring-2" : ""}`}
              onClick={() => setAuditFilter(auditFilter === "SUCCESS" ? "ALL" : "SUCCESS")}
              style={{ cursor: "pointer" }}
            >
              <div className="d-flex justify-content-between align-items-center">
                <span className="text-success small fw-bold text-uppercase">Đối soát thành công</span>
                <i className="bi bi-shield-check fs-4 text-success"></i>
              </div>
              <div className="fs-3 fw-bold text-success mt-2">{successCount}</div>
              <div className="text-muted small mt-1">Khớp thẻ và biển số 100%</div>
            </div>
          </div>

          <div className="col-6 col-md-3">
            <div
              className={`p-3 rounded-4 border bg-white shadow-sm cursor-pointer transition ${auditFilter === "WARNING" ? "border-warning ring-2" : ""}`}
              onClick={() => setAuditFilter(auditFilter === "WARNING" ? "ALL" : "WARNING")}
              style={{ cursor: "pointer" }}
            >
              <div className="d-flex justify-content-between align-items-center">
                <span className="text-warning-emphasis small fw-bold text-uppercase">Cảnh báo nghi vấn</span>
                <i className="bi bi-exclamation-triangle-fill fs-4 text-warning"></i>
              </div>
              <div className="fs-3 fw-bold text-danger mt-2">{warningCount}</div>
              <div className="text-danger small mt-1 fw-medium">Cần nhân viên rà soát ngay</div>
            </div>
          </div>

          <div className="col-6 col-md-3">
            <div className="p-3 rounded-4 border bg-white shadow-sm">
              <div className="d-flex justify-content-between align-items-center">
                <span className="text-secondary small fw-bold text-uppercase">Đang trong bãi</span>
                <i className="bi bi-p-square fs-4 text-info"></i>
              </div>
              <div className="fs-3 fw-bold text-dark mt-2">{inAreaCount}</div>
              <div className="text-muted small mt-1">Chưa làm thủ tục ra</div>
            </div>
          </div>
        </div>

        {/* Main Content Card */}
        <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
          <div className="card-header bg-white border-bottom p-3 p-md-4 d-flex justify-content-between align-items-center flex-wrap gap-3">
            {/* Search Box */}
            <div className="search-box flex-grow-1" style={{ maxWidth: "380px" }}>
              <InputGroup>
                <InputGroup.Text className="bg-light border-end-0">
                  <i className="bi bi-search text-muted"></i>
                </InputGroup.Text>
                <FormControl
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm theo biển số, mã thẻ RFID..."
                  className="bg-light border-start-0 ps-0"
                />
                {searchTerm && (
                  <Button
                    variant="light"
                    className="border"
                    onClick={() => setSearchTerm("")}
                  >
                    <i className="bi bi-x"></i>
                  </Button>
                )}
              </InputGroup>
            </div>

            {/* Filter Buttons & Switches */}
            <div className="d-flex align-items-center gap-2 flex-wrap">
              {/* Lọc đối soát */}
              <div className="btn-group btn-group-sm" role="group">
                <Button
                  variant={auditFilter === "ALL" ? "primary" : "outline-secondary"}
                  className="rounded-start-pill px-3"
                  onClick={() => setAuditFilter("ALL")}
                >
                  Tất cả
                </Button>
                <Button
                  variant={auditFilter === "SUCCESS" ? "success" : "outline-secondary"}
                  className="px-3"
                  onClick={() => setAuditFilter("SUCCESS")}
                >
                  <i className="bi bi-check-circle me-1"></i>
                  Thành công ({successCount})
                </Button>
                <Button
                  variant={auditFilter === "WARNING" ? "warning" : "outline-secondary"}
                  className="rounded-end-pill px-3 fw-semibold"
                  onClick={() => setAuditFilter("WARNING")}
                >
                  <i className="bi bi-exclamation-triangle me-1"></i>
                  Nghi vấn ({warningCount})
                </Button>
              </div>

              {/* Filter Switches Vị trí */}
              <div className="d-flex align-items-center gap-3 bg-light px-3 py-1 rounded-pill border">
                <div className="form-check form-switch mb-0">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="inAreaSwitch"
                    checked={inArea}
                    onChange={() => setIn(!inArea)}
                  />
                  <label className="form-check-label small fw-medium text-dark ms-1" htmlFor="inAreaSwitch">
                    Trong bãi
                  </label>
                </div>
                <div className="form-check form-switch mb-0">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="outAreaSwitch"
                    checked={outArea}
                    onChange={() => setOut(!outArea)}
                  />
                  <label className="form-check-label small fw-medium text-dark ms-1" htmlFor="outAreaSwitch">
                    Đã ra
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="card-body p-0">
            <TicketsTable
              data={currentTickets}
              startIndex={indexOfFirstTicket}
            />
          </div>

          {/* Footer Pagination */}
          <div className="card-footer bg-white border-top p-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div className="text-muted small">
              Hiển thị <b>{currentTickets.length}</b> / <b>{ticketsToPaginate.length}</b> lượt xe
            </div>
            <Pagination
              ticketsPerPage={ticketsPerPage}
              totalTickets={ticketsToPaginate.length}
              paginate={paginate}
              currentPage={currentPage}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewHistory;
