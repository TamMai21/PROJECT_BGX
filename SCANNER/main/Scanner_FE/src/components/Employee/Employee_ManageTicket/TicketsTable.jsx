import React, { useState } from "react";
import { Table, Button, Badge, Modal, Alert } from "react-bootstrap";

const TicketsTable = ({ data, startIndex }) => {
  const [selectedTicket, setSelectedTicket] = useState(null);
  const tickets = data || [];

  return (
    <>
      <div className="table-responsive">
        <Table hover className="align-middle mb-0 custom-history-table">
          <thead className="bg-light">
            <tr>
              <th className="ps-4 text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>STT</th>
              <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Mã thẻ (RFID)</th>
              <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Biển số xe</th>
              <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Chủ xe</th>
              <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Mốc vào</th>
              <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Mốc ra</th>
              <th className="text-secondary text-uppercase fw-bold text-center" style={{ fontSize: "0.78rem" }}>Đối soát</th>
              <th className="text-end pe-4 text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Hành động</th>
            </tr>
          </thead>
          <tbody>
            {tickets.length === 0 ? (
              <tr>
                <td colSpan="8" className="text-center py-5 text-muted">
                  <i className="bi bi-inbox fs-2 d-block mb-2 text-secondary"></i>
                  Không tìm thấy dữ liệu lượt xe qua làn phù hợp
                </td>
              </tr>
            ) : (
              tickets.map((ticket, index) => {
                const isIn = ticket.checkOutTime === "Đang trong bãi";
                const isWarning = ticket.verificationStatus === "WARNING";

                return (
                  <tr key={index} className="table-row-hover">
                    <td className="ps-4 fw-semibold text-muted">{startIndex + index + 1}</td>
                    <td>
                      <span className="badge bg-light text-dark border font-monospace px-2 py-1 shadow-sm">
                        <i className="bi bi-upc-scan me-1 text-primary"></i>
                        {ticket.rfidCard || "N/A"}
                      </span>
                    </td>
                    <td>
                      <span className="plate-badge me-2">
                        {ticket.licensePlate}
                      </span>
                    </td>
                    <td>
                      <span className="fw-medium text-dark">{ticket.owner}</span>
                    </td>
                    <td>
                      <span className="text-body small">{ticket.checkInTime}</span>
                    </td>
                    <td>
                      {isIn ? (
                        <Badge bg="success" className="px-2 py-1 fw-semibold rounded-pill bg-opacity-10 text-success border border-success small">
                          <i className="bi bi-geo-alt-fill me-1"></i>
                          Đang trong bãi
                        </Badge>
                      ) : (
                        <span className="text-body small fw-medium">
                          {ticket.checkOutTime}
                        </span>
                      )}
                    </td>
                    <td className="text-center">
                      {isWarning ? (
                        <Badge
                          bg="warning"
                          className="px-2 py-1 fw-semibold rounded-pill bg-opacity-25 text-dark border border-warning d-inline-flex align-items-center gap-1 small"
                          title={ticket.verificationNote}
                        >
                          <i className="bi bi-exclamation-triangle-fill text-warning"></i>
                          Cảnh báo nghi vấn
                        </Badge>
                      ) : (
                        <Badge
                          bg="success"
                          className="px-2 py-1 fw-semibold rounded-pill bg-opacity-10 text-success border border-success d-inline-flex align-items-center gap-1 small"
                          title={ticket.verificationNote}
                        >
                          <i className="bi bi-shield-check text-success"></i>
                          Thành công
                        </Badge>
                      )}
                    </td>
                    <td className="text-end pe-4">
                      <Button
                        variant={isWarning ? "outline-warning" : "outline-primary"}
                        size="sm"
                        className="rounded-pill px-3 fw-semibold py-1 small"
                        onClick={() => setSelectedTicket(ticket)}
                      >
                        <i className={`bi ${isWarning ? "bi-shield-exclamation text-warning" : "bi-eye"} me-1`}></i>
                        {isWarning ? "Rà soát" : "Chi tiết"}
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </Table>
      </div>

      <TicketDetailModal
        ticket={selectedTicket}
        onClose={() => setSelectedTicket(null)}
      />
    </>
  );
};

const TicketDetailModal = ({ ticket, onClose }) => {
  if (!ticket) return null;
  const isIn = ticket.checkOutTime === "Đang trong bãi";
  const isWarning = ticket.verificationStatus === "WARNING";

  return (
    <Modal show={!!ticket} onHide={onClose} centered size="lg" className="modal-edit">
      <Modal.Header closeButton className="bg-light">
        <Modal.Title className="fw-bold fs-5 text-dark d-flex align-items-center gap-2">
          <i className="bi bi-card-heading text-primary"></i>
          Chi tiết phiếu xe & Biên bản đối soát qua làn
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="p-4">
        {/* Banner Biển số & Mã thẻ */}
        <div className="row g-3 mb-4">
          <div className="col-md-6">
            <div className="p-3 bg-light rounded-3 border text-center h-100 d-flex flex-column justify-content-center">
              <div className="text-muted small mb-1 fw-bold">BIỂN SỐ XE</div>
              <div className="fs-3 fw-extrabold text-primary font-monospace tracking-wider">
                {ticket.licensePlate}
              </div>
              <div className="mt-2">
                {isIn ? (
                  <Badge bg="success" className="px-3 py-1 fw-semibold rounded-pill bg-opacity-10 text-success border border-success">
                    Đang trong bãi
                  </Badge>
                ) : (
                  <Badge bg="secondary" className="px-3 py-1 fw-semibold rounded-pill bg-opacity-10 text-secondary border">
                    Đã ra ngoài
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <div className="col-md-6">
            <div className="p-3 bg-light rounded-3 border text-center h-100 d-flex flex-column justify-content-center">
              <div className="text-muted small mb-1 fw-bold">MÃ THẺ RFID QUA LÀN</div>
              <div className="fs-4 fw-bold text-dark font-monospace">
                <i className="bi bi-upc-scan text-primary me-2"></i>
                {ticket.rfidCard || "N/A"}
              </div>
              <div className="mt-2 text-muted small">
                Loại vé: <span className="fw-semibold text-dark">{ticket.packageName || (ticket.owner?.startsWith("GUEST") ? "Khách vãng lai" : "Thuê bao / Thẻ thành viên")}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Trạng thái đối soát chi tiết */}
        <div className="mb-4">
          {isWarning ? (
            <Alert variant="warning" className="border border-warning d-flex align-items-start gap-3 rounded-3 shadow-sm mb-0">
              <i className="bi bi-exclamation-triangle-fill fs-3 text-warning flex-shrink-0 mt-1"></i>
              <div>
                <h6 className="fw-bold mb-1 text-dark">
                  CẢNH BÁO NGHI VẤN ĐỐI SOÁT QUA LÀN
                </h6>
                <p className="mb-1 text-dark small">
                  {ticket.verificationNote || "Phát hiện chênh lệch giữa nhận diện AI và thẻ xe hoặc mốc thời gian bất thường."}
                </p>
                <div className="small text-muted fst-italic">
                  Khuyến nghị: Nhân viên trực cổng cần đối chiếu camera trước/sau và rà soát thẻ vật lý trước khi cho xe tiếp tục lưu thông.
                </div>
              </div>
            </Alert>
          ) : (
            <Alert variant="success" className="border border-success d-flex align-items-start gap-3 rounded-3 shadow-sm mb-0 bg-success-subtle">
              <i className="bi bi-shield-check fs-3 text-success flex-shrink-0 mt-1"></i>
              <div>
                <h6 className="fw-bold mb-1 text-success">
                  ĐỐI SOÁT QUA LÀN HỢP LỆ (THÀNH CÔNG)
                </h6>
                <p className="mb-0 text-success-emphasis small">
                  {ticket.verificationNote || "Mã thẻ RFID và nhận diện biển số trùng khớp 100%. Lượt qua làn an toàn và hợp lệ."}
                </p>
              </div>
            </Alert>
          )}
        </div>

        {/* Bảng thông tin chi tiết */}
        <div className="list-group list-group-flush border rounded-3 overflow-hidden">
          <div className="list-group-item d-flex justify-content-between py-2">
            <span className="text-muted fw-medium">Chủ xe / Mã sinh viên:</span>
            <span className="fw-bold text-dark">{ticket.owner}</span>
          </div>
          <div className="list-group-item d-flex justify-content-between py-2">
            <span className="text-muted fw-medium">Bãi đỗ quy định / Trạm trực:</span>
            <span className="fw-semibold text-dark">{ticket.parkingLot}</span>
          </div>
          <div className="list-group-item d-flex justify-content-between py-2">
            <span className="text-muted fw-medium">Mốc thời gian vào làn (Check-in):</span>
            <span className="fw-semibold text-dark font-monospace">{ticket.checkInTime}</span>
          </div>
          <div className="list-group-item d-flex justify-content-between py-2">
            <span className="text-muted fw-medium">Mốc thời gian ra làn (Check-out):</span>
            <span className="fw-semibold text-dark font-monospace">{ticket.checkOutTime}</span>
          </div>
          <div className="list-group-item d-flex justify-content-between py-2">
            <span className="text-muted fw-medium">Phương thức thanh toán:</span>
            <span className="fw-semibold text-dark">{ticket.paymentMethod || "Ví điện tử"}</span>
          </div>
          <div className="list-group-item d-flex justify-content-between py-2">
            <span className="text-muted fw-medium">Phí dịch vụ:</span>
            <span className="fw-bold text-primary">
              {ticket.cost !== undefined ? `${ticket.cost.toLocaleString("vi-VN")} đ` : "4.000 đ"}
            </span>
          </div>
        </div>
      </Modal.Body>
      <Modal.Footer className="border-top-0 pt-0 d-flex justify-content-between">
        <div className="text-muted small">
          Mã định danh lượt: <code className="text-secondary">{ticket.id}</code>
        </div>
        <Button variant="secondary" className="rounded-3 px-4 fw-semibold" onClick={onClose}>
          Đóng
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default TicketsTable;
