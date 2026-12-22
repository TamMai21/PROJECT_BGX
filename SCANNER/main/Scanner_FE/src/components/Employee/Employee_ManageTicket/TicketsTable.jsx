import React, { useState } from "react";
import { Alert, Button, Modal, Spinner, Table, OverlayTrigger, Tooltip } from "react-bootstrap";
import { getParkingEvidence } from "../../../services/employeeServices";

// Hàm chuẩn hóa và format biển số xe đẹp như biển thực tế
const formatLicensePlate = (plate) => {
  if (!plate || plate === "N/A") return "N/A";
  const clean = String(plate).trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  // Ví dụ: 12B116888 -> 12B1-168.88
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

// Hàm rút gọn mã ID để không vỡ bảng
const shortenId = (id) => {
  if (!id) return "---";
  const str = String(id);
  if (str.length <= 12) return str;
  return `${str.slice(0, 7)}...${str.slice(-6)}`;
};

const TicketsTable = ({ data }) => {
  const [evidence, setEvidence] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [loadingEvidence, setLoadingEvidence] = useState(false);
  const [evidenceError, setEvidenceError] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  const copyToClipboard = (text, id) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const openEvidence = async (ref, ticketItem = null) => {
    setSelectedTicket(ticketItem);
    setLoadingEvidence(true);
    setEvidenceError("");
    setEvidence(null);
    try {
      const response = await getParkingEvidence(ref);
      if (response?.EC !== 1) throw new Error(response?.EM || "Chưa có ảnh minh chứng.");
      setEvidence(response.DT);
    } catch (error) {
      const rawMsg = String(error.response?.data?.EM || error.message || error.EM || "");
      if (rawMsg.includes("Evidence session expired") || rawMsg.includes("expired") || rawMsg.includes("not found") || rawMsg.includes("Chưa có") || rawMsg.includes("404")) {
        setEvidenceError("Không tìm thấy ảnh minh chứng cho lượt xe này (đây là dữ liệu cũ trước khi cấu hình AWS S3). Các lượt quẹt thẻ mới sẽ tự động lưu ảnh đầy đủ lên AWS S3.");
      } else {
        setEvidenceError(rawMsg || "Không tải được ảnh minh chứng.");
      }
    } finally {
      setLoadingEvidence(false);
    }
  };

  return (
    <>
      <div className="table-responsive">
        <Table className="custom-history-table align-middle">
          <thead>
            <tr>
              <th style={{ width: "12%", minWidth: "110px" }}>Mã phiếu</th>
              <th style={{ width: "16%", minWidth: "140px" }}>Biển số xe</th>
              <th style={{ width: "20%", minWidth: "165px" }}>Chủ xe & Thẻ RFID</th>
              <th style={{ width: "12%", minWidth: "120px" }}>Bãi / Trạm</th>
              <th style={{ width: "15%", minWidth: "150px" }}>Thời gian vào</th>
              <th style={{ width: "14%", minWidth: "140px" }}>Thời gian ra</th>
              <th style={{ width: "11%", minWidth: "120px" }} className="text-center">Minh chứng</th>
            </tr>
          </thead>
          <tbody>
            {(data && data.length > 0) ? (
              data.map((ticket, index) => {
                const isStillInArea = ticket.isInArea || !ticket.checkOutTime || ticket.checkOutTime === "Đang trong bãi";
                const isGuest = ticket.isGuest || !ticket.userCode || ticket.userCode.includes("GUEST") || ticket.userCode.includes("VANGLAI") || ticket.owner === "Khách vãng lai";

                return (
                  <tr key={ticket.id || ticket.ref || index}>
                    {/* Mã phiếu */}
                    <td>
                      <OverlayTrigger
                        placement="top"
                        overlay={<Tooltip id={`tooltip-id-${index}`}>Click để sao chép mã đầy đủ: {ticket.id}</Tooltip>}
                      >
                        <span
                          className="ticket-id-chip"
                          onClick={() => copyToClipboard(ticket.id, ticket.id)}
                          style={{ cursor: "pointer" }}
                        >
                          <i className={`bi ${copiedId === ticket.id ? 'bi-check2 text-success' : 'bi-hash text-muted'} me-1`}></i>
                          {shortenId(ticket.id)}
                        </span>
                      </OverlayTrigger>
                    </td>

                    {/* Biển số xe thiết kế mô phỏng biển số thật */}
                    <td>
                      <div className="plate-badge-wrapper d-flex flex-column align-items-center gap-1">
                        <span className="license-plate-badge">
                          <i className="bi bi-car-front-fill me-1.5 text-secondary" style={{ fontSize: "0.85rem" }}></i>
                          {formatLicensePlate(ticket.licensePlate)}
                        </span>
                        {Boolean(ticket.isManual || ticket.entryMethod === "MANUAL") && (
                          <span
                            className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2 py-0.5 rounded-pill fw-bold"
                            style={{ fontSize: "0.74rem" }}
                            title="Lượt xe được nhân viên nhập biển số thủ công"
                          >
                            <i className="bi bi-pencil-fill me-1"></i>Nhập thủ công
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Chủ xe & Mã thẻ */}
                    <td>
                      {isGuest ? (
                        <div className="d-flex flex-column align-items-start gap-1">
                          <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle rounded-pill px-3 py-1.5 fw-bold" style={{ fontSize: "0.92rem" }}>
                            <i className="bi bi-person me-1"></i>Khách vãng lai
                          </span>
                          <span className="text-muted font-monospace" style={{ fontSize: "0.88rem" }}>
                            <i className={`bi ${ticket.entryMethod === "AUTO" ? "bi-camera-video" : "bi-credit-card"} me-1`}></i>
                            {ticket.entryMethod === "AUTO" ? "Tự động (Camera)" : (ticket.rfidCard || "Thẻ vãng lai")}
                          </span>
                        </div>
                      ) : (
                        <div className="d-flex flex-column gap-1">
                          <div className="fw-bold text-dark d-flex align-items-center gap-2" style={{ fontSize: "1.05rem" }}>
                            <span className="badge bg-primary-subtle text-primary rounded-circle p-1 d-inline-flex align-items-center justify-content-center" style={{ width: 22, height: 22 }}>
                              <i className="bi bi-person-fill" style={{ fontSize: "0.85rem" }}></i>
                            </span>
                            <span>{ticket.owner || "Thành viên"}</span>
                          </div>
                          <div className="d-flex align-items-center gap-1.5 flex-wrap">
                            <span className="badge bg-light text-secondary border font-monospace px-2 py-1" style={{ fontSize: "0.85rem" }}>
                              <i className="bi bi-upc me-1 text-primary"></i>{ticket.rfidCard || ticket.userCode}
                            </span>
                            {ticket.packageName && (
                              <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 fw-bold" style={{ fontSize: "0.82rem" }}>
                                {ticket.packageName}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </td>

                    {/* Bãi / Trạm */}
                    <td>
                      <span className="badge bg-light text-dark border px-3 py-2 rounded-pill fw-semibold d-inline-flex align-items-center" style={{ fontSize: "0.92rem" }}>
                        <i className="bi bi-geo-alt-fill text-danger me-1.5"></i>
                        {["9", "bãi đỗ 9", "trạm 9"].includes(String(ticket.parkingLot || "").trim().toLowerCase()) ? "Trạm 9 (Khu T)" : (ticket.parkingLot || "Bãi chính")}
                      </span>
                    </td>

                    {/* Thời gian vào */}
                    <td>
                      <div className="d-flex align-items-center gap-2 text-dark fw-bold" style={{ fontSize: "0.96rem" }}>
                        <i className="bi bi-box-arrow-in-right text-success fs-5"></i>
                        <span>{ticket.checkInTime}</span>
                      </div>
                    </td>

                    {/* Thời gian ra */}
                    <td>
                      {isStillInArea ? (
                        <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-2 rounded-pill fw-bold d-inline-flex align-items-center gap-2" style={{ fontSize: "0.92rem" }}>
                          <span className="status-dot-pulse"></span>
                          Đang trong bãi
                        </span>
                      ) : (
                        <div className="d-flex align-items-center gap-2 text-secondary fw-semibold" style={{ fontSize: "0.96rem" }}>
                          <i className="bi bi-box-arrow-right text-primary fs-5"></i>
                          <span>{ticket.checkOutTime}</span>
                        </div>
                      )}
                    </td>

                    {/* Nút Xem ảnh minh chứng */}
                    <td className="text-center" style={{ whiteSpace: "nowrap" }}>
                      {ticket.ref ? (
                        <button
                          type="button"
                          className="btn-evidence-action"
                          onClick={() => openEvidence(ticket.ref, ticket)}
                          title="Bấm để xem ảnh đối soát vào/ra"
                        >
                          <i className="bi bi-images"></i>
                          <span>Xem ảnh</span>
                        </button>
                      ) : (
                        <span className="badge-no-evidence">
                          <i className="bi bi-dash-circle"></i>
                          <span>Chưa có</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="7" className="text-center py-5 text-muted">
                  <i className="bi bi-inbox fs-2 d-block mb-2 text-secondary opacity-50"></i>
                  Chưa có dữ liệu lượt xe nào được ghi nhận
                </td>
              </tr>
            )}
          </tbody>
        </Table>
      </div>

      {/* Modal Minh Chứng Hiện Đại */}
      <Modal
        show={loadingEvidence || Boolean(evidence || evidenceError)}
        onHide={() => { setEvidence(null); setEvidenceError(""); setSelectedTicket(null); }}
        size="lg"
        centered
      >
        <Modal.Header closeButton className="border-bottom bg-light">
          <Modal.Title className="fs-5 fw-bold text-dark d-flex align-items-center gap-2">
            <i className="bi bi-shield-check text-primary"></i>
            Hình ảnh minh chứng lượt xe qua cổng
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          {loadingEvidence && (
            <div className="text-center py-5">
              <Spinner animation="border" variant="primary" />
              <div className="mt-3 text-secondary fw-semibold">Đang nạp ảnh minh chứng từ AWS S3...</div>
            </div>
          )}

          {evidenceError && (
            <Alert variant="warning" className="border-warning-subtle shadow-sm">
              <div className="d-flex align-items-start gap-2">
                <i className="bi bi-exclamation-triangle-fill fs-5 text-warning flex-shrink-0 mt-0.5"></i>
                <div>
                  <div className="fw-bold mb-1">Thông báo hệ thống</div>
                  <div className="small text-secondary">{evidenceError}</div>
                </div>
              </div>
            </Alert>
          )}

          {evidence && (
            <>
              {/* Meta bar */}
              <div className="p-3 bg-light rounded-3 mb-4 border d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <div className="small text-secondary">
                    Mã phiên đối soát: <code className="fw-bold text-dark">{evidence.ref}</code>
                  </div>
                  {Boolean(selectedTicket?.isManual || selectedTicket?.entryMethod === "MANUAL") && (
                    <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2.5 py-1 rounded-pill fw-bold" style={{ fontSize: "0.78rem" }}>
                      <i className="bi bi-pencil-fill me-1"></i>Nhập thủ công
                    </span>
                  )}
                </div>
                {(() => {
                  const isCompleted =
                    ["OUT", "COMPLETED", "PROCESSED"].includes(String(evidence.status || "").toUpperCase()) ||
                    Boolean(evidence.out?.plate || evidence.out?.face) ||
                    Boolean(selectedTicket && !selectedTicket.isInArea && selectedTicket.checkOutTime);
                  return (
                    <span className={`badge ${isCompleted ? "bg-primary" : "bg-success"} px-2.5 py-1.5 rounded-pill`}>
                      {isCompleted ? "Đã hoàn tất lượt ra" : "Đang gửi trong bãi"}
                    </span>
                  );
                })()}
              </div>

              {/* Grid 2 cột: Lúc vào & Lúc ra */}
              <div className="row g-4">
                {[
                  { title: "Lúc xe vào cổng", data: evidence.in, icon: "bi-box-arrow-in-right text-success" },
                  { title: "Lúc xe ra cổng", data: evidence.out, icon: "bi-box-arrow-right text-primary" }
                ].map(({ title, data: sessionImages, icon }) => (
                  <div className="col-md-6" key={title}>
                    <div className="modal-evidence-card shadow-sm h-100">
                      <div className="modal-evidence-header">
                        <span className="d-flex align-items-center gap-2">
                          <i className={`bi ${icon}`}></i>
                          {title}
                        </span>
                      </div>
                      <div className="p-3">
                        <div className="mb-3">
                          <div className="small fw-semibold text-secondary mb-1.5 d-flex align-items-center gap-1">
                            <i className="bi bi-camera"></i> Ảnh biển số xe:
                          </div>
                          {sessionImages?.plate ? (
                            <a href={sessionImages.plate} target="_blank" rel="noreferrer" title="Bấm để mở ảnh gốc">
                              <img src={sessionImages.plate} alt="Ảnh biển số" className="modal-image-preview border shadow-sm" />
                            </a>
                          ) : (
                            <div className="text-center py-4 bg-light rounded-3 text-muted small border">
                              <i className="bi bi-image text-secondary opacity-50 d-block fs-4 mb-1"></i>
                              Không có ảnh biển số
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="small fw-semibold text-secondary mb-1.5 d-flex align-items-center gap-1">
                            <i className="bi bi-person-bounding-box"></i> Ảnh tài xế / khuôn mặt:
                          </div>
                          {sessionImages?.face ? (
                            <a href={sessionImages.face} target="_blank" rel="noreferrer" title="Bấm để mở ảnh gốc">
                              <img src={sessionImages.face} alt="Ảnh tài xế" className="modal-image-preview border shadow-sm" />
                            </a>
                          ) : (
                            <div className="text-center py-4 bg-light rounded-3 text-muted small border">
                              <i className="bi bi-person-x text-secondary opacity-50 d-block fs-4 mb-1"></i>
                              Không có ảnh khuôn mặt
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light border-top">
          <Button variant="secondary" size="sm" className="px-3 rounded-pill" onClick={() => { setEvidence(null); setEvidenceError(""); }}>
            Đóng
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

export default TicketsTable;
