import React, { useState } from "react";
import { Alert, Badge, Button, Modal, Spinner, Table } from "react-bootstrap";
import { getParkingEvidence } from "../../services/userServices";

const TicketsTable = ({ data, startIndex = 0 }) => {
  const tickets = data || [];
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [evidence, setEvidence] = useState(null);
  const [evidenceLoading, setEvidenceLoading] = useState(false);
  const [evidenceError, setEvidenceError] = useState("");
  const evidenceOpen = evidenceLoading || Boolean(selectedTicket);

  const closeEvidence = () => {
    if (evidenceLoading) return;
    setSelectedTicket(null);
    setEvidence(null);
    setEvidenceError("");
  };

  const openEvidence = async (ticket) => {
    setSelectedTicket(ticket);
    setEvidenceLoading(true);
    setEvidenceError("");
    setEvidence(null);
    try {
      const response = await getParkingEvidence(ticket.ref);
      if (response?.EC !== 1) throw new Error(response?.EM || "Chưa có minh chứng cho lượt gửi xe này.");
      setEvidence(response.DT);
    } catch (error) {
      setEvidenceError(error.response?.data?.EM || error.message || "Không tải được minh chứng.");
    } finally {
      setEvidenceLoading(false);
    }
  };

  const imageSections = [
    { title: "Lúc vào", images: evidence?.in },
    { title: "Lúc ra", images: evidence?.out },
  ];

  return (
    <div className="table-responsive">
      <Table hover className="align-middle mb-0 custom-history-table">
        <thead className="bg-light">
          <tr>
            <th className="ps-4 text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>STT</th>
            <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Biển số xe</th>
            <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Khu vực bãi đỗ</th>
            <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Thời gian vào</th>
            <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Thời gian ra</th>
            <th className="pe-4 text-end text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Chi phí</th>
            <th className="pe-4 text-center text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Chi tiết</th>
          </tr>
        </thead>
        <tbody>
          {tickets.length === 0 ? (
            <tr>
              <td colSpan="7" className="text-center py-5 text-muted">
                <i className="bi bi-inbox fs-2 d-block mb-2 text-secondary"></i>
                Chưa có dữ liệu lịch sử xe ra vào
              </td>
            </tr>
          ) : tickets.map((ticket, index) => {
            const isIn = ticket.checkOutTime === "Đang trong bãi" || !ticket.checkOutTime;
            return (
              <tr key={ticket.id || index} className="table-row-hover">
                <td className="ps-4 fw-semibold text-muted">{startIndex + index + 1}</td>
                <td><span className="plate-badge">{ticket.licensePlate}</span></td>
                <td><span className="fw-medium text-dark">{ticket.parkingLot}</span></td>
                <td><span className="text-body">{ticket.checkInTime}</span></td>
                <td>
                  {isIn ? (
                    <Badge bg="success" className="px-3 py-2 fw-semibold rounded-pill bg-opacity-10 text-success border border-success">
                      <i className="bi bi-geo-alt-fill me-1"></i>Đang trong bãi
                    </Badge>
                  ) : <span className="text-body fw-medium">{ticket.checkOutTime}</span>}
                </td>
                <td className="pe-4 text-end">
                  {String(ticket.price || "").includes("Gói") || String(ticket.price || "").includes("thành viên") || ticket.cost === 0 ? (
                    <Badge bg="success" className="px-3 py-2 fw-semibold rounded-pill bg-opacity-10 text-success border border-success">
                      <i className="bi bi-ticket-perforated-fill me-1"></i>{ticket.price}
                    </Badge>
                  ) : <span className="fw-bold text-primary">{ticket.price}</span>}
                </td>
                <td className="pe-4 text-center">
                  {ticket.ref ? (
                    <Button
                      size="sm"
                      variant="outline-primary"
                      className="rounded-circle"
                      aria-label={`Xem chi tiết lượt xe ${ticket.licensePlate}`}
                      title="Xem chi tiết và ảnh minh chứng"
                      onClick={() => openEvidence(ticket)}
                    >
                      <i className="bi bi-eye-fill" aria-hidden="true"></i>
                    </Button>
                  ) : <span className="text-muted small" title="Lượt cũ chưa có mã phiên minh chứng">—</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </Table>

      <Modal show={evidenceOpen} onHide={closeEvidence} size="lg" centered>
        <Modal.Header closeButton={!evidenceLoading}>
          <Modal.Title>Chi tiết lượt ra vào</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {evidenceLoading && <div className="text-center py-4"><Spinner animation="border" /><div className="mt-2">Đang tải ảnh minh chứng…</div></div>}
          {evidenceError && <Alert variant="warning" className="mb-0">{evidenceError}</Alert>}
          {selectedTicket && !evidenceLoading && !evidenceError && <>
            <div className="row g-3 mb-4">
              <div className="col-sm-6"><span className="text-muted">Biển số:</span> <strong>{selectedTicket.licensePlate}</strong></div>
              <div className="col-sm-6"><span className="text-muted">Bãi đỗ:</span> <strong>{selectedTicket.parkingLot}</strong></div>
              <div className="col-sm-6"><span className="text-muted">Thời gian vào:</span> <strong>{selectedTicket.checkInTime}</strong></div>
              <div className="col-sm-6"><span className="text-muted">Thời gian ra:</span> <strong>{selectedTicket.checkOutTime}</strong></div>
              <div className="col-sm-6"><span className="text-muted">Chi phí:</span> <strong>{selectedTicket.price}</strong></div>
              <div className="col-sm-6"><span className="text-muted">Trạng thái:</span> <strong>{evidence?.status || "Không rõ"}</strong></div>
            </div>
            <div className="small text-muted mb-3">Mã phiên minh chứng: <code>{evidence?.ref || selectedTicket.ref}</code></div>
            {imageSections.map(({ title, images }) => (
              <section key={title} className="mb-4">
                <h6 className="fw-bold">Ảnh {title.toLowerCase()}</h6>
                <div className="row g-3">
                  {[["Ảnh biển số", images?.plate], ["Ảnh khuôn mặt", images?.face]].map(([label, src]) => (
                    <div className="col-md-6" key={label}>
                      <div className="small text-secondary mb-1">{label}</div>
                      {src ? (
                        <a href={src} target="_blank" rel="noreferrer">
                          <img src={src} alt={`${label} ${title.toLowerCase()}`} className="img-fluid rounded border" />
                        </a>
                      ) : <div className="text-muted small border rounded p-3">Chưa có ảnh {title.toLowerCase()}</div>}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </>}
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default TicketsTable;
