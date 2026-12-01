import React, { useState } from "react";
import { Alert, Badge, Button, Modal, Spinner, Table } from "react-bootstrap";
import { getParkingEvidence } from "../../services/userServices";

// Chuẩn hóa và format biển số xe đẹp như biển thực tế (12b116888 -> 12B1-168.88)
const formatLicensePlate = (plate) => {
  if (!plate || plate === "N/A") return "N/A";
  const clean = String(plate).trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (/^[0-9]{2}[A-Z][0-9A-Z]?[0-9]{5}$/.test(clean)) {
    const head = clean.slice(0, 4);
    const tail1 = clean.slice(4, 7);
    const tail2 = clean.slice(7);
    return `${head}-${tail1}.${tail2}`;
  }
  if (/^[0-9]{2}[A-Z][0-9A-Z]?[0-9]{4}$/.test(clean)) {
    const head = clean.slice(0, 4);
    const tail = clean.slice(4);
    return `${head}-${tail}`;
  }
  return clean;
};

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
    setEvidenceError("");
    setEvidence(null);
    if (!ticket.ref) {
      setEvidenceError("Lượt gửi xe này chưa có mã ref liên kết với session ảnh. Các lượt lịch sử cũ chưa được lưu ref sẽ không truy xuất được ảnh minh chứng.");
      return;
    }
    setEvidenceLoading(true);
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
                <td>
                  <div className="d-flex flex-column align-items-center" style={{ minWidth: "140px", gap: "6px" }}>
                    <span className="license-plate-badge">
                      <i className="bi bi-car-front-fill"></i>
                      <span>{formatLicensePlate(ticket.licensePlate)}</span>
                    </span>
                    {Boolean(ticket.isManual || ticket.entryMethod === "MANUAL" || String(ticket.ref || "").startsWith("MANUAL_")) && (
                      <span className="badge-manual-subtle" title="Lượt xe được nhân viên nhập biển số thủ công">
                        <i className="bi bi-pencil-fill"></i>
                        <span>Nhập thủ công</span>
                      </span>
                    )}
                  </div>
                </td>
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
                <td className="pe-4 text-center" style={{ whiteSpace: "nowrap" }}>
                  <button
                    type="button"
                    className="btn-evidence-action"
                    onClick={() => openEvidence(ticket)}
                    title={ticket.ref ? "Xem chi tiết và ảnh đối soát" : "Xem chi tiết phiên gửi xe"}
                  >
                    <i className="bi bi-eye"></i>
                    <span>Chi tiết</span>
                  </button>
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
          {selectedTicket && !evidenceLoading && <>
            <div className="row g-3 mb-4">
              <div className="col-sm-6 d-flex align-items-center gap-2 flex-wrap">
                <span className="text-muted">Biển số:</span>
                <span className="license-plate-badge" style={{ fontSize: "0.95rem", padding: "4px 10px", gap: "6px" }}>
                  <i className="bi bi-car-front-fill"></i>
                  <span>{formatLicensePlate(selectedTicket.licensePlate)}</span>
                </span>
                {Boolean(selectedTicket.isManual || selectedTicket.entryMethod === "MANUAL" || String(selectedTicket.ref || "").startsWith("MANUAL_")) && (
                  <span className="badge-manual-subtle" style={{ marginTop: 0 }}>
                    <i className="bi bi-pencil-fill"></i>
                    <span>Nhập thủ công</span>
                  </span>
                )}
              </div>
              <div className="col-sm-6"><span className="text-muted">Bãi đỗ:</span> <strong>{selectedTicket.parkingLot}</strong></div>
              <div className="col-sm-6"><span className="text-muted">Thời gian vào:</span> <strong>{selectedTicket.checkInTime}</strong></div>
              <div className="col-sm-6"><span className="text-muted">Thời gian ra:</span> <strong>{selectedTicket.checkOutTime}</strong></div>
              <div className="col-sm-6"><span className="text-muted">Chi phí:</span> <strong>{selectedTicket.price}</strong></div>
            </div>
            {selectedTicket.ref && <div className="small text-muted mb-3">Mã phiên minh chứng: <code>{evidence?.ref || selectedTicket.ref}</code></div>}
            {evidence && imageSections.map(({ title, images }) => (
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
