import React from "react";
import { Table, Badge } from "react-bootstrap";

const TicketsTable = ({ data, startIndex = 0 }) => {
  const tickets = data || [];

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
          </tr>
        </thead>
        <tbody>
          {tickets.length === 0 ? (
            <tr>
              <td colSpan="6" className="text-center py-5 text-muted">
                <i className="bi bi-inbox fs-2 d-block mb-2 text-secondary"></i>
                Chưa có dữ liệu lịch sử xe ra vào
              </td>
            </tr>
          ) : (
            tickets.map((ticket, index) => {
              const isIn = ticket.checkOutTime === "Đang trong bãi" || !ticket.checkOutTime;
              return (
                <tr key={index} className="table-row-hover">
                  <td className="ps-4 fw-semibold text-muted">{startIndex + index + 1}</td>
                  <td>
                    <span className="plate-badge">
                      {ticket.licensePlate}
                    </span>
                  </td>
                  <td>
                    <span className="fw-medium text-dark">{ticket.parkingLot}</span>
                  </td>
                  <td>
                    <span className="text-body">{ticket.checkInTime}</span>
                  </td>
                  <td>
                    {isIn ? (
                      <Badge bg="success" className="px-3 py-2 fw-semibold rounded-pill bg-opacity-10 text-success border border-success">
                        <i className="bi bi-geo-alt-fill me-1"></i>
                        Đang trong bãi
                      </Badge>
                    ) : (
                      <span className="text-body fw-medium">
                        {ticket.checkOutTime}
                      </span>
                    )}
                  </td>
                  <td className="pe-4 text-end">
                    {String(ticket.price || "").includes("Gói") || String(ticket.price || "").includes("thành viên") || ticket.cost === 0 ? (
                      <Badge bg="success" className="px-3 py-2 fw-semibold rounded-pill bg-opacity-10 text-success border border-success">
                        <i className="bi bi-ticket-perforated-fill me-1"></i>
                        {ticket.price}
                      </Badge>
                    ) : (
                      <span className="fw-bold text-primary">
                        {ticket.price}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </Table>
    </div>
  );
};

export default TicketsTable;
