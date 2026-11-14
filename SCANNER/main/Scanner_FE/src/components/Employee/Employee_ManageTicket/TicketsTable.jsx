import React, { useState } from "react";
import { Alert, Button, Modal, Spinner, Table } from "react-bootstrap";
import { getParkingEvidence } from "../../../services/employeeServices";

const TicketsTable = ({ data }) => {
  const [evidence, setEvidence] = useState(null);
  const [loadingEvidence, setLoadingEvidence] = useState(false);
  const [evidenceError, setEvidenceError] = useState("");

  const openEvidence = async (ref) => {
    setLoadingEvidence(true);
    setEvidenceError("");
    setEvidence(null);
    try {
      const response = await getParkingEvidence(ref);
      if (response?.EC !== 1) throw new Error(response?.EM || "Chưa có minh chứng.");
      setEvidence(response.DT);
    } catch (error) {
      setEvidenceError(error.response?.data?.EM || error.message || "Không tải được minh chứng.");
    } finally {
      setLoadingEvidence(false);
    }
  };

  return (
    <>
      <Table className="table table-striped table-hover">
        <thead>
          <tr>
            <th>Mã phiếu</th>
            <th>Biển số</th>
            <th>Chủ xe</th>
            <th>Bãi đỗ</th>
            <th>Thời gian vào</th>
            <th>Thời gian ra</th>
            <th>Minh chứng</th>
          </tr>
        </thead>
        <tbody>
          {(data || []).map((ticket, index) => (
            <tr key={ticket.ref || index}>
              <td>{ticket.id}</td>
              <td>{ticket.licensePlate}</td>
              <td>{ticket.owner}</td>
              <td>{ticket.parkingLot}</td>
              <td>{ticket.checkInTime}</td>
              <td>{ticket.checkOutTime || "Đang trong bãi"}</td>
              <td>{ticket.ref ? <Button size="sm" variant="outline-primary" onClick={() => openEvidence(ticket.ref)}>Xem ảnh</Button> : <span className="text-muted">Chưa có</span>}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Modal show={loadingEvidence || Boolean(evidence || evidenceError)} onHide={() => { setEvidence(null); setEvidenceError(""); }} size="lg" centered>
        <Modal.Header closeButton><Modal.Title>Minh chứng lượt gửi xe</Modal.Title></Modal.Header>
        <Modal.Body>
          {loadingEvidence && <div className="text-center py-4"><Spinner animation="border" /><div className="mt-2">Đang tải ảnh…</div></div>}
          {evidenceError && <Alert variant="warning">{evidenceError}</Alert>}
          {evidence && <>
            <div className="small text-muted mb-3">Phiên <code>{evidence.ref}</code> · {evidence.status || "Không rõ trạng thái"}</div>
            {[['Lúc vào', evidence.in], ['Lúc ra', evidence.out]].map(([title, images]) => (
              <section key={title} className="mb-4">
                <h6>{title}</h6><div className="row g-3">
                  {[['Ảnh biển số', images?.plate], ['Ảnh khuôn mặt', images?.face]].map(([label, src]) => (
                    <div className="col-md-6" key={label}>
                      <div className="small text-muted mb-1">{label}</div>
                      {src ? <a href={src} target="_blank" rel="noreferrer"><img src={src} alt={label} className="img-fluid rounded border" /></a> : <span className="text-muted small">Chưa có ảnh</span>}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </>}
        </Modal.Body>
      </Modal>
    </>
  );
};

export default TicketsTable;
